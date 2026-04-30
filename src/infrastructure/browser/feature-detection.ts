export interface BrowserFeatureSupport {
  fileSystemAccess: boolean
  directoryPicker: boolean
  filePicker: boolean
  webgpu: boolean
  webcodecs: boolean
  opfs: boolean
  indexedDB: boolean
  serviceWorker: boolean
  webAssembly: boolean
  clipboard: boolean
}

export interface BrowserInfo {
  name: string
  version: string
  isChromium: boolean
  isChrome: boolean
  isEdge: boolean
  isFirefox: boolean
  isSafari: boolean
  isBrave: boolean
  isMobile: boolean
}

export interface FeatureCheckResult {
  supported: boolean
  canEdit: boolean
  message: string
  missingFeatures: string[]
  suggestions?: string[]
}

let cachedFeatures: BrowserFeatureSupport | null = null
let cachedBrowserInfo: BrowserInfo | null = null

export function getBrowserInfo(): BrowserInfo {
  if (cachedBrowserInfo) {
    return cachedBrowserInfo
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  const uaLower = ua.toLowerCase()

  const isChrome = /chrome|crios/.test(uaLower) && !/edg|opr/.test(uaLower)
  const isEdge = /edg/.test(uaLower)
  const isFirefox = /firefox|fxios/.test(uaLower)
  const isSafari = /safari/.test(uaLower) && !/chrome|crios|edg|opr/.test(uaLower)
  const isBrave = 'brave' in navigator
  const isChromium = isChrome || isEdge || isBrave || /chromium/.test(uaLower)
  const isMobile = /android|iphone|ipad|ipod|mobile/.test(uaLower)

  let name = 'Unknown'
  let version = '0'

  if (isChrome) {
    name = 'Chrome'
    const match = ua.match(/Chrome\/(\d+)/)
    version = match ? (match[1] ?? '0') : '0'
  } else if (isEdge) {
    name = 'Edge'
    const match = ua.match(/Edg\/(\d+)/)
    version = match ? (match[1] ?? '0') : '0'
  } else if (isFirefox) {
    name = 'Firefox'
    const match = ua.match(/Firefox\/(\d+)/)
    version = match ? (match[1] ?? '0') : '0'
  } else if (isSafari) {
    name = 'Safari'
    const match = ua.match(/Version\/(\d+)/)
    version = match ? (match[1] ?? '0') : '0'
  } else if (isBrave) {
    name = 'Brave'
  }

  cachedBrowserInfo = {
    name,
    version,
    isChromium,
    isChrome,
    isEdge,
    isFirefox,
    isSafari,
    isBrave,
    isMobile,
  }

  return cachedBrowserInfo
}

export function getFeatureSupport(): BrowserFeatureSupport {
  if (cachedFeatures) {
    return cachedFeatures
  }

  cachedFeatures = {
    fileSystemAccess: isFileSystemAccessSupported(),
    directoryPicker: isDirectoryPickerSupported(),
    filePicker: isFilePickerSupported(),
    webgpu: isWebGPUSupported(),
    webcodecs: isWebCodecsSupported(),
    opfs: isOPFSSupported(),
    indexedDB: isIndexedDBSupported(),
    serviceWorker: isServiceWorkerSupported(),
    webAssembly: isWebAssemblySupported(),
    clipboard: isClipboardSupported(),
  }

  return cachedFeatures
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
}

export function isDirectoryPickerSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
}

export function isFilePickerSupported(): boolean {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window
}

export function isWebGPUSupported(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator
}

export function isWebCodecsSupported(): boolean {
  return typeof window !== 'undefined' && 'VideoDecoder' in window && 'VideoEncoder' in window
}

export function isOPFSSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'storage' in navigator &&
    typeof navigator.storage.getDirectory === 'function'
  )
}

export function isIndexedDBSupported(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window
}

export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator
}

