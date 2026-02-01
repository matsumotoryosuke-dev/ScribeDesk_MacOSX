"""
ScribeDesk Python Backend
FastAPI server for transcription, speaker diarization, and summarization
"""
import os
import tempfile
import uuid
from pathlib import Path
from typing import Optional, List
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

# Import our modules
from transcribe import transcribe_audio, TranscriptionResult
from diarize import diarize_audio, DiarizationResult
from summarize import generate_summary, generate_title, generate_headings
from filler_removal import remove_fillers
from audio_processor import trim_audio, AudioTrimRequest

# Global state for models
models = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models on startup"""
    print("🚀 Loading models...")
    
    # Import here to avoid slow startup for health checks
    from faster_whisper import WhisperModel
    from pyannote.audio import Pipeline
    
    # Load Whisper model (medium is a good balance)
    print("  Loading Whisper model (medium)...")
    models["whisper"] = WhisperModel("medium", device="auto", compute_type="auto")
    
    # Load pyannote pipeline
    print("  Loading pyannote speaker diarization...")
    hf_token = os.environ.get("HF_TOKEN")
    if hf_token:
        # Login to Hugging Face Hub first
        from huggingface_hub import login
        login(token=hf_token, add_to_git_credential=False)
        models["diarization"] = Pipeline.from_pretrained(
            "pyannote/speaker-diarization-3.1"
        )
    else:
        print("  ⚠️  HF_TOKEN not set - speaker diarization will be disabled")
        models["diarization"] = None
    
    print("✅ Models loaded!")
    yield
    
    # Cleanup
    models.clear()
    print("🧹 Models unloaded")

app = FastAPI(
    title="ScribeDesk API",
    description="Local transcription and summarization backend",
    version="1.0.0",
    lifespan=lifespan
)

# CORS for Electron renderer
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data directory for projects
DATA_DIR = Path.home() / ".scribe-desk" / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)


# Request/Response Models
class TranscribeRequest(BaseModel):
    language: Optional[str] = None  # None for auto-detect
    remove_fillers: bool = True
    diarization_mode: str = "accurate"  # "fast" or "accurate"


class TranscribeResponse(BaseModel):
    id: str
    text: str
    segments: List[dict]
    language: str
    duration: float


class SummarizeRequest(BaseModel):
    text: str
    language: str = "auto"


class SummarizeResponse(BaseModel):
    summary: str
    title: str
    headings: List[dict]


class TrimRequest(BaseModel):
    audio_path: str
    segments_to_remove: List[dict]  # [{"start": 0.0, "end": 1.5}, ...]


# Endpoints
@app.get("/health")
async def health_check():
    """Check if the server is running and models are loaded"""
    return {
        "status": "ok",
        "whisper_loaded": "whisper" in models,
        "diarization_loaded": models.get("diarization") is not None
    }


@app.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(
    file: UploadFile = File(...),
    language: Optional[str] = Form(None),
    remove_filler_words: bool = Form(True),
    diarization_mode: str = Form("accurate")
):
    """
    Transcribe an audio file with optional speaker diarization
    """
    if "whisper" not in models:
        raise HTTPException(status_code=503, detail="Whisper model not loaded")
    
    # Save uploaded file temporarily
    suffix = Path(file.filename).suffix if file.filename else ".wav"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name
    
    try:
        # Transcribe with Whisper
        result = transcribe_audio(
            models["whisper"],
            tmp_path,
            language=language
        )
        
        # Remove filler words if requested
        if remove_filler_words:
            result = remove_fillers(result)
        
        # Speaker diarization if available
        if models.get("diarization"):
            diarization = diarize_audio(
                models["diarization"],
                tmp_path,
                mode=diarization_mode
            )
            # Merge diarization with transcription segments
            result = merge_diarization(result, diarization)
        
        # Generate unique ID
        result_id = str(uuid.uuid4())
        
        return TranscribeResponse(
            id=result_id,
            text=result.text,
            segments=[s.dict() for s in result.segments],
            language=result.language,
            duration=result.duration
        )
    
    finally:
        # Cleanup temp file
        os.unlink(tmp_path)


@app.post("/summarize", response_model=SummarizeResponse)
async def summarize(request: SummarizeRequest):
    """
    Generate summary, title, and section headings from transcript
    """
    # Detect language if not specified
    language = request.language
    if language == "auto":
        # Simple detection based on character sets
        if any('\u3040' <= c <= '\u309f' or '\u30a0' <= c <= '\u30ff' for c in request.text):
            language = "ja"
        else:
            language = "en"
    
    # Generate summary, title, and headings in parallel-ish
    summary = await generate_summary(request.text, language)
    title = await generate_title(request.text, language)
    headings = await generate_headings(request.text, language)
    
    return SummarizeResponse(
        summary=summary,
        title=title,
        headings=headings
    )


@app.post("/trim-audio")
async def trim_audio_endpoint(request: TrimRequest):
    """
    Create a new audio file with specified segments removed (non-destructive)
    """
    if not os.path.exists(request.audio_path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    
    output_path = trim_audio(
        request.audio_path,
        request.segments_to_remove
    )
    
    return {"output_path": output_path}


def merge_diarization(transcription: TranscriptionResult, diarization: DiarizationResult):
    """Merge speaker labels from diarization into transcription segments"""
    for segment in transcription.segments:
        # Find the speaker at the midpoint of this segment
        midpoint = (segment.start + segment.end) / 2
        speaker = diarization.get_speaker_at(midpoint)
        segment.speaker = speaker
    
    return transcription


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8765)
