/**
 * Audio recorder component with microphone input and countdown
 */
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Mic, Square, Upload, Loader2 } from 'lucide-react'
import { cn } from '../lib/utils'
import { useProjectStore } from '../stores/project-store'
import { transcribe, summarize } from '../lib/api'
import { generateId } from '../lib/utils'

interface AudioRecorderProps {
    onTranscriptionComplete?: () => void
    compact?: boolean
}

export default function AudioRecorder({ onTranscriptionComplete, compact = false }: AudioRecorderProps) {
    const [recordingDuration, setRecordingDuration] = useState(0)
    const [uploadProgress, setUploadProgress] = useState<string | null>(null)
    const [countdown, setCountdown] = useState<number | null>(null)

    const mediaRecorder = useRef<MediaRecorder | null>(null)
    const audioChunks = useRef<Blob[]>([])
    const timerRef = useRef<NodeJS.Timeout | null>(null)
    const countdownRef = useRef<NodeJS.Timeout | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const { isRecording, setIsRecording, isTranscribing, setIsTranscribing, addProject } = useProjectStore()

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current)
            if (countdownRef.current) clearTimeout(countdownRef.current)
        }
    }, [])

    // Start recording with countdown
    const startWithCountdown = useCallback(() => {
        setCountdown(3)

        const tick = (count: number) => {
            if (count > 0) {
                countdownRef.current = setTimeout(() => {
                    setCountdown(count - 1)
                    tick(count - 1)
                }, 1000)
            } else {
                setCountdown(null)
                startRecordingImmediate()
            }
        }
        tick(3)
    }, [])

    // Cancel countdown
    const cancelCountdown = useCallback(() => {
        if (countdownRef.current) {
            clearTimeout(countdownRef.current)
            countdownRef.current = null
        }
        setCountdown(null)
    }, [])

    // Start recording immediately
    const startRecordingImmediate = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            mediaRecorder.current = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus'
            })

            audioChunks.current = []

            mediaRecorder.current.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    audioChunks.current.push(e.data)
                }
            }

            mediaRecorder.current.onstop = async () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' })
                stream.getTracks().forEach(track => track.stop())
                await processAudio(audioBlob)
            }

            mediaRecorder.current.start(1000)
            setIsRecording(true)
            setRecordingDuration(0)

            timerRef.current = setInterval(() => {
                setRecordingDuration(d => d + 1)
            }, 1000)

        } catch (error) {
            console.error('Failed to start recording:', error)
            alert('マイクへのアクセスが拒否されました。設定を確認してください。')
        }
    }, [setIsRecording])

    // Stop recording
    const stopRecording = useCallback(() => {
        if (mediaRecorder.current && isRecording) {
            mediaRecorder.current.stop()
            setIsRecording(false)

            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
        }
    }, [isRecording, setIsRecording])

    // Process audio (transcribe + summarize)
    const processAudio = useCallback(async (audioBlob: Blob, fileName?: string) => {
        setIsTranscribing(true)
        setUploadProgress('文字起こし中...')

        try {
            const transcriptResult = await transcribe(audioBlob, {
                removeFillers: true,
                diarizationMode: 'accurate'
            })

            setUploadProgress('要約を生成中...')

            let summaryResult = { summary: '', title: '無題の録音', headings: [] as Array<{ heading: string; start_text: string }> }
            try {
                summaryResult = await summarize(transcriptResult.text, transcriptResult.language)
            } catch (e) {
                console.warn('Summarization failed, continuing without summary:', e)
            }

            const audioUrl = URL.createObjectURL(audioBlob)

            const headingsWithSegments = summaryResult.headings.map(h => {
                const matchingSegment = transcriptResult.segments.find(s =>
                    s.text.includes(h.start_text)
                )
                return {
                    heading: h.heading,
                    startSegmentId: matchingSegment?.id ?? 0
                }
            })

            const project = {
                id: generateId(),
                title: summaryResult.title || fileName || '無題の録音',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                audioPath: audioUrl,
                duration: transcriptResult.duration,
                language: transcriptResult.language,
                transcript: transcriptResult.segments,
                summary: summaryResult.summary,
                headings: headingsWithSegments,
                removedSegments: []
            }

            addProject(project)
            onTranscriptionComplete?.()

        } catch (error) {
            console.error('Processing failed:', error)
            alert(`処理に失敗しました: ${error instanceof Error ? error.message : 'Unknown error'}`)
        } finally {
            setIsTranscribing(false)
            setUploadProgress(null)
        }
    }, [setIsTranscribing, addProject, onTranscriptionComplete])

    // Handle file upload
    const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const validTypes = ['audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/webm', 'audio/ogg', 'audio/m4a']
        if (!validTypes.some(t => file.type.includes(t.split('/')[1]))) {
            alert('サポートされていないファイル形式です。WAV、MP3、WebM、OGG、M4Aをお使いください。')
            return
        }

        await processAudio(file, file.name.replace(/\.[^/.]+$/, ''))

        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }, [processAudio])

    // Handle drag and drop
    const handleDrop = useCallback(async (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()

        const file = e.dataTransfer.files[0]
        if (file) {
            await processAudio(file, file.name.replace(/\.[^/.]+$/, ''))
        }
    }, [processAudio])

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
    }

    const formatDuration = (seconds: number) => {
        const m = Math.floor(seconds / 60)
        const s = seconds % 60
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    // Countdown overlay
    if (countdown !== null) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
                <div className="text-center">
                    <div className="countdown-number text-9xl font-bold text-white animate-pulse mb-8">
                        {countdown === 0 ? '●' : countdown}
                    </div>
                    <p className="text-white/80 text-lg mb-4">
                        {countdown === 0 ? '録音開始...' : '録音準備中...'}
                    </p>
                    <button
                        onClick={cancelCountdown}
                        className="text-white/60 hover:text-white text-sm underline"
                    >
                        キャンセル
                    </button>
                </div>
            </div>
        )
    }

    // Compact mode for zero state
    if (compact) {
        return (
            <div className="flex flex-col items-center gap-6">
                {isRecording ? (
                    <button
                        onClick={stopRecording}
                        className={cn(
                            "flex items-center gap-3 px-8 py-4 rounded-full",
                            "bg-red-500 text-white font-medium text-lg",
                            "hover:bg-red-600 transition-colors shadow-lg"
                        )}
                    >
                        <Square size={24} fill="currentColor" />
                        <span>録音停止</span>
                        <span className="font-mono">{formatDuration(recordingDuration)}</span>
                        <span className="recording-dot" />
                    </button>
                ) : isTranscribing ? (
                    <div className="flex flex-col items-center gap-4 p-8">
                        <div className="relative">
                            <div className="w-20 h-20 rounded-full border-4 border-paper-300 dark:border-dark-border border-t-accent-gold dark:border-t-accent-gold animate-spin" />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-lg font-mono text-ink-primary dark:text-dark-text">
                                    {recordingDuration > 0 ? formatDuration(recordingDuration) : '...'}
                                </span>
                            </div>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-medium text-ink-primary dark:text-dark-text">
                                {uploadProgress || '処理中...'}
                            </p>
                            <div className="flex items-center gap-2 mt-2 text-sm text-ink-muted dark:text-dark-muted">
                                <span className={uploadProgress?.includes('文字起こし') ? 'text-accent-gold' : ''}>
                                    ① 文字起こし
                                </span>
                                <span>→</span>
                                <span className={uploadProgress?.includes('要約') ? 'text-accent-gold' : ''}>
                                    ② 要約生成
                                </span>
                                <span>→</span>
                                <span className={uploadProgress?.includes('完了') ? 'text-accent-gold' : ''}>
                                    ③ 完了
                                </span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        {/* Record button */}
                        <button
                            onClick={startWithCountdown}
                            className={cn(
                                "flex items-center gap-3 px-8 py-4 rounded-full",
                                "bg-accent-gold text-white font-medium text-lg",
                                "hover:bg-accent-gold/90 transition-all shadow-lg",
                                "hover:scale-105 active:scale-95"
                            )}
                        >
                            <Mic size={24} />
                            <span>録音を開始</span>
                        </button>

                        <span className="text-ink-muted dark:text-dark-muted">または</span>

                        {/* Upload button */}
                        <label
                            className={cn(
                                "flex items-center gap-3 px-8 py-4 rounded-full cursor-pointer",
                                "bg-paper-200 dark:bg-dark-surface text-ink-primary dark:text-dark-text font-medium text-lg",
                                "hover:bg-paper-300 dark:hover:bg-dark-elevated transition-all",
                                "hover:scale-105 active:scale-95"
                            )}
                        >
                            <Upload size={24} />
                            <span>ファイルをアップロード</span>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="audio/*"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                        </label>
                    </div>
                )}
            </div>
        )
    }

    // Full mode
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-center gap-4">
                {isRecording ? (
                    <button
                        onClick={stopRecording}
                        className={cn(
                            "flex items-center gap-3 px-6 py-3 rounded-full",
                            "bg-red-500 text-white font-medium",
                            "hover:bg-red-600 transition-colors"
                        )}
                    >
                        <Square size={20} fill="currentColor" />
                        <span>録音停止</span>
                        <span className="font-mono">{formatDuration(recordingDuration)}</span>
                        <span className="recording-dot" />
                    </button>
                ) : isTranscribing ? (
                    <div className="flex items-center gap-3 px-6 py-3 text-ink-secondary">
                        <Loader2 size={20} className="animate-spin" />
                        <span>{uploadProgress || '処理中...'}</span>
                    </div>
                ) : (
                    <button
                        onClick={startWithCountdown}
                        className={cn(
                            "flex items-center gap-3 px-6 py-3 rounded-full",
                            "btn-primary text-lg"
                        )}
                    >
                        <Mic size={24} />
                        <span>録音開始</span>
                    </button>
                )}
            </div>

            {!isRecording && !isTranscribing && (
                <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className={cn(
                        "border-2 border-dashed border-paper-400 rounded-script",
                        "p-8 text-center cursor-pointer",
                        "hover:border-accent-gold hover:bg-accent-gold/5",
                        "transition-colors"
                    )}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Upload size={32} className="mx-auto mb-3 text-ink-muted" />
                    <p className="text-ink-secondary mb-1">
                        ファイルをドラッグ&ドロップ
                    </p>
                    <p className="text-sm text-ink-muted">
                        または クリックして選択
                    </p>
                    <p className="text-xs text-ink-muted mt-2">
                        対応形式: WAV, MP3, WebM, OGG, M4A
                    </p>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        onChange={handleFileUpload}
                        className="hidden"
                    />
                </div>
            )}
        </div>
    )
}