export function isWebAssemblySupported(): boolean {
  return typeof WebAssembly !== 'undefined' && 'instantiate' in WebAssembly
}

export function isClipboardSupported(): boolean {
  return typeof navigator !== 'undefined' && 'clipboard' in navigator
}

export function getEssentialFeaturesForEditing(): (keyof BrowserFeatureSupport)[] {
  return ['webcodecs', 'opfs', 'indexedDB', 'webAssembly']
}

export function getWorkspaceRequiredFeatures(): (keyof BrowserFeatureSupport)[] {
  return ['directoryPicker', 'filePicker']
}

export function checkEssentialFeatures(): FeatureCheckResult {
  const features = getFeatureSupport()
  const essential = getEssentialFeaturesForEditing()
  const missing: string[] = []

  for (const feature of essential) {
    if (!features[feature]) {
      missing.push(feature)
    }
  }

  if (missing.length === 0) {
    return {
      supported: true,
      canEdit: true,
      message: 'All essential features are supported.',
      missingFeatures: [],
    }
  }

  const browser = getBrowserInfo()
  const suggestions: string[] = []

  if (missing.includes('webcodecs')) {
    suggestions.push('WebCodecs is required for video encoding/decoding.')
  }
  if (missing.includes('opfs')) {
    suggestions.push('OPFS (Origin Private File System) is required for media storage.')
  }
  if (missing.includes('indexedDB')) {
    suggestions.push('IndexedDB is required for storing project metadata.')
  }
  if (missing.includes('webAssembly')) {
    suggestions.push('WebAssembly is required for some processing tasks.')
  }

  if (!browser.isChromium) {
    suggestions.unshift(
      'FreeCut works best with Chromium-based browsers (Chrome, Edge, Brave, Arc).',
    )
  }

  return {
    supported: false,
    canEdit: false,
    message: `Missing essential features: ${missing.join(', ')}`,
    missingFeatures: missing,
    suggestions,
  }
}

export function checkWorkspaceFeatures(): FeatureCheckResult {
  const features = getFeatureSupport()
  const required = getWorkspaceRequiredFeatures()
  const missing: string[] = []

  for (const feature of required) {
    if (!features[feature]) {
      missing.push(feature)
    }
  }

  if (missing.length === 0) {
    return {
      supported: true,
      canEdit: true,
      message: 'All workspace features are supported.',
      missingFeatures: [],
    }
  }

  const browser = getBrowserInfo()
  const suggestions: string[] = []

  if (browser.isBrave) {
    suggestions.push(
      'File System Access API may be disabled in Brave. Enable it at brave://flags/#file-system-access-api',
    )
  }

  if (!browser.isChromium) {
    suggestions.unshift(
      'Workspace folder selection requires a Chromium-based browser (Chrome, Edge, Brave, Arc).',
    )
  }

  return {
    supported: false,
    canEdit: missing.length === 0,
    message: `File System Access API is not available.`,
    missingFeatures: missing,
    suggestions,
  }
}

export function getRecommendedBrowser(): { name: string; url: string; reason: string }[] {
  return [
    {
      name: 'Google Chrome',
      url: 'https://www.google.com/chrome/',
      reason: 'Best overall compatibility with all FreeCut features.',
    },
    {
      name: 'Microsoft Edge',
      url: 'https://www.microsoft.com/edge',
      reason: 'Full Chromium compatibility with additional privacy features.',
    },
    {
      name: 'Brave',
      url: 'https://brave.com/',
      reason: 'Enable File System Access API at brave://flags/#file-system-access-api',
    },
  ]
}

export function getMinimumVersions(): Record<string, string> {
  return {
    Chrome: '113',
    Edge: '113',
    Brave: '1.52',
    Firefox: 'Not yet supported (lacks File System Access API)',
    Safari: 'Not yet supported (lacks File System Access API)',
  }
}

export function clearFeatureCache(): void {
  cachedFeatures = null
  cachedBrowserInfo = null
}
