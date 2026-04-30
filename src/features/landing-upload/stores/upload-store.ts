import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { devtools } from 'zustand/middleware'
import {
  getAllUploadRecords,
  saveUploadRecord,
  deleteUploadRecord,
  clearUploadRecords,
} from '../services/upload-db'
import type { UploadRecord } from '../types/upload'
import { getMimeType, validateMediaFile } from '@/features/media-library/utils/validation'
import { opfsService } from '@/features/media-library/services/opfs-service'
import { createLogger } from '@/shared/logging/logger'

const logger = createLogger('LandingUploadStore')

export interface UploadProgress {
  mediaId: string
  fileName: string
  bytesWritten: number
  percent: number
  totalBytes: number
}

export interface UploadError {
  mediaId: string
  fileName: string
  message: string
}

interface LandingUploadState {
  records: UploadRecord[]
  isLoading: boolean
  error: string | null
  uploadingIds: Set<string>
  uploadProgress: Map<string, UploadProgress>
  uploadErrors: UploadError[]
  selectedIds: Set<string>
}

interface LandingUploadActions {
  loadRecords: () => Promise<void>
  uploadFiles: (files: FileList | File[]) => Promise<UploadRecord[]>
  deleteRecord: (id: string) => Promise<void>
  deleteSelectedRecords: () => Promise<void>
  clearAllRecords: () => Promise<void>
  toggleSelection: (id: string) => void
  clearSelection: () => void
  selectAll: () => void
  clearError: () => void
  clearUploadProgress: (mediaId: string) => void
}

type LandingUploadStoreApi = UseBoundStore<StoreApi<LandingUploadState & LandingUploadActions>>

declare global {
  var __FREECUT_LANDING_UPLOAD_STORE__: LandingUploadStoreApi | undefined
}

const hotStore = import.meta.env.DEV ? globalThis.__FREECUT_LANDING_UPLOAD_STORE__ : undefined

const newStore: LandingUploadStoreApi =
  hotStore ??
  create<LandingUploadState & LandingUploadActions>()(
    devtools(
      (set, get) => ({
        records: [],
        isLoading: false,
        error: null,
        uploadingIds: new Set(),
        uploadProgress: new Map(),
        uploadErrors: [],
        selectedIds: new Set(),

        loadRecords: async () => {
          set({ isLoading: true, error: null })
          try {
            const records = await getAllUploadRecords()
            set({ records, isLoading: false })
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to load upload records'
            set({ error: message, isLoading: false })
            logger.error('Failed to load upload records:', error)
          }
        },

        uploadFiles: async (files: FileList | File[]) => {
          const fileArray = Array.from(files)
          const results: UploadRecord[] = []
          const errors: UploadError[] = []

          for (const file of fileArray) {
            const mediaId = crypto.randomUUID()

            const validation = validateMediaFile(file)
            if (!validation.valid) {
              errors.push({
                mediaId,
                fileName: file.name,
                message: validation.error || 'Unsupported file type',
              })
              continue
            }

            const uploadingIds = new Set(get().uploadingIds)
            uploadingIds.add(mediaId)
            set({ uploadingIds })

            try {
              const quotaCheck = await opfsService.checkQuota(file.size)
              if (!quotaCheck.canUpload) {
                errors.push({
                  mediaId,
                  fileName: file.name,
                  message: quotaCheck.message || 'Insufficient storage space',
                })
                continue
              }

              const uploadResult = await opfsService.processUpload(file, (progress) => {
                const uploadProgress = new Map(get().uploadProgress)
                uploadProgress.set(mediaId, {
                  mediaId,
                  fileName: file.name,
                  bytesWritten: progress.bytesWritten,
                  percent: progress.percent,
                  totalBytes: file.size,
                })
                set({ uploadProgress })
              })

              const record: UploadRecord = {
                id: mediaId,
                fileName: file.name,
                fileSize: file.size,
                mimeType: getMimeType(file) || 'application/octet-stream',
                opfsPath: uploadResult.opfsPath,
                contentHash: uploadResult.hash,
                uploadedAt: Date.now(),
                status: 'ready',
              }

              await saveUploadRecord(record)
              results.push(record)

              const currentUploadingIds = new Set(get().uploadingIds)
              currentUploadingIds.delete(mediaId)
              const currentUploadProgress = new Map(get().uploadProgress)
              currentUploadProgress.delete(mediaId)
              set({
                uploadingIds: currentUploadingIds,
                uploadProgress: currentUploadProgress,
                records: [...get().records, record],
              })
            } catch (error) {
              const message = error instanceof Error ? error.message : 'Upload failed'
              errors.push({ mediaId, fileName: file.name, message })
              logger.error(`Upload failed for ${file.name}:`, error)

              const currentUploadingIds = new Set(get().uploadingIds)
              currentUploadingIds.delete(mediaId)
              const currentUploadProgress = new Map(get().uploadProgress)
              currentUploadProgress.delete(mediaId)
              set({ uploadingIds: currentUploadingIds, uploadProgress: currentUploadProgress })
            }
          }

          if (errors.length > 0) {
            set((state) => ({ uploadErrors: [...state.uploadErrors, ...errors] }))
          }

          return results
        },

        deleteRecord: async (id: string) => {
          const { records } = get()
          const record = records.find((r) => r.id === id)

          if (!record) return

          if (record.opfsPath) {
            try {
              await opfsService.deleteFile(record.opfsPath)
            } catch (error) {
              logger.warn(`Failed to delete OPFS file for record ${id}:`, error)
            }
          }

          await deleteUploadRecord(id)

          const selectedIds = new Set(get().selectedIds)
          selectedIds.delete(id)

          set({
            records: records.filter((r) => r.id !== id),
            selectedIds,
          })
        },

        deleteSelectedRecords: async () => {
          const { selectedIds } = get()
          for (const id of selectedIds) {
            await get().deleteRecord(id)
          }
        },

        clearAllRecords: async () => {
          const { records } = get()
          for (const record of records) {
            if (record.opfsPath) {
              try {
                await opfsService.deleteFile(record.opfsPath)
              } catch (error) {
                logger.warn(`Failed to delete OPFS file for record ${record.id}:`, error)
              }
            }
          }
          await clearUploadRecords()
          set({ records: [], selectedIds: new Set() })
        },

        toggleSelection: (id: string) => {
          const selectedIds = new Set(get().selectedIds)
          if (selectedIds.has(id)) {
            selectedIds.delete(id)
          } else {
            selectedIds.add(id)
          }
          set({ selectedIds })
        },

        clearSelection: () => {
          set({ selectedIds: new Set() })
        },

        selectAll: () => {
          const { records } = get()
          const selectedIds = new Set(records.map((r) => r.id))
          set({ selectedIds })
        },

        clearError: () => {
          set({ error: null, uploadErrors: [] })
        },

        clearUploadProgress: (mediaId: string) => {
          const uploadProgress = new Map(get().uploadProgress)
          uploadProgress.delete(mediaId)
          set({ uploadProgress })
        },
      }),
      {
        name: 'LandingUploadStore',
        enabled: import.meta.env.DEV,
      },
    ),
  )

if (import.meta.env.DEV) {
  globalThis.__FREECUT_LANDING_UPLOAD_STORE__ = newStore
}

export const useLandingUploadStore = newStore
