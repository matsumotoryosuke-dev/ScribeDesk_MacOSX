/**
 * Audio Player with Waveform visualization
 */
import React, { useEffect, useRef, useState, useCallback } from 'react'
import WaveSurfer from 'wavesurfer.js'
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { cn, formatTime } from '../lib/utils'
import { useProjectStore } from '../stores/project-store'

interface AudioPlayerProps {
    audioUrl: string
    onTimeUpdate?: (time: number) => void
    onSeek?: (time: number) => void
}

export default function AudioPlayer({ audioUrl, onTimeUpdate, onSeek }: AudioPlayerProps) {
    const waveformRef = useRef<HTMLDivElement>(null)
    const wavesurfer = useRef<WaveSurfer | null>(null)

    const [isReady, setIsReady] = useState(false)
    const [duration, setDuration] = useState(0)
    const [volume, setVolume] = useState(0.8)
    const [isMuted, setIsMuted] = useState(false)
    const [playbackRate, setPlaybackRate] = useState(1)

    const { isPlaying, setIsPlaying, currentTime, setCurrentTime, activeSegmentId } = useProjectStore()
    const currentProject = useProjectStore(state => state.currentProject())

    // Initialize WaveSurfer
    useEffect(() => {
        if (!waveformRef.current || !audioUrl) return

        wavesurfer.current = WaveSurfer.create({
            container: waveformRef.current,
            waveColor: '#D4CFC5',
            progressColor: '#C9A227',
            cursorColor: '#722F37',
            cursorWidth: 2,
            barWidth: 2,
            barGap: 1,
            barRadius: 2,
            height: 80,
            normalize: true,
            backend: 'WebAudio',
        })

        wavesurfer.current.load(audioUrl)

        wavesurfer.current.on('ready', () => {
            setIsReady(true)
            setDuration(wavesurfer.current?.getDuration() || 0)
            wavesurfer.current?.setVolume(volume)
        })

        wavesurfer.current.on('audioprocess', (time) => {
            setCurrentTime(time)
            onTimeUpdate?.(time)
        })

        wavesurfer.current.on('seeking', (time) => {
            setCurrentTime(time)
            onSeek?.(time)
        })

        wavesurfer.current.on('play', () => setIsPlaying(true))
        wavesurfer.current.on('pause', () => setIsPlaying(false))
        wavesurfer.current.on('finish', () => setIsPlaying(false))

        return () => {
            wavesurfer.current?.destroy()
        }
    }, [audioUrl])

    // Handle play/pause
    const togglePlayPause = useCallback(() => {
        if (!wavesurfer.current) return
        wavesurfer.current.playPause()
    }, [])

    // Handle seek
    const seekTo = useCallback((time: number) => {
        if (!wavesurfer.current || !isReady) return
        const progress = time / duration
        wavesurfer.current.seekTo(progress)
    }, [duration, isReady])

    // External seek (from transcript click)
    useEffect(() => {
        if (activeSegmentId !== null && currentProject) {
            const segment = currentProject.transcript.find(s => s.id === activeSegmentId)
            if (segment) {
                seekTo(segment.start)
            }
        }
    }, [activeSegmentId, currentProject, seekTo])

    // Handle skip
    const skip = (seconds: number) => {
        if (!wavesurfer.current) return
        const newTime = Math.max(0, Math.min(duration, currentTime + seconds))
        seekTo(newTime)
    }

    // Handle volume
    const toggleMute = () => {
        if (!wavesurfer.current) return
        const newMuted = !isMuted
        setIsMuted(newMuted)
        wavesurfer.current.setVolume(newMuted ? 0 : volume)
    }

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newVolume = parseFloat(e.target.value)
        setVolume(newVolume)
        setIsMuted(newVolume === 0)
        wavesurfer.current?.setVolume(newVolume)
    }

    // Handle playback rate
    const handleRateChange = () => {
        const rates = [0.5, 0.75, 1, 1.25, 1.5, 2]
        const currentIndex = rates.indexOf(playbackRate)
        const nextIndex = (currentIndex + 1) % rates.length
        const newRate = rates[nextIndex]
        setPlaybackRate(newRate)
        wavesurfer.current?.setPlaybackRate(newRate)
    }

    return (
        <div className="waveform-container">
            {/* Waveform */}
            <div ref={waveformRef} className="mb-4" />

            {/* Controls */}
            <div className="flex items-center justify-between">
                {/* Time display */}
                <div className="text-script-timestamp font-mono text-ink-secondary dark:text-dark-muted w-32">
                    {formatTime(currentTime)} / {formatTime(duration)}
                </div>

                {/* Playback controls */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => skip(-10)}
                        className="btn-icon"
                        title="10秒戻る"
                    >
                        <SkipBack size={20} />
                    </button>

                    <button
                        onClick={togglePlayPause}
                        disabled={!isReady}
                        className={cn(
                            "w-12 h-12 rounded-full flex items-center justify-center",
                            "bg-accent-gold text-paper-50",
                            "hover:bg-accent-goldDark transition-colors",
                            "disabled:opacity-50 disabled:cursor-not-allowed"
                        )}
                    >
                        {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
                    </button>

                    <button
                        onClick={() => skip(10)}
                        className="btn-icon"
                        title="10秒進む"
                    >
                        <SkipForward size={20} />
                    </button>
                </div>

                {/* Volume and rate */}
                <div className="flex items-center gap-4 w-32 justify-end">
                    {/* Playback rate */}
                    <button
                        onClick={handleRateChange}
                        className="btn-icon text-xs font-mono px-2"
                        title="再生速度"
                    >
                        {playbackRate}x
                    </button>

                    {/* Volume */}
                    <div className="flex items-center gap-1">
                        <button onClick={toggleMute} className="btn-icon">
                            {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                        </button>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={isMuted ? 0 : volume}
                            onChange={handleVolumeChange}
                            className="w-16 h-1 accent-accent-gold"
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}
