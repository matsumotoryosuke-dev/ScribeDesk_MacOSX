/**
 * Settings dialog component
 */
import React, { useState, useEffect } from 'react'
import { Settings, X, Mic, Volume2, Languages, Zap, Moon, Sun } from 'lucide-react'
import { cn } from '../lib/utils'

interface SettingsDialogProps {
    isOpen: boolean
    onClose: () => void
}

interface AppSettings {
    language: 'auto' | 'ja' | 'en'
    diarizationMode: 'fast' | 'accurate'
    removeFillers: boolean
    autoSave: boolean
    darkMode: boolean
}

const defaultSettings: AppSettings = {
    language: 'auto',
    diarizationMode: 'accurate',
    removeFillers: true,
    autoSave: true,
    darkMode: false
}

export default function SettingsDialog({ isOpen, onClose }: SettingsDialogProps) {
    const [settings, setSettings] = useState<AppSettings>(defaultSettings)
    const [loaded, setLoaded] = useState(false)

    // Load settings from localStorage on mount (client-side only)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('scribe-desk-settings')
            if (saved) {
                setSettings({ ...defaultSettings, ...JSON.parse(saved) })
            }
            setLoaded(true)
        }
    }, [])

    const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
        const newSettings = { ...settings, [key]: value }
        setSettings(newSettings)
        localStorage.setItem('scribe-desk-settings', JSON.stringify(newSettings))

        // Apply dark mode immediately
        if (key === 'darkMode') {
            if (value) {
                document.documentElement.classList.add('dark')
            } else {
                document.documentElement.classList.remove('dark')
            }
        }
    }

    // Apply dark mode on load
    useEffect(() => {
        if (loaded && settings.darkMode) {
            document.documentElement.classList.add('dark')
        }
    }, [loaded, settings.darkMode])

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-ink-primary/40"
                onClick={onClose}
            />

            {/* Dialog */}
            <div className="relative bg-paper-50 dark:bg-dark-surface rounded-script shadow-lg w-full max-w-md p-6 border border-transparent dark:border-dark-border">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-2">
                        <Settings size={20} className="text-accent-gold" />
                        <h2 className="font-heading text-xl text-ink-primary dark:text-dark-text">設定</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="btn-icon"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-6">
                    {/* Language */}
                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-ink-primary dark:text-dark-text mb-2">
                            <Languages size={16} className="text-ink-muted dark:text-dark-muted" />
                            言語設定
                        </label>
                        <select
                            value={settings.language}
                            onChange={(e) => updateSetting('language', e.target.value as AppSettings['language'])}
                            className={cn(
                                "w-full p-2 rounded-script border border-paper-400 dark:border-dark-border",
                                "bg-paper-50 dark:bg-dark-surface text-ink-primary dark:text-dark-text",
                                "focus:outline-none focus:ring-2 focus:ring-accent-gold/50"
                            )}
                        >
                            <option value="auto">自動検出</option>
                            <option value="ja">日本語</option>
                            <option value="en">English</option>
                        </select>
                        <p className="text-xs text-ink-muted dark:text-dark-muted mt-1">
                            文字起こしの言語を指定します
                        </p>
                    </div>

                    {/* Diarization mode */}
                    <div>
                        <label className="flex items-center gap-2 text-sm font-medium text-ink-primary dark:text-dark-text mb-2">
                            <Mic size={16} className="text-ink-muted dark:text-dark-muted" />
                            話者分離モード
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                onClick={() => updateSetting('diarizationMode', 'fast')}
                                className={cn(
                                    "p-3 rounded-script border text-center transition-colors",
                                    settings.diarizationMode === 'fast'
                                        ? "border-accent-gold bg-accent-gold/10 dark:bg-accent-gold/20 text-ink-primary dark:text-dark-text"
                                        : "border-paper-400 dark:border-dark-border text-ink-secondary dark:text-dark-muted hover:bg-paper-100 dark:hover:bg-dark-elevated"
                                )}
                            >
                                <Zap size={18} className="mx-auto mb-1" />
                                <span className="text-sm font-medium">高速</span>
                                <p className="text-xs text-ink-muted dark:text-dark-muted mt-1">処理時間短縮</p>
                            </button>
                            <button
                                onClick={() => updateSetting('diarizationMode', 'accurate')}
                                className={cn(
                                    "p-3 rounded-script border text-center transition-colors",
                                    settings.diarizationMode === 'accurate'
                                        ? "border-accent-gold bg-accent-gold/10 dark:bg-accent-gold/20 text-ink-primary dark:text-dark-text"
                                        : "border-paper-400 dark:border-dark-border text-ink-secondary dark:text-dark-muted hover:bg-paper-100 dark:hover:bg-dark-elevated"
                                )}
                            >
                                <Volume2 size={18} className="mx-auto mb-1" />
                                <span className="text-sm font-medium">正確</span>
                                <p className="text-xs text-ink-muted dark:text-dark-muted mt-1">高精度な分離</p>
                            </button>
                        </div>
                    </div>

                    {/* Toggles */}
                    <div className="space-y-4">
                        {/* Remove fillers */}
                        <div className="flex items-center justify-between">
                            <div className="flex-1 pr-4">
                                <p className="text-sm font-medium text-ink-primary dark:text-dark-text">フィラーワード除去</p>
                                <p className="text-xs text-ink-muted dark:text-dark-muted">「えー」「あのー」などを自動削除</p>
                            </div>
                            <button
                                onClick={() => updateSetting('removeFillers', !settings.removeFillers)}
                                className={cn(
                                    "relative w-12 h-7 rounded-full transition-colors flex-shrink-0",
                                    settings.removeFillers ? "bg-accent-gold" : "bg-paper-400 dark:bg-gray-600"
                                )}
                            >
                                <span
                                    className={cn(
                                        "absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-200",
                                        settings.removeFillers ? "left-6" : "left-1"
                                    )}
                                />
                            </button>
                        </div>

                        {/* Auto save */}
                        <div className="flex items-center justify-between">
                            <div className="flex-1 pr-4">
                                <p className="text-sm font-medium text-ink-primary dark:text-dark-text">自動保存</p>
                                <p className="text-xs text-ink-muted dark:text-dark-muted">編集内容を自動的に保存</p>
                            </div>
                            <button
                                onClick={() => updateSetting('autoSave', !settings.autoSave)}
                                className={cn(
                                    "relative w-12 h-7 rounded-full transition-colors flex-shrink-0",
                                    settings.autoSave ? "bg-accent-gold" : "bg-paper-400 dark:bg-gray-600"
                                )}
                            >
                                <span
                                    className={cn(
                                        "absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-200",
                                        settings.autoSave ? "left-6" : "left-1"
                                    )}
                                />
                            </button>
                        </div>

                        {/* Dark mode */}
                        <div className="flex items-center justify-between pt-2 border-t border-paper-300 dark:border-dark-border">
                            <div className="flex-1 pr-4">
                                <div className="flex items-center gap-2">
                                    {settings.darkMode ? <Moon size={16} className="text-accent-gold" /> : <Sun size={16} className="text-accent-gold" />}
                                    <p className="text-sm font-medium text-ink-primary dark:text-dark-text">ダークモード</p>
                                </div>
                                <p className="text-xs text-ink-muted dark:text-dark-muted mt-0.5">目に優しい暗いテーマ</p>
                            </div>
                            <button
                                onClick={() => updateSetting('darkMode', !settings.darkMode)}
                                className={cn(
                                    "relative w-12 h-7 rounded-full transition-colors flex-shrink-0",
                                    settings.darkMode ? "bg-accent-gold" : "bg-paper-400 dark:bg-gray-600"
                                )}
                            >
                                <span
                                    className={cn(
                                        "absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-200",
                                        settings.darkMode ? "left-6" : "left-1"
                                    )}
                                />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Close button */}
                <div className="mt-6 flex justify-end">
                    <button
                        onClick={onClose}
                        className="btn-primary"
                    >
                        閉じる
                    </button>
                </div>
            </div>
        </div>
    )
}
