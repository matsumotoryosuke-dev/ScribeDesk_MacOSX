/**
 * Zero State component with drag & drop support
 */
import React, { useState, useCallback, useRef } from 'react'
import { Upload } from 'lucide-react'
import { cn } from '../lib/utils'
import AudioRecorder from './AudioRecorder'
import { useProjectStore } from '../stores/project-store'
import { transcribe, summarize } from '../lib/api'
import { generateId } from '../lib/utils'

export default function ZeroState() {
    const [isDragging, setIsDragging] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [progress, setProgress] = useState<string | null>(null)
    const dropRef = useRef<HTMLDivElement>(null)

    const { addProject, setIsTranscribing } = useProjectStore()

    const processAudio = useCallback(async (file: File) => {
        setIsProcessing(true)
        setIsTranscribing(true)
        setProgress('文字起こし中...')

        try {
            const transcriptResult = await transcribe(file, {
                removeFillers: true,
                diarizationMode: 'accurate'
            })

            setProgress('要約を生成中...')

            let summaryResult = { summary: '', title: '無題の録音', headings: [] as Array<{ heading: string; start_text: string }> }
            try {
                summaryResult = await summarize(transcriptResult.text, transcriptResult.language)
            } catch (e) {
                console.warn('Summarization failed:', e)
            }

            const audioUrl = URL.createObjectURL(file)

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
                title: summaryResult.title || file.name.replace(/\.[^/.]+$/, '') || '無題の録音',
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

        } catch (error) {
            console.error('Processing failed:', error)
            alert(`処理に失敗しました: ${error instanceof Error ? error.message : 'Unknown error'}`)
        } finally {
            setIsProcessing(false)
            setIsTranscribing(false)
            setProgress(null)
        }
    }, [addProject, setIsTranscribing])

    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(true)
    }, [])

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        // Only set to false if leaving the container
        if (dropRef.current && !dropRef.current.contains(e.relatedTarget as Node)) {
            setIsDragging(false)
        }
    }, [])

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
    }, [])

    const handleDrop = useCallback(async (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragging(false)

        const file = e.dataTransfer.files[0]
        if (file && file.type.startsWith('audio/')) {
            await processAudio(file)
        } else if (file) {
            alert('音声ファイルをドロップしてください')
        }
    }, [processAudio])

    return (
        <div
            ref={dropRef}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={cn(
                "flex-1 flex flex-col items-center justify-center text-center p-8 transition-all duration-200",
                isDragging && "bg-accent-gold/10 border-2 border-dashed border-accent-gold rounded-xl"
            )}
        >
            {isDragging ? (
                <div className="flex flex-col items-center gap-4 animate-pulse">
                    <div className="w-24 h-24 rounded-full bg-accent-gold/20 flex items-center justify-center">
                        <Upload size={40} className="text-accent-gold" />
                    </div>
                    <p className="text-xl font-medium text-accent-gold">
                        ファイルをドロップして文字起こし
                    </p>
                </div>
            ) : isProcessing ? (
                <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                        <div className="w-20 h-20 rounded-full border-4 border-paper-300 dark:border-dark-border border-t-accent-gold dark:border-t-accent-gold animate-spin" />
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-medium text-ink-primary dark:text-dark-text">
                            {progress || '処理中...'}
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-sm text-ink-muted dark:text-dark-muted">
                            <span className={progress?.includes('文字起こし') ? 'text-accent-gold' : ''}>
                                ① 文字起こし
                            </span>
                            <span>→</span>
                            <span className={progress?.includes('要約') ? 'text-accent-gold' : ''}>
                                ② 要約生成
                            </span>
                            <span>→</span>
                            <span className={progress?.includes('完了') ? 'text-accent-gold' : ''}>
                                ③ 完了
                            </span>
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <div className="mb-8">
                        <div className="w-20 h-20 rounded-full bg-accent-gold/10 flex items-center justify-center mx-auto mb-4">
                            <div className="w-12 h-12 rounded-full overflow-hidden">
                                <img src="/images/icon.png" alt="ScribeDesk Logo" className="w-full h-full object-cover" />
                            </div>
                        </div>
                        <h2 className="font-heading text-3xl text-ink-primary dark:text-dark-text mb-2">
                            ScribeDesk
                        </h2>
                        <p className="text-ink-secondary dark:text-dark-muted max-w-md">
                            ローカルで動作する文字起こしアプリ。<br />
                            録音、話者分離、要約まで全てオフラインで完結します。
                        </p>
                    </div>

                    <AudioRecorder compact onTranscriptionComplete={() => { }} />

                    <p className="text-xs text-ink-muted dark:text-dark-muted mt-8">
                        ファイルをドラッグ&ドロップ、または上のボタンから開始<br />
                        対応形式: WAV, MP3, WebM, OGG, M4A
                    </p>
                </>
            )}
        </div>
    )
}
