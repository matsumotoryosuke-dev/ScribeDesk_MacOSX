"""
Filler word removal module
"""
import re
from typing import List
from transcribe import TranscriptionResult, TranscriptSegment

# Filler words by language
FILLER_WORDS = {
    "ja": [
        "えー", "えーと", "えっと", "あのー", "あの", "まあ", "まー",
        "うーん", "うん", "そのー", "その", "なんか", "ちょっと",
        "こう", "ほら", "ね", "さ", "やっぱり", "やっぱ", "なんていうか",
        "というか", "的な", "みたいな"
    ],
    "en": [
        "uh", "um", "uhm", "like", "you know", "so", "basically",
        "actually", "i mean", "kind of", "sort of", "right",
        "well", "okay", "ok", "literally", "honestly",
        "anyway", "anyways"
    ]
}


def remove_fillers(result: TranscriptionResult) -> TranscriptionResult:
    """
    Remove filler words from transcription result
    
    Args:
        result: TranscriptionResult to clean
    
    Returns:
        New TranscriptionResult with fillers removed
    """
    language = result.language
    
    # Get fillers for this language (or both if unknown)
    if language in FILLER_WORDS:
        fillers = FILLER_WORDS[language]
    else:
        fillers = FILLER_WORDS["ja"] + FILLER_WORDS["en"]
    
    # Build regex pattern for whole-word matching
    # For Japanese, we don't need word boundaries
    if language == "ja":
        pattern = "|".join(re.escape(f) for f in fillers)
        pattern = f"({pattern})"
    else:
        # For English, use word boundaries
        pattern = "|".join(r"\b" + re.escape(f) + r"\b" for f in fillers)
        pattern = f"({pattern})"
    
    regex = re.compile(pattern, re.IGNORECASE)
    
    # Process segments
    cleaned_segments = []
    cleaned_full_text = []
    
    for segment in result.segments:
        # Remove fillers from text
        cleaned_text = regex.sub("", segment.text)
        
        # Clean up extra spaces
        cleaned_text = re.sub(r"\s+", " ", cleaned_text).strip()
        
        # Skip empty segments after cleaning
        if cleaned_text:
            new_segment = TranscriptSegment(
                id=segment.id,
                start=segment.start,
                end=segment.end,
                text=cleaned_text,
                speaker=segment.speaker,
                words=segment.words  # Keep original word timing
            )
            cleaned_segments.append(new_segment)
            cleaned_full_text.append(cleaned_text)
    
    return TranscriptionResult(
        text=" ".join(cleaned_full_text),
        segments=cleaned_segments,
        language=result.language,
        duration=result.duration
    )


def add_custom_fillers(language: str, fillers: List[str]):
    """Add custom filler words for a language"""
    if language not in FILLER_WORDS:
        FILLER_WORDS[language] = []
    FILLER_WORDS[language].extend(fillers)
