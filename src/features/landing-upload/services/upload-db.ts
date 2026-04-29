import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { createLogger } from '@/shared/logging/logger'
import type { UploadRecord } from '../types/upload'

const logger = createLogger('UploadDB')

export const UPLOAD_DB_NAME = 'freecut-upload-db'
export const UPLOAD_DB_VERSION = 1
export const UPLOAD_STORE = 'uploads'

interface UploadDBSchema extends DBSchema {
  uploads: {
    key: string
    value: UploadRecord
    indexes: {
      uploadedAt: number
      fileName: string
      status: string
    }
  }
}

type UploadDBInstance = IDBPDatabase<UploadDBSchema>

let dbPromise: Promise<UploadDBInstance> | null = null

function getUploadDB(): Promise<UploadDBInstance> {
  if (!dbPromise) {
    dbPromise = openDB<UploadDBSchema>(UPLOAD_DB_NAME, UPLOAD_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(UPLOAD_STORE)) {
          const store = db.createObjectStore(UPLOAD_STORE, { keyPath: 'id' })
          store.createIndex('uploadedAt', 'uploadedAt', { unique: false })
          store.createIndex('fileName', 'fileName', { unique: false })
          store.createIndex('status', 'status', { unique: false })
        }
      },
      blocked() {
        logger.warn('Upload DB upgrade blocked — close other tabs.')
      },
      blocking() {
        logger.warn('This connection is blocking an upload DB upgrade.')
      },
    })
  }
  return dbPromise
}

export async function getUploadRecord(id: string): Promise<UploadRecord | null> {
  try {
    const db = await getUploadDB()
    const record = await db.get(UPLOAD_STORE, id)
    return record ?? null
  } catch (error) {
    logger.error(`getUploadRecord(${id}) failed`, error)
    return null
  }
}

export async function getAllUploadRecords(): Promise<UploadRecord[]> {
  try {
    const db = await getUploadDB()
    const records = await db.getAllFromIndex(UPLOAD_STORE, 'uploadedAt')
    return records.reverse()
  } catch (error) {
    logger.error('getAllUploadRecords failed', error)
    return []
  }
}

export async function saveUploadRecord(record: UploadRecord): Promise<void> {
  const db = await getUploadDB()
  await db.put(UPLOAD_STORE, record)
}

export async function deleteUploadRecord(id: string): Promise<void> {
  const db = await getUploadDB()
  await db.delete(UPLOAD_STORE, id)
}

export async function clearUploadRecords(): Promise<void> {
  const db = await getUploadDB()
  await db.clear(UPLOAD_STORE)
}

export async function updateUploadRecordStatus(
  id: string,
  status: UploadRecord['status'],
  errorMessage?: string,
): Promise<void> {
  const record = await getUploadRecord(id)
  if (!record) return

  const updatedRecord: UploadRecord = {
    ...record,
    status,
    ...(errorMessage !== undefined && { errorMessage }),
  }

  await saveUploadRecord(updatedRecord)
}

export async function updateUploadRecordMetadata(
  id: string,
  metadata: UploadRecord['metadata'],
): Promise<void> {
  const record = await getUploadRecord(id)
  if (!record) return

  const updatedRecord: UploadRecord = {
    ...record,
    metadata: {
      ...record.metadata,
      ...metadata,
    },
  }

  await saveUploadRecord(updatedRecord)
}

export async function countUploadRecords(): Promise<number> {
  try {
    const db = await getUploadDB()
    return await db.count(UPLOAD_STORE)
  } catch (error) {
    logger.error('countUploadRecords failed', error)
    return 0
  }
}
