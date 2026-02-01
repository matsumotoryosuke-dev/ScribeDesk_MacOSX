/**
 * Export dialog for PDF and SRT
 */
import React, { useState } from 'react'
import { Download, FileText, Subtitles, X, Loader2 } from 'lucide-react'
import { cn } from '../lib/utils'
import { useProjectStore } from '../stores/project-store'
import { exportPDF, exportSRT } from '../lib/export'

interface ExportDialogProps {
    isOpen: boolean
    onClose: () => void
}

export default function ExportDialog({ isOpen, onClose }: ExportDialogProps) {
    const [isExporting, setIsExporting] = useState(false)
    const [exportType, setExportType] = useState<'pdf' | 'srt' | null>(null)

    const currentProject = useProjectStore(state => state.currentProject())

    if (!isOpen || !currentProject) return null

    const handleExport = async (type: 'pdf' | 'srt') => {
        setIsExporting(true)
        setExportType(type)

        try {
            if (type === 'pdf') {
                await exportPDF(currentProject)
            } else {
                exportSRT(currentProject)
            }
            onClose()
        } catch (error) {
            console.error('Export failed:', error)
            alert(`エクスポートに失敗しました: ${error instanceof Error ? error.message : 'Unknown error'}`)
        } finally {
            setIsExporting(false)
            setExportType(null)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-ink-primary/40"
                onClick={onClose}
            />

            {/* Dialog */}
            <div className="relative bg-paper-50 rounded-script shadow-lg w-full max-w-md p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <Download size={20} className="text-accent-gold" />
                        <h2 className="font-heading text-xl text-ink-primary">エクスポート</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn-icon"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Project info */}
                <div className="mb-6 p-3 bg-paper-100 rounded-script border border-paper-300">
                    <p className="text-sm text-ink-secondary">エクスポート対象:</p>
                    <p className="font-medium text-ink-primary truncate">{currentProject.title}</p>
                </div>

                {/* Export options */}
                <div className="space-y-3">
                    {/* PDF */}
                    <button
                        onClick={() => handleExport('pdf')}
                        disabled={isExporting}
                        className={cn(
                            "w-full flex items-center gap-4 p-4 rounded-script border",
                            "hover:bg-paper-100 hover:border-accent-gold transition-colors",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                            isExporting && exportType === 'pdf'
                                ? "border-accent-gold bg-paper-100"
                                : "border-paper-300"
                        )}
                    >
                        <div className="w-10 h-10 rounded-full bg-accent-burgundy/10 flex items-center justify-center">
                            {isExporting && exportType === 'pdf' ? (
                                <Loader2 size={20} className="text-accent-burgundy animate-spin" />
                            ) : (
                                <FileText size={20} className="text-accent-burgundy" />
                            )}
                        </div>
                        <div className="text-left">
                            <p className="font-medium text-ink-primary">PDF形式</p>
                            <p className="text-sm text-ink-muted">台本形式のPDFドキュメント</p>
                        </div>
                    </button>

                    {/* SRT */}
                    <button
                        onClick={() => handleExport('srt')}
                        disabled={isExporting}
                        className={cn(
                            "w-full flex items-center gap-4 p-4 rounded-script border",
                            "hover:bg-paper-100 hover:border-accent-gold transition-colors",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                            isExporting && exportType === 'srt'
                                ? "border-accent-gold bg-paper-100"
                                : "border-paper-300"
                        )}
                    >
                        <div className="w-10 h-10 rounded-full bg-accent-gold/10 flex items-center justify-center">
                            {isExporting && exportType === 'srt' ? (
                                <Loader2 size={20} className="text-accent-gold animate-spin" />
                            ) : (
                                <Subtitles size={20} className="text-accent-gold" />
                            )}
                        </div>
                        <div className="text-left">
                            <p className="font-medium text-ink-primary">SRT形式</p>
                            <p className="text-sm text-ink-muted">字幕ファイル（動画編集用）</p>
                        </div>
                    </button>
                </div>

                {/* Cancel button */}
                <div className="mt-6 flex justify-end">
                    <button
                        onClick={onClose}
                        className="btn-secondary"
                    >
                        キャンセル
                    </button>
                </div>
            </div>
        </div>
    )
}
