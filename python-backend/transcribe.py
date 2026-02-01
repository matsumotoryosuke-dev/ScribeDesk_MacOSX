"""
Whisper transcription module using faster-whisper
"""
from dataclasses import dataclass, field
from typing import List, Optional
from faster_whisper import WhisperModel


@dataclass
class TranscriptSegment:
    """A single segment of transcription"""
    id: int
    start: float
    end: float
    text: str
    speaker: Optional[str] = None
    words: List[dict] = field(default_factory=list)
    
    def dict(self):
        return {
            "id": self.id,
            "start": self.start,
            "end": self.end,
            "text": self.text,
            "speaker": self.speaker,
            "words": self.words
        }


@dataclass
class TranscriptionResult:
    """Complete transcription result"""
    text: str
    segments: List[TranscriptSegment]
    language: str
    duration: float


def transcribe_audio(
    model: WhisperModel,
    audio_path: str,
    language: Optional[str] = None
) -> TranscriptionResult:
    """
    Transcribe audio file using faster-whisper
    
    Args:
        model: Loaded WhisperModel instance
        audio_path: Path to audio file
        language: Language code (e.g., 'ja', 'en') or None for auto-detect
    
    Returns:
        TranscriptionResult with segments and metadata
    """
    # Transcribe with word-level timestamps
    segments_gen, info = model.transcribe(
        audio_path,
        language=language,
        beam_size=5,
        word_timestamps=True,
        vad_filter=True,  # Filter out silence
        vad_parameters=dict(
            min_silence_duration_ms=500,
            speech_pad_ms=200
        )
    )
    
    # Convert generator to list
    segments = []
    full_text = []
    
    for i, segment in enumerate(segments_gen):
        # Extract word-level info
        words = []
        if segment.words:
            for word in segment.words:
                words.append({
                    "word": word.word,
                    "start": word.start,
                    "end": word.end,
                    "probability": word.probability
                })
        
        seg = TranscriptSegment(
            id=i,
            start=segment.start,
            end=segment.end,
            text=segment.text.strip(),
            words=words
        )
        segments.append(seg)
        full_text.append(segment.text.strip())
    
    return TranscriptionResult(
        text=" ".join(full_text),
        segments=segments,
        language=info.language,
        duration=info.duration
    )
