/**
 * Complete transcript view with sections and summary
 */
import React, { useRef, useEffect } from 'react'
import { useProjectStore } from '../stores/project-store'
import TranscriptSegment from './TranscriptSegment'
import { cn } from '../lib/utils'

interface TranscriptViewProps {
    onSeekToSegment: (time: number) => void
}

export default function TranscriptView({ onSeekToSegment }: TranscriptViewProps) {
    const currentProject = useProjectStore(state => state.currentProject())
    const { currentTime, activeSegmentId, setActiveSegmentId } = useProjectStore()
    const containerRef = useRef<HTMLDivElement>(null)

    // Auto-scroll to active segment
    useEffect(() => {
        if (activeSegmentId !== null && containerRef.current) {
            const element = document.getElementById(`segment-${activeSegmentId}`)
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
        }
    }, [activeSegmentId])

    // Update active segment based on current playback time
    useEffect(() => {
        if (!currentProject) return

        const segment = currentProject.transcript.find(
            s => currentTime >= s.start && currentTime <= s.end
        )

        if (segment && segment.id !== activeSegmentId) {
            setActiveSegmentId(segment.id)
        }
    }, [currentTime, currentProject, activeSegmentId, setActiveSegmentId])

    if (!currentProject) {
        return (
            <div className="flex-1 flex items-center justify-center text-ink-muted">
                <p>プロジェクトを選択するか、新規録音を開始してください</p>
            </div>
        )
    }

    const { transcript, summary, headings, language, title } = currentProject

    // Group segments by heading sections
    const sections: Array<{
        heading: string | null
        segments: typeof transcript
    }> = []

    let currentSection: typeof sections[0] = { heading: null, segments: [] }

    for (const segment of transcript) {
        // Check if this segment starts a new section
        const matchingHeading = headings?.find(h => h.startSegmentId === segment.id)

        if (matchingHeading) {
            // Save current section if it has segments
            if (currentSection.segments.length > 0) {
                sections.push(currentSection)
            }
            // Start new section
            currentSection = { heading: matchingHeading.heading, segments: [segment] }
        } else {
            currentSection.segments.push(segment)
        }
    }

    // Don't forget the last section
    if (currentSection.segments.length > 0) {
        sections.push(currentSection)
    }

    return (
        <div ref={containerRef} className="flex-1 overflow-y-auto p-6">
            {/* Title */}
            <h1 className="font-heading text-script-title text-ink-primary text-center mb-4">
                {title || '無題の文字起こし'}
            </h1>

            {/* Decorative divider */}
            <div className="flex items-center justify-center gap-4 mb-8">
                <div className="w-16 h-px bg-accent-gold"></div>
                <div className="w-2 h-2 rotate-45 bg-accent-gold"></div>
                <div className="w-16 h-px bg-accent-gold"></div>
            </div>

            {/* Summary */}
            {summary && (
                <div className="summary-card mb-8">
                    <h3 className="font-heading text-lg text-accent-burgundy mb-2">要約</h3>
                    <p className="text-script-body text-ink-secondary leading-relaxed">
                        {summary}
                    </p>
                </div>
            )}

            {/* Transcript sections */}
            <div className="space-y-6">
                {sections.map((section, sectionIndex) => (
                    <div key={sectionIndex}>
                        {/* Section heading */}
                        {section.heading && (
                            <h2 className="section-heading">{section.heading}</h2>
                        )}

                        {/* Segments */}
                        <div className="space-y-3">
                            {section.segments.map((segment) => (
                                <div key={segment.id} id={`segment-${segment.id}`}>
                                    <TranscriptSegment
                                        segment={segment}
                                        projectId={currentProject.id}
                                        isActive={activeSegmentId === segment.id}
                                        language={language}
                                        onDoubleClick={() => onSeekToSegment(segment.start)}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Empty state */}
            {transcript.length === 0 && (
                <div className="text-center py-16 text-ink-muted">
                    <p className="text-lg mb-2">文字起こしがありません</p>
                    <p className="text-sm">音声ファイルをアップロードするか、録音を開始してください</p>
                </div>
            )}
        </div>
    )
}
