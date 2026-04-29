import { FolderOpen, FolderX, Loader2, RefreshCw, AlertTriangle, Info, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FreeCutLogo } from '@/components/brand/freecut-logo'
import { getBrowserInfo, getFeatureSupport, checkEssentialFeatures } from '@/infrastructure/browser/feature-detection'
import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

type Status =
  | { kind: 'initializing' }
  | { kind: 'unavailable' }
  | { kind: 'pick' }
  | { kind: 'reconnect'; handleName: string }

interface Props {
  status: Status
  onPickFolder: () => void
  onReconnect: () => void
}

function FeatureStatus({ supported, label }: { supported: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-2 h-2 rounded-full ${
          supported ? 'bg-green-500' : 'bg-destructive'
        }`}
      />
      <span className={`text-xs ${supported ? 'text-foreground' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  )
}

function UnsupportedBrowserView() {
  const browserInfo = getBrowserInfo()
  const features = getFeatureSupport()
  const essential = checkEssentialFeatures()

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-2 text-destructive">
          <FolderX className="h-5 w-5" />
          <span className="font-medium">Limited Browser Support</span>
        </div>
        <p className="text-sm text-muted-foreground">
          You&apos;re using <span className="font-medium text-foreground">{browserInfo.name}</span>{' '}
          version {browserInfo.version}. Full project editing requires Chromium-based browsers (Chrome,
          Edge, Brave, Arc) for the File System Access API.
        </p>
      </div>

      <div className="bg-card/50 rounded-lg p-4 border border-border">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Browser Feature Support</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <FeatureStatus supported={features.webgpu} label="WebGPU" />
          <FeatureStatus supported={features.webcodecs} label="WebCodecs" />
          <FeatureStatus supported={features.opfs} label="OPFS Storage" />
          <FeatureStatus supported={features.indexedDB} label="IndexedDB" />
          <FeatureStatus supported={features.fileSystemAccess} label="File System Access" />
          <FeatureStatus supported={features.serviceWorker} label="Service Worker" />
        </div>
        <Separator className="my-3" />
        <div className="flex items-center gap-2">
          {essential.canEdit ? (
            <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
              Editing Supported
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-500/30">
              Limited Functionality
            </Badge>
          )}
        </div>
        {!essential.canEdit && essential.missingFeatures.length > 0 && (
          <p className="text-xs text-muted-foreground mt-2">
            Missing: {essential.missingFeatures.join(', ')}
          </p>
        )}
      </div>

      <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p className="text-sm text-amber-800 dark:text-amber-500 font-medium">
              What you can do:
            </p>
            <ul className="text-sm text-amber-700 dark:text-amber-400 space-y-1">
              <li>• Upload media files on the home page</li>
              <li>• View your upload history</li>
              <li>• Preview uploaded files</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link to="/">
          <Button variant="outline" size="lg" className="gap-2">
            <Info className="h-4 w-4" />
            Go to Home Page
          </Button>
        </Link>
        <Button
          variant="default"
          size="lg"
          className="gap-2"
          onClick={() =>
            window.open('https://www.google.com/chrome/', '_blank', 'noopener,noreferrer')
          }
        >
          <ExternalLink className="h-4 w-4" />
          Download Chrome
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        For full editing capabilities, please use{' '}
        <span className="text-foreground font-medium">Chrome 113+</span>,{' '}
        <span className="text-foreground font-medium">Edge 113+</span>, or{' '}
        <span className="text-foreground font-medium">Brave</span> (with File System Access API enabled).
      </p>

      {browserInfo.name === 'Brave' && (
        <div className="bg-muted/50 rounded-lg p-3 text-xs">
          <p className="text-muted-foreground mb-1">
            <strong>Brave users:</strong> The File System Access API is disabled by default. To enable
            it:
          </p>
          <code className="block bg-muted px-2 py-1 rounded text-foreground font-mono">
            brave://flags/#file-system-access-api
          </code>
          <p className="text-muted-foreground mt-1">
            Set the flag to <strong>Enabled</strong> and relaunch your browser.
          </p>
        </div>
      )}
    </div>
  )
}

export function WorkspaceGateSplash({ status, onPickFolder, onReconnect }: Props) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-lg w-full text-center">
        <Link to="/">
          <FreeCutLogo variant="full" size="lg" className="justify-center mb-8 hover:opacity-80 transition-opacity" />
        </Link>

        {status.kind === 'initializing' && (
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        )}

        {status.kind === 'unavailable' && <UnsupportedBrowserView />}

        {status.kind === 'pick' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold mb-2">Pick your workspace folder</h1>
              <p className="text-sm text-muted-foreground">
                FreeCut stores all your projects, media, and caches as plain files in a folder you
                control. Pick any folder on disk — your projects will live there.
              </p>
            </div>
            <Button size="lg" className="gap-2" onClick={onPickFolder}>
              <FolderOpen className="h-4 w-4" />
              Choose folder
            </Button>
            <p className="text-xs text-muted-foreground">
              Tip: pick a folder in Dropbox, iCloud, or Google Drive to sync projects across devices. You
              can move it later.
            </p>

            <div className="pt-4">
              <Separator className="mb-4" />
              <Link to="/">
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
                  Or go back to the home page
                </Button>
              </Link>
            </div>
          </div>
        )}

        {status.kind === 'reconnect' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold mb-2">Reconnect your workspace</h1>
              <p className="text-sm text-muted-foreground">
                We need permission to access{' '}
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded">{status.handleName}</span>{' '}
                again. This happens automatically between browser sessions.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="lg" className="gap-2" onClick={onPickFolder}>
                <FolderOpen className="h-4 w-4" />
                Choose a different folder
              </Button>
              <Button size="lg" className="gap-2" onClick={onReconnect}>
                <RefreshCw className="h-4 w-4" />
                Reconnect
              </Button>
            </div>

            <div className="pt-4">
              <Separator className="mb-4" />
              <Link to="/">
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
                  Or go back to the home page
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
