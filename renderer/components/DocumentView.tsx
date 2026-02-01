/**
 * Descript-style Document View for Transcripts
 * Google Docs / Word-like continuous text with speaker labels in margin
 */
import React, { useRef, useEffect, useState, useCallback } from 'react'
import { cn, formatTime, getSpeakerColor } from '../lib/utils'
import { useProjectStore, TranscriptSegment } from '../stores/project-store'

interface DocumentViewProps {
    onSeekToSegment?: (time: number) => void
}

export default function DocumentView({ onSeekToSegment }: DocumentViewProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const [editingId, setEditingId] = useState<number | null>(null)
    const [editText, setEditText] = useState('')

    const currentProject = useProjectStore(state => state.currentProject())
    const activeSegmentId = useProjectStore(state => state.activeSegmentId)
    const setActiveSegmentId = useProjectStore(state => state.setActiveSegmentId)
    const currentTime = useProjectStore(state => state.currentTime)
    const updateSegmentText = useProjectStore(state => state.updateSegmentText)

    const segments = currentProject?.transcript || []

    // Group segments by speaker for visual continuity
    const groupedSegments = segments.reduce<Array<{
        speaker: string | undefined
        segments: TranscriptSegment[]
        startTime: number
    }>>((acc, segment) => {
        const lastGroup = acc[acc.length - 1]

        if (lastGroup && lastGroup.speaker === segment.speaker) {
            lastGroup.segments.push(segment)
        } else {
            acc.push({
                speaker: segment.speaker,
                segments: [segment],
                startTime: segment.start
            })
        }

        return acc
    }, [])

    // Auto-scroll to active segment
    useEffect(() => {
        if (activeSegmentId !== null && containerRef.current) {
            const element = document.getElementById(`doc-segment-${activeSegmentId}`)
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
        }
    }, [activeSegmentId])

    // Update active segment based on playback time
    useEffect(() => {
        if (!currentProject || segments.length === 0) return

        const currentSegment = segments.find((seg, idx) => {
            const nextSeg = segments[idx + 1]
            return currentTime >= seg.start && (!nextSeg || currentTime < nextSeg.start)
        })

        if (currentSegment && currentSegment.id !== activeSegmentId) {
            setActiveSegmentId(currentSegment.id)
        }
    }, [currentTime, segments, activeSegmentId, setActiveSegmentId, currentProject])

    // Handle segment click to seek
    const handleSegmentClick = useCallback((segment: TranscriptSegment) => {
        setActiveSegmentId(segment.id)
        onSeekToSegment?.(segment.start)
    }, [setActiveSegmentId, onSeekToSegment])

    // Handle text editing
    const handleDoubleClick = useCallback((segment: TranscriptSegment) => {
        setEditingId(segment.id)
        setEditText(segment.text)
    }, [])

    const handleSave = useCallback(() => {
        if (editingId !== null && currentProject && editText.trim()) {
            updateSegmentText(currentProject.id, editingId, editText.trim())
        }
        setEditingId(null)
        setEditText('')
    }, [editingId, editText, currentProject, updateSegmentText])

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSave()
        } else if (e.key === 'Escape') {
            setEditingId(null)
            setEditText('')
        }
    }, [handleSave])

    if (!currentProject) {
        return null
    }

    return (
        <div
            ref={containerRef}
            className="flex-1 overflow-y-auto bg-white dark:bg-dark-bg transition-colors duration-200"
        >
            {/* Title */}
            <div className="max-w-3xl mx-auto px-8 py-6 border-b border-paper-200 dark:border-dark-border">
                <h1 className="font-heading text-3xl text-ink-primary dark:text-dark-text mb-2">
                    {currentProject.title}
                </h1>
                {currentProject.summary && (
                    <p className="text-ink-secondary dark:text-dark-muted leading-relaxed">
                        {currentProject.summary}
                    </p>
                )}
            </div>

            {/* Document content */}
            <div className="max-w-3xl mx-auto px-8 py-6">
                {groupedSegments.map((group, groupIdx) => (
                    <div key={groupIdx} className="mb-6 group">
                        {/* Speaker header */}
                        <div className="flex items-center gap-3 mb-2">
                            <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium"
                                style={{ backgroundColor: getSpeakerColor(group.speaker) }}
                            >
                                {(group.speaker || '?').charAt(0)}
                            </div>
                            <div>
                                <span className="font-medium text-ink-primary dark:text-dark-text">
                                    {group.speaker || '不明'}
                                </span>
                                <span className="text-ink-muted dark:text-dark-muted text-sm ml-2">
                                    {formatTime(group.startTime)}
                                </span>
                            </div>
                        </div>

                        {/* Segments as continuous text */}
                        <div className="pl-11">
                            {group.segments.map(segment => {
                                const isActive = segment.id === activeSegmentId
                                const isEditing = segment.id === editingId

                                return (
                                    <span
                                        key={segment.id}
                                        id={`doc-segment-${segment.id}`}
                                        onClick={() => handleSegmentClick(segment)}
                                        onDoubleClick={() => handleDoubleClick(segment)}
                                        className={cn(
                                            "cursor-pointer transition-colors inline",
                                            isActive && "bg-accent-gold/20 rounded px-0.5",
                                            !isActive && "hover:bg-paper-100 dark:hover:bg-dark-surface rounded px-0.5"
                                        )}
                                    >
                                        {isEditing ? (
                                            <input
                                                type="text"
                                                value={editText}
                                                onChange={e => setEditText(e.target.value)}
                                                onBlur={handleSave}
                                                onKeyDown={handleKeyDown}
                                                autoFocus
                                                className="bg-accent-gold/10 text-ink-primary dark:text-dark-text border-b-2 border-accent-gold outline-none px-1"
                                                style={{ width: `${editText.length + 2}ch` }}
                                            />
                                        ) : (
                                            <span className="text-ink-primary dark:text-dark-text leading-relaxed">
                                                {segment.text}
                                            </span>
                                        )}
                                        {' '}
                                    </span>
                                )
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
