import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { createLogger } from '@/shared/logging/logger'
import { ProjectForm } from '@/features/projects/components/project-form'
import { useCreateProject } from '@/features/projects/hooks/use-project-actions'
import { useProjectStore } from '@/features/projects/stores/project-store'
import { FreeCutLogo } from '@/components/brand/freecut-logo'
import { Button } from '@/components/ui/button'
import { Github, Info } from 'lucide-react'
import type { ProjectFormData } from '@/features/projects/utils/validation'

const UPLOAD_MEDIA_STORAGE_KEY = 'freecut_uploaded_media_for_project'

interface PendingUploadMedia {
  recordId: string
  fileName: string
  fileSize: number
  mimeType: string
  opfsPath: string
  width?: number
  height?: number
  fps?: number
  duration?: number
}

const logger = createLogger('NewProject')

function getPendingMediaFromStorage(): PendingUploadMedia | null {
  try {
    const stored = sessionStorage.getItem(UPLOAD_MEDIA_STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored) as PendingUploadMedia
    }
  } catch (error) {
    logger.error('Failed to read pending media from storage:', error)
  }
  return null
}

function clearPendingMediaFromStorage(): void {
  try {
    sessionStorage.removeItem(UPLOAD_MEDIA_STORAGE_KEY)
  } catch (error) {
    logger.error('Failed to clear pending media from storage:', error)
  }
}

function buildDefaultValuesFromMedia(media: PendingUploadMedia): Partial<ProjectFormData> {
  const fileNameWithoutExt = media.fileName.replace(/\.[^.]+$/, '')
  const projectName = fileNameWithoutExt || 'New Project'

  return {
    name: projectName,
    description: `Project created from uploaded file: ${media.fileName}`,
    width: media.width ?? 1920,
    height: media.height ?? 1080,
    fps: media.fps ?? 30,
  }
}

export const Route = createFileRoute('/projects/new')({
  component: NewProject,
  beforeLoad: async () => {
    try {
      const { loadProjects } = useProjectStore.getState()
      await loadProjects()
    } catch (err) {
      logger.warn('Failed to pre-load projects in beforeLoad:', err)
    }
  },
})

function NewProject() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pendingMedia, setPendingMedia] = useState<PendingUploadMedia | null>(null)
  const createProject = useCreateProject()

  useEffect(() => {
    const media = getPendingMediaFromStorage()
    if (media) {
      setPendingMedia(media)
      logger.info(`Found pending media for project: ${media.fileName}`)
    }
  }, [])

  const handleSubmit = useCallback(
    async (data: ProjectFormData) => {
      setIsSubmitting(true)

      try {
        const result = await createProject(data)

        if (result.success && result.project) {
          if (pendingMedia) {
            clearPendingMediaFromStorage()
            logger.info(`Created project from uploaded media: ${pendingMedia.fileName}`)
          }

          navigate({
            to: '/editor/$projectId',
            params: { projectId: result.project.id },
          })
        } else {
          toast.error('Failed to create project', { description: result.error })
          setIsSubmitting(false)
        }
      } catch (error) {
        logger.error('Failed to create project:', error)
        toast.error('Failed to create project', { description: 'Please try again' })
        setIsSubmitting(false)
      }
    },
    [createProject, navigate, pendingMedia],
  )

  const defaultValues = pendingMedia ? buildDefaultValuesFromMedia(pendingMedia) : undefined

  const handleCancelPendingMedia = useCallback(() => {
    clearPendingMediaFromStorage()
    setPendingMedia(null)
    toast.info('Cleared pending media', {
      description: 'Project settings reset to defaults',
    })
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <div className="panel-header border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link to="/">
            <FreeCutLogo variant="full" size="md" className="hover:opacity-80 transition-opacity" />
          </Link>
          <Button variant="outline" size="icon" className="h-10 w-10" asChild>
            <a
              href="https://github.com/walterlow/freecut"
              target="_blank"
              rel="noopener noreferrer"
              data-tooltip="View on GitHub"
              data-tooltip-side="left"
            >
              <Github className="w-5 h-5" />
            </a>
          </Button>
        </div>
      </div>

      {pendingMedia && (
        <div className="bg-primary/5 border-b border-primary/20 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Info className="w-4 h-4 text-primary" />
              <span className="text-foreground">
                Creating project from uploaded file:{' '}
                <span className="font-medium">{pendingMedia.fileName}</span>
              </span>
              {pendingMedia.width && pendingMedia.height && (
                <span className="text-muted-foreground">
                  ({pendingMedia.width}×{pendingMedia.height}
                  {pendingMedia.fps && ` @ ${pendingMedia.fps}fps`})
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground hover:text-foreground"
              onClick={handleCancelPendingMedia}
            >
              Reset to Defaults
            </Button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-8">
        <ProjectForm
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          hideHeader={true}
          defaultValues={defaultValues}
        />
      </div>
    </div>
  )
}
