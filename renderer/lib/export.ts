/**
 * PDF and SRT export utilities
 */
import { jsPDF } from 'jspdf'
import { TranscriptSegment, Project } from '../stores/project-store'
import { formatTime } from './utils'

/**
 * Generate SRT subtitle format
 */
export function generateSRT(segments: TranscriptSegment[]): string {
    return segments.map((segment, index) => {
        const startTime = formatSRTTime(segment.start)
        const endTime = formatSRTTime(segment.end)
        const speaker = segment.speaker ? `[${segment.speaker}] ` : ''

        return `${index + 1}
${startTime} --> ${endTime}
${speaker}${segment.text}
`
    }).join('\n')
}

/**
 * Format time for SRT (HH:MM:SS,mmm)
 */
function formatSRTTime(seconds: number): string {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 1000)

    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`
}

/**
 * Generate PDF document
 */
export async function generatePDF(project: Project): Promise<Blob> {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    })

    // Page settings
    const pageWidth = 210
    const pageHeight = 297
    const marginLeft = 25
    const marginRight = 25
    const marginTop = 30
    const marginBottom = 25
    const contentWidth = pageWidth - marginLeft - marginRight

    let currentY = marginTop

    // Add custom font for Japanese support
    // Note: In production, you'd need to embed the font
    doc.setFont('helvetica')

    // Title
    doc.setFontSize(24)
    doc.setTextColor(26, 26, 26)
    const title = project.title || '無題の文字起こし'
    doc.text(title, pageWidth / 2, currentY, { align: 'center' })
    currentY += 15

    // Date and duration
    doc.setFontSize(10)
    doc.setTextColor(122, 122, 122)
    const dateStr = new Date(project.createdAt).toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })
    const durationStr = formatTime(project.duration)
    doc.text(`${dateStr} | ${durationStr}`, pageWidth / 2, currentY, { align: 'center' })
    currentY += 10

    // Divider line
    doc.setDrawColor(201, 162, 39) // Gold
    doc.setLineWidth(0.5)
    doc.line(marginLeft, currentY, pageWidth - marginRight, currentY)
    currentY += 10

    // Summary if available
    if (project.summary) {
        doc.setFontSize(11)
        doc.setTextColor(74, 74, 74)
        doc.setFont('helvetica', 'italic')
        const summaryLines = doc.splitTextToSize(project.summary, contentWidth)
        doc.text(summaryLines, marginLeft, currentY)
        currentY += summaryLines.length * 5 + 10
        doc.setFont('helvetica', 'normal')
    }

    // Transcript segments
    let currentHeadingIndex = 0
    const headings = project.headings || []

    for (const segment of project.transcript) {
        // Check if we need a new page
        if (currentY > pageHeight - marginBottom - 20) {
            doc.addPage()
            currentY = marginTop
        }

        // Check for section heading
        if (currentHeadingIndex < headings.length) {
            const heading = headings[currentHeadingIndex]
            if (heading.startSegmentId === segment.id) {
                // Add heading
                doc.setFontSize(14)
                doc.setTextColor(26, 26, 26)
                doc.setFont('helvetica', 'bold')
                doc.text(heading.heading, marginLeft, currentY)
                currentY += 8

                // Heading underline
                doc.setDrawColor(201, 162, 39)
                doc.setLineWidth(0.3)
                doc.line(marginLeft, currentY, marginLeft + 50, currentY)
                currentY += 8

                doc.setFont('helvetica', 'normal')
                currentHeadingIndex++
            }
        }

        // Speaker label and timestamp
        const speaker = segment.speaker || 'Unknown'
        const timestamp = formatTime(segment.start)

        doc.setFontSize(9)
        doc.setTextColor(122, 122, 122)
        doc.text(`${speaker}  (${timestamp})`, marginLeft, currentY)
        currentY += 5

        // Segment text
        doc.setFontSize(11)
        doc.setTextColor(26, 26, 26)
        const textLines = doc.splitTextToSize(`「${segment.text}」`, contentWidth - 10)

        // Check if text fits on current page
        const textHeight = textLines.length * 5
        if (currentY + textHeight > pageHeight - marginBottom) {
            doc.addPage()
            currentY = marginTop
        }

        doc.text(textLines, marginLeft + 5, currentY)
        currentY += textHeight + 8
    }

    // Footer on all pages
    const pageCount = doc.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setFontSize(8)
        doc.setTextColor(122, 122, 122)
        doc.text(
            `Page ${i} of ${pageCount}`,
            pageWidth / 2,
            pageHeight - 10,
            { align: 'center' }
        )
    }

    return doc.output('blob')
}

/**
 * Download file helper
 */
export function downloadFile(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

/**
 * Export project as SRT
 */
export function exportSRT(project: Project): void {
    const srt = generateSRT(project.transcript)
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' })
    const filename = `${project.title || 'transcript'}.srt`
    downloadFile(blob, filename)
}

/**
 * Export project as PDF
 */
export async function exportPDF(project: Project): Promise<void> {
    const blob = await generatePDF(project)
    const filename = `${project.title || 'transcript'}.pdf`
    downloadFile(blob, filename)
}
