/**
 * API client for Python backend
 */

const API_BASE = 'http://127.0.0.1:8765'

interface TranscribeOptions {
    language?: string
    removeFillers?: boolean
    diarizationMode?: 'fast' | 'accurate'
}

interface TranscribeResponse {
    id: string
    text: string
    segments: Array<{
        id: number
        start: number
        end: number
        text: string
        speaker?: string
        words?: Array<{
            word: string
            start: number
            end: number
            probability: number
        }>
    }>
    language: string
    duration: number
}

interface SummarizeResponse {
    summary: string
    title: string
    headings: Array<{
        heading: string
        start_text: string
    }>
}

export async function checkHealth(): Promise<boolean> {
    try {
        const response = await fetch(`${API_BASE}/health`)
        if (!response.ok) return false
        const data = await response.json()
        return data.status === 'ok'
    } catch {
        return false
    }
}

export async function transcribe(
    file: File | Blob,
    options: TranscribeOptions = {}
): Promise<TranscribeResponse> {
    const formData = new FormData()
    formData.append('file', file, 'audio.wav')

    if (options.language) {
        formData.append('language', options.language)
    }
    formData.append('remove_filler_words', String(options.removeFillers ?? true))
    formData.append('diarization_mode', options.diarizationMode ?? 'accurate')

    const response = await fetch(`${API_BASE}/transcribe`, {
        method: 'POST',
        body: formData
    })

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }))
        throw new Error(error.detail || 'Transcription failed')
    }

    return response.json()
}

export async function summarize(
    text: string,
    language: string = 'auto'
): Promise<SummarizeResponse> {
    const response = await fetch(`${API_BASE}/summarize`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text, language })
    })

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }))
        throw new Error(error.detail || 'Summarization failed')
    }

    return response.json()
}

export async function trimAudio(
    audioPath: string,
    segmentsToRemove: Array<{ start: number; end: number }>
): Promise<{ output_path: string }> {
    const response = await fetch(`${API_BASE}/trim-audio`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            audio_path: audioPath,
            segments_to_remove: segmentsToRemove
        })
    })

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }))
        throw new Error(error.detail || 'Audio trimming failed')
    }

    return response.json()
}
