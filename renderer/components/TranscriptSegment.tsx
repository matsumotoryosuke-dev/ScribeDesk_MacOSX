/**
 * Individual transcript segment component
 */
import React, { useState, useRef, useEffect } from 'react'
import { Edit2, Trash2, Check, X } from 'lucide-react'
import { cn, formatTime, getSpeakerColor } from '../lib/utils'
import { useProjectStore, TranscriptSegment as SegmentType } from '../stores/project-store'

interface TranscriptSegmentProps {
    segment: SegmentType
    projectId: string
    isActive: boolean
    language: string
    onDoubleClick: () => void
}

export default function TranscriptSegment({
    segment,
    projectId,
    isActive,
    language,
    onDoubleClick
}: TranscriptSegmentProps) {
    const [isEditing, setIsEditing] = useState(false)
    const [editText, setEditText] = useState(segment.text)
    const [isHovered, setIsHovered] = useState(false)
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    const { updateSegmentText, removeSegment, setActiveSegmentId, editingSegmentId, setEditingSegmentId } = useProjectStore()

    // Focus textarea when editing starts
    useEffect(() => {
        if (isEditing && textareaRef.current) {
            textareaRef.current.focus()
            textareaRef.current.select()
        }
    }, [isEditing])

    // Sync with store editing state
    useEffect(() => {
        if (editingSegmentId === segment.id) {
            setIsEditing(true)
        } else {
            setIsEditing(false)
        }
    }, [editingSegmentId, segment.id])

    const handleStartEdit = () => {
        setEditText(segment.text)
        setEditingSegmentId(segment.id)
    }

    const handleSave = () => {
        if (editText.trim() !== segment.text) {
            updateSegmentText(projectId, segment.id, editText.trim())
        }
        setEditingSegmentId(null)
    }

    const handleCancel = () => {
        setEditText(segment.text)
        setEditingSegmentId(null)
    }

    const handleDelete = () => {
        if (confirm('このセグメントを削除しますか？対応する音声もトリムアウトされます。')) {
            removeSegment(projectId, segment.id)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSave()
        } else if (e.key === 'Escape') {
            handleCancel()
        }
    }

    const handleDoubleClick = () => {
        setActiveSegmentId(segment.id)
        onDoubleClick()
    }

    // Get speaker display name
    const speakerName = segment.speaker?.replace('SPEAKER_', '話者') || '不明'
    const speakerColorClass = getSpeakerColor(segment.speaker)

    return (
        <div
            className={cn(
                "script-segment group",
                isActive && "active"
            )}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onDoubleClick={handleDoubleClick}
        >
            {/* Header: Speaker and Timestamp */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                    {/* Speaker label */}
                    <span className={cn("speaker-label", speakerColorClass)}>
                        {speakerName}
                    </span>

                    {/* Timestamp */}
                    <span className="timestamp">
                        {formatTime(segment.start)}
                    </span>
                </div>

                {/* Action buttons */}
                <div className={cn(
                    "flex items-center gap-1 transition-opacity duration-200",
                    isHovered || isEditing ? "opacity-100" : "opacity-0"
                )}>
                    {isEditing ? (
                        <>
                            <button
                                onClick={handleSave}
                                className="btn-icon text-green-600 hover:bg-green-50"
                                title="保存"
                            >
                                <Check size={16} />
                            </button>
                            <button
                                onClick={handleCancel}
                                className="btn-icon text-red-600 hover:bg-red-50"
                                title="キャンセル"
                            >
                                <X size={16} />
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={handleStartEdit}
                                className="btn-icon"
                                title="編集"
                            >
                                <Edit2 size={16} />
                            </button>
                            <button
                                onClick={handleDelete}
                                className="btn-icon text-red-500 hover:bg-red-50"
                                title="削除"
                            >
                                <Trash2 size={16} />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Text content */}
            {isEditing ? (
                <textarea
                    ref={textareaRef}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={handleSave}
                    className={cn(
                        "w-full min-h-[60px] p-2 rounded-sm resize-none",
                        "edit-mode text-script-body",
                        "focus:ring-2 focus:ring-accent-gold/50"
                    )}
                    placeholder="テキストを入力..."
                />
            ) : (
                <p className={cn(
                    "transcript-text cursor-pointer",
                    language !== 'ja' && 'en'
                )}>
                    {segment.text}
                </p>
            )}
        </div>
    )
}
