"""
Audio processing module using pydub and ffmpeg
"""
import os
import uuid
from pathlib import Path
from typing import List
from dataclasses import dataclass
from pydub import AudioSegment


@dataclass
class AudioTrimRequest:
    """Request to trim audio by removing segments"""
    segments_to_remove: List[dict]  # [{"start": 0.0, "end": 1.5}, ...]


def trim_audio(
    audio_path: str,
    segments_to_remove: List[dict]
) -> str:
    """
    Create a new audio file with specified segments removed (non-destructive)
    
    Args:
        audio_path: Path to original audio file
        segments_to_remove: List of {"start": float, "end": float} in seconds
    
    Returns:
        Path to the new trimmed audio file
    """
    # Load audio
    audio = AudioSegment.from_file(audio_path)
    
    # Sort segments by start time
    segments = sorted(segments_to_remove, key=lambda x: x["start"])
    
    # Build list of segments to keep
    keep_segments = []
    current_pos = 0
    
    for seg in segments:
        start_ms = int(seg["start"] * 1000)
        end_ms = int(seg["end"] * 1000)
        
        # Keep the part before this segment
        if start_ms > current_pos:
            keep_segments.append(audio[current_pos:start_ms])
        
        current_pos = end_ms
    
    # Keep the remaining part after the last removed segment
    if current_pos < len(audio):
        keep_segments.append(audio[current_pos:])
    
    # Concatenate kept segments
    if keep_segments:
        result = keep_segments[0]
        for seg in keep_segments[1:]:
            result += seg
    else:
        # If everything was removed, return empty audio
        result = AudioSegment.empty()
    
    # Generate output path
    original_path = Path(audio_path)
    output_dir = original_path.parent / "trimmed"
    output_dir.mkdir(exist_ok=True)
    
    output_filename = f"{original_path.stem}_trimmed_{uuid.uuid4().hex[:8]}{original_path.suffix}"
    output_path = output_dir / output_filename
    
    # Export with same format
    result.export(str(output_path), format=original_path.suffix.lstrip("."))
    
    return str(output_path)


def get_audio_duration(audio_path: str) -> float:
    """Get duration of audio file in seconds"""
    audio = AudioSegment.from_file(audio_path)
    return len(audio) / 1000.0


def convert_to_wav(audio_path: str) -> str:
    """Convert audio to WAV format for processing"""
    audio = AudioSegment.from_file(audio_path)
    
    original_path = Path(audio_path)
    output_path = original_path.with_suffix(".wav")
    
    if output_path == original_path:
        return audio_path
    
    audio.export(str(output_path), format="wav")
    return str(output_path)


def extract_segment(audio_path: str, start: float, end: float) -> str:
    """Extract a segment from audio file"""
    audio = AudioSegment.from_file(audio_path)
    
    start_ms = int(start * 1000)
    end_ms = int(end * 1000)
    
    segment = audio[start_ms:end_ms]
    
    # Generate output path
    original_path = Path(audio_path)
    output_filename = f"{original_path.stem}_segment_{start:.2f}-{end:.2f}{original_path.suffix}"
    output_path = original_path.parent / output_filename
    
    segment.export(str(output_path), format=original_path.suffix.lstrip("."))
    
    return str(output_path)
