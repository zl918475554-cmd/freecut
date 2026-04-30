import { useRef, useState, useCallback, useEffect } from 'react'
import { Upload, X, Loader2, AlertCircle, Video, FileAudio, Image, Film, Trash2, Scissors, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/shared/ui/cn'
import { formatBytes } from '@/shared/utils/format-utils'
import { getMediaType, validateMediaFile } from '@/features/media-library/utils/validation'
import { useLandingUploadStore, type UploadProgress, type UploadError } from '../stores/upload-store'
import type { UploadRecord } from '../types/upload'

interface LandingUploadProps {
  onEditWithMedia?: (record: UploadRecord) => void
}

const SUPPORTED_VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.mkv', '.avi']
const SUPPORTED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.aac']
const SUPPORTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']

const ACCEPT_TYPES = {
  'video/*': SUPPORTED_VIDEO_EXTENSIONS,
  'audio/*': SUPPORTED_AUDIO_EXTENSIONS,
  'image/*': SUPPORTED_IMAGE_EXTENSIONS,
}

function getAcceptString(): string {
  const parts: string[] = []
  for (const [type, exts] of Object.entries(ACCEPT_TYPES)) {
    parts.push(type)
    parts.push(...exts)
  }
  return parts.join(',')
}

function getFileIcon(mimeType: string) {
  const type = getMediaType(mimeType)
  switch (type) {
    case 'video':
      return <Video className="w-5 h-5 text-primary" />
    case 'audio':
      return <FileAudio className="w-5 h-5 text-green-500" />
    case 'image':
      return <Image className="w-5 h-5 text-blue-500" />
    default:
      return <Film className="w-5 h-5 text-muted-foreground" />
  }
}

function formatUploadDate(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

function UploadProgressBar({ progress }: { progress: UploadProgress }) {
  const percent = Math.min(100, Math.max(0, progress.percent))
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground truncate">{progress.fileName}</span>
        <span className="text-muted-foreground ml-2">{Math.round(percent)}%</span>
      </div>
      <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-200 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="text-xs text-muted-foreground">
        {formatBytes(progress.bytesWritten)} / {formatBytes(progress.totalBytes)}
      </div>
    </div>
  )
}

function UploadErrorItem({ error, onDismiss }: { error: UploadError; onDismiss: () => void }) {
  return (
    <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
      <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-destructive truncate">{error.fileName}</p>
        <p className="text-xs text-destructive/70 mt-0.5">{error.message}</p>
      </div>
      <button
        onClick={onDismiss}
        className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

function UploadRecordItem({
  record,
  isSelected,
  onToggleSelect,
  onDelete,
  onEdit,
}: {
  record: UploadRecord
  isSelected: boolean
  onToggleSelect: () => void
  onDelete: () => void
  onEdit: () => void
}) {
  return (
    <div
      className={cn(
        'group flex items-center gap-3 p-3 rounded-lg border transition-all',
        isSelected
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-primary/50 hover:bg-card/50',
      )}
    >
      <input
        type="checkbox"
        checked={isSelected}
        onChange={(e) => {
          e.stopPropagation()
          onToggleSelect()
        }}
        className="w-4 h-4 rounded border-border accent-primary"
      />
      <div className="w-10 h-10 rounded bg-secondary flex items-center justify-center flex-shrink-0">
        {getFileIcon(record.mimeType)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{record.fileName}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground">{formatBytes(record.fileSize)}</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">{formatUploadDate(record.uploadedAt)}</span>
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-primary hover:text-primary hover:bg-primary/10"
          onClick={onEdit}
        >
          <Scissors className="w-4 h-4 mr-1" />
          <span className="text-xs">Edit</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

export function LandingUpload({ onEditWithMedia }: LandingUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)

  const {
    records,
    isLoading,
    uploadErrors,
    selectedIds,
    uploadProgress,
    loadRecords,
    uploadFiles,
    deleteRecord,
    deleteSelectedRecords,
    clearAllRecords,
    toggleSelection,
    clearSelection,
    selectAll,
    clearError,
  } = useLandingUploadStore()

  const inProgressCount = uploadProgress.size
  const hasRecords = records.length > 0
  const hasSelection = selectedIds.size > 0

  useEffect(() => {
    loadRecords()
  }, [loadRecords])

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileSelect = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files
      if (!files || files.length === 0) return

      event.target.value = ''
      await uploadFiles(files)
    },
    [uploadFiles],
  )

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy'
    }
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX
    const y = e.clientY
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDragging(false)
    }
  }, [])

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      const dataTransfer = e.dataTransfer
      if (!dataTransfer) return

      const files: File[] = []

      if (dataTransfer.items && dataTransfer.items.length > 0) {
        for (const item of Array.from(dataTransfer.items)) {
          if (item.kind === 'file') {
            const file = item.getAsFile()
            if (file) {
              files.push(file)
            }
          }
        }
      }

      if (files.length === 0 && dataTransfer.files && dataTransfer.files.length > 0) {
        files.push(...Array.from(dataTransfer.files))
      }

      if (files.length > 0) {
        const validFiles: File[] = []
        for (const file of files) {
          const validation = validateMediaFile(file)
          if (validation.valid) {
            validFiles.push(file)
          }
        }
        if (validFiles.length > 0) {
          await uploadFiles(validFiles)
        }
      }
    },
    [uploadFiles],
  )

  const handleDeleteRecord = useCallback(
    async (id: string) => {
      if (showDeleteConfirm === id) {
        await deleteRecord(id)
        setShowDeleteConfirm(null)
      } else {
        setShowDeleteConfirm(id)
        setTimeout(() => {
          setShowDeleteConfirm((current) => (current === id ? null : current))
        }, 3000)
      }
    },
    [showDeleteConfirm, deleteRecord],
  )

  const handleDismissError = useCallback(
    (_mediaId: string) => {
      clearError()
    },
    [clearError],
  )

  const handleToggleSelect = useCallback(
    (id: string) => {
      toggleSelection(id)
    },
    [toggleSelection],
  )

  const handleEdit = useCallback(
    (record: UploadRecord) => {
      onEditWithMedia?.(record)
    },
    [onEditWithMedia],
  )

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept={getAcceptString()}
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative border-2 border-dashed rounded-xl transition-all duration-200',
          isDragging
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-border hover:border-primary/50 hover:bg-card/30',
        )}
      >
        <div className="p-6 text-center">
          <div
            className={cn(
              'inline-flex items-center justify-center w-14 h-14 rounded-full mb-4 transition-colors',
              isDragging ? 'bg-primary/20' : 'bg-secondary',
            )}
          >
            <Upload className={cn('w-7 h-7', isDragging ? 'text-primary' : 'text-muted-foreground')} />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">
              {isDragging ? 'Drop your files here' : 'Upload media files'}
            </p>
            <p className="text-xs text-muted-foreground">
              Drag and drop files here, or click to browse
            </p>
            <p className="text-xs text-muted-foreground/60">
              Supports: MP4, WebM, MOV, MKV, AVI (video) • MP3, WAV, AAC, M4A (audio) • JPG, PNG,
              GIF, WebP (image)
            </p>
          </div>

          <Button
            variant="default"
            size="lg"
            className="mt-6 gap-2"
            onClick={handleUploadClick}
            disabled={isLoading}
          >
            <Upload className="w-4 h-4" />
            Select Files
          </Button>
        </div>

        {isDragging && (
          <div className="absolute inset-0 bg-primary/5 pointer-events-none rounded-xl" />
        )}
      </div>

      {inProgressCount > 0 && (
        <div className="mt-4 space-y-3">
          <h4 className="text-sm font-medium text-foreground">Uploading...</h4>
          <div className="space-y-2">
            {Array.from(uploadProgress.values()).map((progress) => (
              <div key={progress.mediaId} className="p-3 bg-card border border-border rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  <span className="text-sm text-foreground truncate">{progress.fileName}</span>
                </div>
                <UploadProgressBar progress={progress} />
              </div>
            ))}
          </div>
        </div>
      )}

      {uploadErrors.length > 0 && (
        <div className="mt-4 space-y-2">
          <h4 className="text-sm font-medium text-destructive">Upload Errors</h4>
          {uploadErrors.map((error) => (
            <UploadErrorItem
              key={error.mediaId}
              error={error}
              onDismiss={() => handleDismissError(error.mediaId)}
            />
          ))}
        </div>
      )}

      {hasRecords && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-sm"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                <ChevronDown
                  className={cn(
                    'w-4 h-4 mr-1 transition-transform',
                    isExpanded ? 'rotate-0' : '-rotate-90',
                  )}
                />
                Uploaded Files ({records.length})
              </Button>
            </div>

            <div className="flex items-center gap-1">
              {hasSelection && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={deleteSelectedRecords}
                  >
                    Delete ({selectedIds.size})
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={clearSelection}
                  >
                    Clear
                  </Button>
                </>
              )}
              {records.length > 0 && !hasSelection && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={selectAll}
                >
                  Select All
                </Button>
              )}
              {records.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={clearAllRecords}
                >
                  Clear All
                </Button>
              )}
            </div>
          </div>

          {isExpanded && (
            <div className="space-y-2">
              {records.map((record) => (
                <UploadRecordItem
                  key={record.id}
                  record={record}
                  isSelected={selectedIds.has(record.id)}
                  onToggleSelect={() => handleToggleSelect(record.id)}
                  onDelete={() => handleDeleteRecord(record.id)}
                  onEdit={() => handleEdit(record)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
