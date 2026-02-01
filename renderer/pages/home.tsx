/**
 * ScribeDesk Main Page
 */
import React, { useState, useCallback, useRef } from 'react'
import Head from 'next/head'
import { Settings, Download, X, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react'
import { useProjectStore } from '../stores/project-store'
import ProjectSidebar from '../components/ProjectSidebar'
import AudioRecorder from '../components/AudioRecorder'
import AudioPlayer from '../components/AudioPlayer'
import DocumentView from '../components/DocumentView'
import ZeroState from '../components/ZeroState'
import ExportDialog from '../components/ExportDialog'
import SettingsDialog from '../components/SettingsDialog'
import { cn } from '../lib/utils'
import { checkHealth } from '../lib/api'

export default function HomePage() {
  const [showNewProject, setShowNewProject] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline' | 'processing'>('checking')

  const audioPlayerRef = useRef<{ seekTo: (time: number) => void } | null>(null)

  const currentProject = useProjectStore(state => state.currentProject())
  const isTranscribing = useProjectStore(state => state.isTranscribing)

  // Check backend status
  const checkBackend = useCallback(async () => {
    // Don't check while transcribing - show processing instead
    if (isTranscribing) {
      setBackendStatus('processing')
      return
    }
    setBackendStatus('checking')
    const isOnline = await checkHealth()
    setBackendStatus(isOnline ? 'online' : 'offline')
  }, [isTranscribing])

  // Update status when transcription state changes
  React.useEffect(() => {
    if (isTranscribing) {
      setBackendStatus('processing')
    } else {
      checkBackend()
    }
  }, [isTranscribing, checkBackend])

  // Check backend status on mount
  React.useEffect(() => {
    checkBackend()

    // Check periodically (but not if transcribing)
    const interval = setInterval(() => {
      if (!isTranscribing) {
        checkBackend()
      }
    }, 30000)
    return () => clearInterval(interval)
  }, [checkBackend, isTranscribing])

  const handleNewProject = () => {
    setShowNewProject(true)
  }

  const handleTranscriptionComplete = () => {
    setShowNewProject(false)
  }

  const handleSeekToSegment = useCallback((time: number) => {
    // This will be handled by the AudioPlayer via store
  }, [])

  return (
    <>
      <Head>
        <title>ScribeDesk - 文字起こしアプリ</title>
      </Head>

      <div className="h-screen flex flex-col bg-paper-100 dark:bg-dark-bg transition-colors duration-200">
        {/* Header */}
        <header className="h-12 bg-paper-50 dark:bg-dark-surface border-b border-paper-300 dark:border-dark-border flex items-center justify-between pl-20 pr-4 drag-region transition-colors duration-200">
          <div className="flex items-center gap-3 no-drag">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded overflow-hidden">
                <img src="/images/icon.png" alt="ScribeDesk Logo" className="w-full h-full object-cover" />
              </div>
              <h1 className="font-heading text-lg text-ink-primary dark:text-dark-text transition-colors duration-200">ScribeDesk</h1>
            </div>

            {/* Backend status - clickable to retry */}
            <button
              onClick={checkBackend}
              disabled={backendStatus === 'processing'}
              className={cn(
                "flex items-center gap-1 text-xs px-2 py-1 rounded-full transition-colors",
                backendStatus === 'online' && "bg-green-100 text-green-700 hover:bg-green-200",
                backendStatus === 'offline' && "bg-red-100 text-red-700 hover:bg-red-200",
                backendStatus === 'checking' && "bg-paper-200 text-ink-muted",
                backendStatus === 'processing' && "bg-blue-100 text-blue-700 cursor-default"
              )}
              title={backendStatus === 'processing' ? '処理中...' : 'クリックして再接続'}
            >
              {backendStatus === 'online' && <CheckCircle size={12} />}
              {backendStatus === 'offline' && <RefreshCw size={12} />}
              {backendStatus === 'checking' && <RefreshCw size={12} className="animate-spin" />}
              {backendStatus === 'processing' && <RefreshCw size={12} className="animate-spin" />}
              <span>
                {backendStatus === 'online' && 'バックエンド接続中'}
                {backendStatus === 'offline' && '再接続'}
                {backendStatus === 'checking' && '確認中...'}
                {backendStatus === 'processing' && '処理中...'}
              </span>
            </button>
          </div>

          {/* Header actions */}
          <div className="flex items-center gap-2 no-drag">
            {currentProject && (
              <button
                onClick={() => setShowExport(true)}
                className="btn-secondary flex items-center gap-1.5 text-sm py-1.5"
              >
                <Download size={16} />
                <span>エクスポート</span>
              </button>
            )}

            <button
              onClick={() => setShowSettings(true)}
              className="btn-icon"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Main content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar */}
          <ProjectSidebar onNewProject={handleNewProject} />

          {/* Main area */}
          <main className="flex-1 flex flex-col overflow-hidden bg-paper-100 dark:bg-dark-bg transition-colors duration-200">
            {/* New project overlay */}
            {showNewProject && (
              <div className="absolute inset-0 z-40 bg-paper-100/95 flex items-center justify-center">
                <div className="max-w-md w-full p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-heading text-2xl text-ink-primary">新規録音</h2>
                    <button
                      onClick={() => setShowNewProject(false)}
                      className="btn-icon"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {backendStatus === 'offline' ? (
                    <div className="text-center py-8">
                      <AlertCircle size={48} className="mx-auto text-red-500 mb-4" />
                      <p className="text-ink-primary font-medium mb-2">
                        バックエンドに接続できません
                      </p>
                      <p className="text-ink-muted text-sm">
                        Pythonバックエンドを起動してください:
                      </p>
                      <code className="block mt-2 p-2 bg-paper-200 rounded text-sm font-mono">
                        cd python-backend && python main.py
                      </code>
                    </div>
                  ) : (
                    <AudioRecorder onTranscriptionComplete={handleTranscriptionComplete} />
                  )}
                </div>
              </div>
            )}

            {/* Current project view */}
            {currentProject ? (
              <>
                {/* Audio player */}
                <div className="p-4 border-b border-paper-300">
                  <AudioPlayer
                    audioUrl={currentProject.audioPath}
                    onSeek={handleSeekToSegment}
                  />
                </div>

                {/* Document-style Transcript */}
                <DocumentView onSeekToSegment={handleSeekToSegment} />
              </>
            ) : (
              /* Empty state - improved with dual CTAs and drag/drop */
              <ZeroState />
            )}
          </main>
        </div>
      </div>

      {/* Dialogs */}
      <ExportDialog isOpen={showExport} onClose={() => setShowExport(false)} />
      <SettingsDialog isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </>
  )
}
