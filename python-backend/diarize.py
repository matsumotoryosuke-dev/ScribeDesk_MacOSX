"""
Speaker diarization module using pyannote-audio
"""
from dataclasses import dataclass
from typing import List, Optional
import torch


@dataclass
class SpeakerSegment:
    """A segment attributed to a specific speaker"""
    speaker: str
    start: float
    end: float


@dataclass
class DiarizationResult:
    """Complete diarization result"""
    segments: List[SpeakerSegment]
    num_speakers: int
    
    def get_speaker_at(self, time: float) -> Optional[str]:
        """Get the speaker at a specific time point"""
        for segment in self.segments:
            if segment.start <= time <= segment.end:
                return segment.speaker
        return None


def diarize_audio(
    pipeline,
    audio_path: str,
    mode: str = "accurate",
    num_speakers: Optional[int] = None
) -> DiarizationResult:
    """
    Perform speaker diarization on audio file
    
    Args:
        pipeline: Loaded pyannote Pipeline instance
        audio_path: Path to audio file
        mode: "fast" for speed, "accurate" for precision
        num_speakers: Optional known number of speakers
    
    Returns:
        DiarizationResult with speaker segments
    """
    # Configure based on mode
    if mode == "fast":
        # Faster but less accurate
        params = {
            "clustering": {
                "method": "centroid",
                "min_cluster_size": 12,
                "threshold": 0.7
            }
        }
    else:
        # Default accurate mode
        params = {}
    
    # Run diarization
    if num_speakers:
        diarization = pipeline(audio_path, num_speakers=num_speakers)
    else:
        diarization = pipeline(audio_path)
    
    # Convert to our format
    segments = []
    speakers = set()
    
    for turn, _, speaker in diarization.itertracks(yield_label=True):
        segments.append(SpeakerSegment(
            speaker=speaker,
            start=turn.start,
            end=turn.end
        ))
        speakers.add(speaker)
    
    # Sort by start time
    segments.sort(key=lambda s: s.start)
    
    return DiarizationResult(
        segments=segments,
        num_speakers=len(speakers)
    )


def create_fast_pipeline(hf_token: str):
    """
    Create a lighter-weight diarization pipeline for fast mode
    This uses a simpler model that trades accuracy for speed
    """
    from pyannote.audio import Pipeline
    
    # Use the lighter 3.0 model for fast mode
    pipeline = Pipeline.from_pretrained(
        "pyannote/speaker-diarization",
        use_auth_token=hf_token
    )
    
    # Move to GPU if available
    if torch.cuda.is_available():
        pipeline = pipeline.to(torch.device("cuda"))
    elif torch.backends.mps.is_available():
        pipeline = pipeline.to(torch.device("mps"))
    
    return pipeline
