import type { MediaStorageType } from '@/types/storage'

export type UploadRecordStatus = 'uploading' | 'processing' | 'ready' | 'error'

export interface UploadRecord {
  id: string
  fileName: string
  fileSize: number
  mimeType: string
  opfsPath: string
  contentHash?: string
  thumbnailId?: string
  uploadedAt: number
  status: UploadRecordStatus
  errorMessage?: string
  metadata?: {
    duration?: number
    width?: number
    height?: number
    fps?: number
    codec?: string
    bitrate?: number
  }
}

export interface UploadRecordWithPreview extends UploadRecord {
  previewUrl?: string
}

export interface UploadProgressInfo {
  mediaId: string
  fileName: string
  bytesWritten: number
  percent: number
  totalBytes: number
}

export interface UploadErrorInfo {
  mediaId: string
  fileName: string
  message: string
}
