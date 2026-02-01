"""
Ollama summarization module using Qwen2.5
"""
import httpx
from typing import List, Optional
import json

OLLAMA_BASE_URL = "http://localhost:11434"
MODEL = "qwen2.5:7b"


async def call_ollama(prompt: str, system: Optional[str] = None) -> str:
    """
    Call Ollama API with a prompt
    """
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    messages.append({"role": "user", "content": prompt})
    
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            f"{OLLAMA_BASE_URL}/api/chat",
            json={
                "model": MODEL,
                "messages": messages,
                "stream": False,
                "options": {
                    "temperature": 0.3,
                    "top_p": 0.9
                }
            }
        )
        
        if response.status_code != 200:
            raise Exception(f"Ollama API error: {response.text}")
        
        data = response.json()
        return data["message"]["content"]


async def generate_summary(text: str, language: str = "ja") -> str:
    """
    Generate a summary of the transcript
    """
    if language == "ja":
        system = "あなたは専門的な要約アシスタントです。与えられた文字起こしを簡潔かつ的確に要約してください。"
        prompt = f"""以下の文字起こしを3-5文で要約してください。主要なポイントと結論を含めてください。

文字起こし:
{text}

要約:"""
    else:
        system = "You are a professional summarization assistant. Summarize transcripts concisely and accurately."
        prompt = f"""Summarize the following transcript in 3-5 sentences. Include the main points and conclusions.

Transcript:
{text}

Summary:"""
    
    return await call_ollama(prompt, system)


async def generate_title(text: str, language: str = "ja") -> str:
    """
    Generate a descriptive title for the transcript
    """
    # Use first 1000 characters for title generation
    sample = text[:1000] if len(text) > 1000 else text
    
    if language == "ja":
        system = "あなたはタイトル生成の専門家です。簡潔で内容を表すタイトルを生成してください。"
        prompt = f"""以下の文字起こしの内容に適したタイトルを1つ生成してください。
タイトルは簡潔（20文字以内）で、内容を的確に表すものにしてください。

文字起こしの冒頭:
{sample}

タイトル:"""
    else:
        system = "You are a title generation expert. Generate concise, descriptive titles."
        prompt = f"""Generate a single appropriate title for the following transcript.
The title should be concise (under 60 characters) and accurately represent the content.

Transcript excerpt:
{sample}

Title:"""
    
    title = await call_ollama(prompt, system)
    # Clean up the title (remove quotes, extra punctuation)
    title = title.strip().strip('"\'').strip()
    return title


async def generate_headings(text: str, language: str = "ja") -> List[dict]:
    """
    Generate section headings for long transcripts
    Only generate headings if the transcript is long enough
    """
    # Only generate headings for longer transcripts (> 2000 characters)
    if len(text) < 2000:
        return []
    
    if language == "ja":
        system = "あなたは文書構造化の専門家です。文字起こしを論理的なセクションに分け、見出しを付けてください。"
        prompt = f"""以下の文字起こしを論理的なセクションに分け、各セクションの見出しを生成してください。
JSON形式で出力してください: [{{"heading": "見出し", "start_text": "そのセクションの最初の10文字"}}]

文字起こし:
{text}

セクション見出し (JSON):"""
    else:
        system = "You are a document structuring expert. Divide transcripts into logical sections with headings."
        prompt = f"""Divide the following transcript into logical sections and generate headings for each.
Output in JSON format: [{{"heading": "Heading", "start_text": "First 10 characters of that section"}}]

Transcript:
{text}

Section headings (JSON):"""
    
    response = await call_ollama(prompt, system)
    
    # Parse JSON from response
    try:
        # Try to extract JSON from the response
        json_match = response
        if "[" in response:
            start = response.index("[")
            end = response.rindex("]") + 1
            json_match = response[start:end]
        
        headings = json.loads(json_match)
        return headings
    except (json.JSONDecodeError, ValueError):
        # If parsing fails, return empty list
        return []


async def check_ollama_available() -> bool:
    """Check if Ollama is running and the model is available"""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if response.status_code == 200:
                models = response.json().get("models", [])
                model_names = [m.get("name", "") for m in models]
                return any(MODEL in name for name in model_names)
    except Exception:
        pass
    return False
