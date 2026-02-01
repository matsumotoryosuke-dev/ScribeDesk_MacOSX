/**
 * Project sidebar for navigation
 */
import React from 'react'
import { FolderOpen, Plus, FileAudio, Trash2 } from 'lucide-react'
import { cn, formatDate } from '../lib/utils'
import { useProjectStore } from '../stores/project-store'

interface ProjectSidebarProps {
    onNewProject: () => void
}

export default function ProjectSidebar({ onNewProject }: ProjectSidebarProps) {
    const { projects, currentProjectId, setCurrentProject, deleteProject } = useProjectStore()

    const handleDelete = (e: React.MouseEvent, projectId: string) => {
        e.stopPropagation()
        if (confirm('このプロジェクトを削除しますか？')) {
            deleteProject(projectId)
        }
    }

    return (
        <div className="sidebar w-64 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-paper-300 dark:border-dark-border">
                <div className="flex items-center gap-2 text-ink-primary dark:text-dark-text">
                    <FolderOpen size={20} className="text-accent-gold" />
                    <h2 className="font-heading text-lg">プロジェクト</h2>
                </div>
            </div>

            {/* Project list */}
            <div className="flex-1 overflow-y-auto">
                {projects.length === 0 ? (
                    <div className="p-4 text-center text-ink-muted dark:text-dark-muted text-sm">
                        <p>プロジェクトがありません</p>
                        <p className="mt-1">新規録音を開始してください</p>
                    </div>
                ) : (
                    projects.map((project) => (
                        <div
                            key={project.id}
                            onClick={() => setCurrentProject(project.id)}
                            className={cn(
                                "project-item group",
                                currentProjectId === project.id && "active"
                            )}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-2 min-w-0 flex-1">
                                    <FileAudio size={16} className="text-ink-muted dark:text-dark-muted mt-0.5 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-ink-primary dark:text-dark-text truncate">
                                            {project.title}
                                        </p>
                                        <p className="text-xs text-ink-muted dark:text-dark-muted mt-1">
                                            {formatDate(project.createdAt)}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={(e) => handleDelete(e, project.id)}
                                    className={cn(
                                        "p-1 rounded opacity-0 group-hover:opacity-100",
                                        "text-ink-muted hover:text-red-500",
                                        "transition-opacity"
                                    )}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* New project button */}
            <div className="p-4 border-t border-paper-300">
                <button
                    onClick={onNewProject}
                    className="w-full btn-primary flex items-center justify-center gap-2"
                >
                    <Plus size={18} />
                    <span>新規録音</span>
                </button>
            </div>
        </div>
    )
}
