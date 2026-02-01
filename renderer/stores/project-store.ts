/**
 * ScribeDesk State Management using Zustand
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export interface TranscriptSegment {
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
}

export interface Project {
    id: string
    title: string
    createdAt: string
    updatedAt: string
    audioPath: string
    duration: number
    language: string
    transcript: TranscriptSegment[]
    summary?: string
    headings?: Array<{
        heading: string
        startSegmentId: number
    }>
    removedSegments: Array<{
        start: number
        end: number
    }>
}

interface ProjectStore {
    // State
    projects: Project[]
    currentProjectId: string | null
    isRecording: boolean
    isTranscribing: boolean
    isPlaying: boolean
    currentTime: number
    activeSegmentId: number | null
    editingSegmentId: number | null

    // Computed
    currentProject: () => Project | null

    // Actions
    setCurrentProject: (id: string | null) => void
    addProject: (project: Project) => void
    updateProject: (id: string, updates: Partial<Project>) => void
    deleteProject: (id: string) => void

    setIsRecording: (value: boolean) => void
    setIsTranscribing: (value: boolean) => void
    setIsPlaying: (value: boolean) => void
    setCurrentTime: (time: number) => void
    setActiveSegmentId: (id: number | null) => void
    setEditingSegmentId: (id: number | null) => void

    // Segment actions
    updateSegmentText: (projectId: string, segmentId: number, text: string) => void
    removeSegment: (projectId: string, segmentId: number) => void
    updateSpeakerName: (projectId: string, oldName: string, newName: string) => void
}

export const useProjectStore = create<ProjectStore>()(
    persist(
        (set, get) => ({
            // Initial state
            projects: [],
            currentProjectId: null,
            isRecording: false,
            isTranscribing: false,
            isPlaying: false,
            currentTime: 0,
            activeSegmentId: null,
            editingSegmentId: null,

            // Computed
            currentProject: () => {
                const state = get()
                return state.projects.find(p => p.id === state.currentProjectId) || null
            },

            // Actions
            setCurrentProject: (id) => set({ currentProjectId: id }),

            addProject: (project) => set((state) => ({
                projects: [project, ...state.projects],
                currentProjectId: project.id
            })),

            updateProject: (id, updates) => set((state) => ({
                projects: state.projects.map(p =>
                    p.id === id
                        ? { ...p, ...updates, updatedAt: new Date().toISOString() }
                        : p
                )
            })),

            deleteProject: (id) => set((state) => ({
                projects: state.projects.filter(p => p.id !== id),
                currentProjectId: state.currentProjectId === id ? null : state.currentProjectId
            })),

            setIsRecording: (value) => set({ isRecording: value }),
            setIsTranscribing: (value) => set({ isTranscribing: value }),
            setIsPlaying: (value) => set({ isPlaying: value }),
            setCurrentTime: (time) => set({ currentTime: time }),
            setActiveSegmentId: (id) => set({ activeSegmentId: id }),
            setEditingSegmentId: (id) => set({ editingSegmentId: id }),

            // Segment actions
            updateSegmentText: (projectId, segmentId, text) => set((state) => ({
                projects: state.projects.map(p => {
                    if (p.id !== projectId) return p
                    return {
                        ...p,
                        transcript: p.transcript.map(seg =>
                            seg.id === segmentId ? { ...seg, text } : seg
                        ),
                        updatedAt: new Date().toISOString()
                    }
                })
            })),

            removeSegment: (projectId, segmentId) => set((state) => ({
                projects: state.projects.map(p => {
                    if (p.id !== projectId) return p
                    const segment = p.transcript.find(s => s.id === segmentId)
                    if (!segment) return p

                    return {
                        ...p,
                        transcript: p.transcript.filter(seg => seg.id !== segmentId),
                        removedSegments: [
                            ...p.removedSegments,
                            { start: segment.start, end: segment.end }
                        ],
                        updatedAt: new Date().toISOString()
                    }
                })
            })),

            updateSpeakerName: (projectId, oldName, newName) => set((state) => ({
                projects: state.projects.map(p => {
                    if (p.id !== projectId) return p
                    return {
                        ...p,
                        transcript: p.transcript.map(seg =>
                            seg.speaker === oldName ? { ...seg, speaker: newName } : seg
                        ),
                        updatedAt: new Date().toISOString()
                    }
                })
            })),
        }),
        {
            name: 'scribe-desk-storage',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                projects: state.projects,
                currentProjectId: state.currentProjectId
            })
        }
    )
)
