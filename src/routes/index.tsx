import { createFileRoute, Link } from '@tanstack/react-router'
import { Layers, ArrowRight, Play, FolderOpen, Download, Star, ExternalLink, GripVertical, Settings, X } from 'lucide-react'
import { FreeCutLogo } from '@/components/brand/freecut-logo'
import { Button } from '@/components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState, useCallback } from 'react'
import { cn } from '@/shared/ui/cn'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

const faqItems = [
  {
    question: 'Is FreeCut really free?',
    answer:
      'Yes, FreeCut is completely free and open source under the MIT license. There are no hidden fees, subscriptions, or watermarks.',
  },
  {
    question: 'Do I need to install anything?',
    answer:
      'No installation required. FreeCut runs entirely in your browser. Just open the website and start editing.',
  },
  {
    question: 'Where are my videos stored?',
    answer:
      'Your videos and projects are stored locally in your browser or referenced to your local files using modern storage APIs.',
  },
  {
    id: 'browser-support',
    question: 'What browsers are supported?',
    answer: (
      <>
        <p className="mb-3">
          FreeCut currently works best in Chrome or Edge 113+. It relies on modern browser APIs like
          WebGPU, WebCodecs, OPFS, and File System Access, so the full workflow is currently
          Chromium-first.
        </p>
        <p>
          <strong>Brave users:</strong> The File System Access API is disabled by default. To enable
          it, navigate to{' '}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            brave://flags/#file-system-access-api
          </code>
          , set it to <strong>Enabled</strong>, and relaunch the browser.
        </p>
      </>
    ),
  },
  {
    question: 'What export formats are supported?',
    answer:
      'Video: MP4, MOV, WebM, MKV. Audio: MP3, AAC, WAV (PCM). The current export UI exposes H.264, H.265, VP8, VP9, and AV1 with low, medium, high, and ultra quality presets.',
  },
  {
    question: 'Future Improvements',
    answer:
      'The current focus is beta hardening: align product docs with shipped behavior, tighten accessibility and test coverage, and make defaults like FPS, snap, preview quality, and export settings flow through the real editor.',
  },
  {
    question: 'Special shoutout',
    answer: (
      <>
        <p className="mb-3">
          A huge thank you to{' '}
          <a
            href="https://mediabunny.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline hover:text-primary/80"
          >
            Mediabunny
          </a>{' '}
          for making browser-based video encoding easy. This project wouldn't exist without their
          amazing work!
        </p>
        <p className="mb-2 font-medium text-foreground">Built with:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>React</li>
          <li>TypeScript</li>
          <li>Vite</li>
          <li>Shadcn</li>
        </ul>
      </>
    ),
  },
]

const showcaseItems = [
  {
    id: 'timeline',
    title: 'Timeline Editing',
    description: 'Multi-track editing with video, audio, text, and shapes',
    icon: Layers,
    media: '/assets/landing/timeline.png',
    className: 'md:col-span-2 md:row-span-1',
    aspectClass: 'aspect-[2/1]',
  },
  {
    id: 'keyframe',
    title: 'Simple KeyFrame Editor',
    description: 'Intuitive keyframe animation for smooth transitions',
    icon: Play,
    media: '/assets/landing/keyframe.png',
    className: 'md:row-span-2',
    aspectClass: 'aspect-[3/4] md:aspect-auto md:h-full',
  },
  {
    id: 'projects',
    title: 'Project Management',
    description: 'Create, organize, and manage your projects',
    icon: FolderOpen,
    media: '/assets/landing/projects.png',
    className: '',
    aspectClass: 'aspect-video',
  },
  {
    id: 'export',
    title: 'Export on the Web',
    description: 'Render your videos locally with your browser.',
    icon: Download,
    media: '/assets/landing/export.png',
    className: '',
    aspectClass: 'aspect-video',
  },
]

enum SectionId {
  Hero = 'hero',
  Showcase = 'showcase',
  Demo = 'demo',
  FAQ = 'faq',
  CTA = 'cta',
  Footer = 'footer',
}

const sectionNames: Record<SectionId, string> = {
  [SectionId.Hero]: 'Hero 区域',
  [SectionId.Showcase]: '功能展示',
  [SectionId.Demo]: '演示视频',
  [SectionId.FAQ]: '常见问题',
  [SectionId.CTA]: '行动号召',
  [SectionId.Footer]: '页脚',
}

const defaultSectionOrder: SectionId[] = [
  SectionId.Hero,
  SectionId.Showcase,
  SectionId.Demo,
  SectionId.FAQ,
  SectionId.CTA,
  SectionId.Footer,
]

interface SortableSectionProps {
  id: string
  children: React.ReactNode
  isFirst: boolean
  isDragging?: boolean
}

function SortableSection({ id, children, isFirst, isDragging }: SortableSectionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSorting,
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSorting ? 0.5 : 1,
    position: 'relative' as const,
    zIndex: isSorting ? 999 : 'auto',
  }

  const sectionClass = isFirst
    ? ''
    : 'border-t border-border'

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'relative group',
        sectionClass,
        isDragging && 'opacity-50'
      )}
    >
      <div
        {...attributes}
        {...listeners}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-50 cursor-grab active:cursor-grabbing p-2 rounded-md bg-card/80 border border-border opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
      >
        <GripVertical className="h-5 w-5 text-muted-foreground" />
      </div>
      <div className="pl-0 md:pl-0 lg:pl-0">
        {children}
      </div>
    </div>
  )
}

function HeroSection() {
  return (
    <section className="relative flex min-h-[60vh] flex-col items-center justify-center px-6 py-12">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center animate-fade-in">
        <div className="mb-6 flex items-center gap-3">
          <FreeCutLogo size="lg" />
          <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary">
            Beta
          </span>
        </div>

        <h1 className="mb-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          Edit videos. <span className="text-primary">In your browser.</span>
        </h1>

        <p className="mb-6 max-w-lg text-lg text-muted-foreground sm:text-xl">
          Professional video editing, zero installation. Create stunning content in your browser.
        </p>

        <p className="mb-6 max-w-lg text-sm text-amber-600 dark:text-amber-500">
          ⚠️ DISCLAIMER: This is very much in beta and might be buggy. I hope you still enjoy the
          experience.
        </p>

        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Button asChild size="lg" className="gap-2 px-8">
            <Link to="/projects">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>

          <Button asChild variant="outline" size="lg" className="gap-2">
            <a
              href="https://github.com/walterlow/freecut"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Star className="h-4 w-4" />
              Star on GitHub
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}

function ShowcaseSection() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Multi featured editing capabilities
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            A complete video editing suite, right in your browser.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
          {showcaseItems.map((item) => (
            <div
              key={item.id}
              className={`group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 ${item.className}`}
            >
              <div className={`relative ${item.aspectClass} w-full overflow-hidden bg-muted`}>
                {item.media ? (
                  <img
                    src={item.media}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3 text-muted-foreground/50">
                      <item.icon className="h-12 w-12" />
                      <span className="text-xs uppercase tracking-wider">Screenshot</span>
                    </div>
                    <div
                      className="absolute inset-0 opacity-[0.03]"
                      style={{
                        backgroundImage: `linear-gradient(to right, currentColor 1px, transparent 1px),
                                         linear-gradient(to bottom, currentColor 1px, transparent 1px)`,
                        backgroundSize: '24px 24px',
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-card via-card/95 to-transparent p-4 pt-8">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                    <item.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function DemoSection() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">See it in Action</h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            Watch a quick demo of FreeCut's editing capabilities.
          </p>
        </div>

        <a
          href="https://www.youtube.com/watch?v=2EWVUXpNntk"
          target="_blank"
          rel="noopener noreferrer"
          className="group block overflow-hidden rounded-xl border border-border bg-card shadow-lg transition-colors hover:border-primary/50"
        >
          <div className="relative aspect-video w-full overflow-hidden bg-muted">
            <img
              src="/assets/landing/timeline.png"
              alt="FreeCut demo preview"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/30 transition-colors group-hover:bg-black/20" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white shadow-2xl backdrop-blur-sm">
                <Play className="ml-1 h-8 w-8 fill-current" />
              </div>
            </div>
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-sm text-white backdrop-blur-sm">
              <span>Watch Demo on YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </div>
          </div>
        </a>
      </div>
    </section>
  )
}

function FAQSection() {
  return (
    <section className="bg-card/50 px-6 py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground">Everything you need to know about FreeCut.</p>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {faqItems.map((item, index) => (
            <AccordionItem key={index} value={`item-${index}`} id={item.id}>
              <AccordionTrigger className="text-left">{item.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

function CTASection() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <h2 className="mb-4 text-2xl font-bold sm:text-3xl">Ready to start editing?</h2>
        <p className="mb-8 text-muted-foreground">
          Jump in and create your first project in seconds.
        </p>
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <Button asChild size="lg" className="gap-2 px-8">
            <Link to="/projects">
              Start Editing
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>

          <Button asChild variant="outline" size="lg" className="gap-2">
            <a
              href="https://github.com/walterlow/freecut"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Star className="h-4 w-4" />
              Star on GitHub
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}

function FooterSection() {
  return (
    <footer className="px-6 py-8">
      <div className="mx-auto max-w-5xl text-center text-sm text-muted-foreground">
        MIT License © {new Date().getFullYear()} FreeCut
      </div>
    </footer>
  )
}

function RenderSection({ sectionId }: { sectionId: SectionId }) {
  switch (sectionId) {
    case SectionId.Hero:
      return <HeroSection />
    case SectionId.Showcase:
      return <ShowcaseSection />
    case SectionId.Demo:
      return <DemoSection />
    case SectionId.FAQ:
      return <FAQSection />
    case SectionId.CTA:
      return <CTASection />
    case SectionId.Footer:
      return <FooterSection />
    default:
      return null
  }
}

interface OrderSettingsDialogProps {
  sectionOrder: SectionId[]
  onUpdateOrder: (newOrder: SectionId[]) => void
  onReset: () => void
  open: boolean
  onOpenChange: (open: boolean) => void
}

function OrderSettingsDialog({
  sectionOrder,
  onUpdateOrder,
  onReset,
  open,
  onOpenChange,
}: OrderSettingsDialogProps) {
  const [localOrder, setLocalOrder] = useState<SectionId[]>(sectionOrder)

  const handlePositionChange = (sectionId: SectionId, newPositionString: string) => {
    const newPosition = parseInt(newPositionString, 10)
    if (isNaN(newPosition) || newPosition < 1 || newPosition > localOrder.length) {
      return
    }

    const currentIndex = localOrder.indexOf(sectionId)
    const targetIndex = newPosition - 1

    if (currentIndex === targetIndex) return

    const newOrder = [...localOrder]
    newOrder.splice(currentIndex, 1)
    newOrder.splice(targetIndex, 0, sectionId)
    setLocalOrder(newOrder)
  }

  const handleApply = () => {
    onUpdateOrder(localOrder)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="fixed bottom-4 right-4 z-50 gap-2 shadow-lg"
        >
          <Settings className="h-4 w-4" />
          排序设置
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>调整模块排序</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <p className="text-sm text-muted-foreground">
            通过设置每个模块的位置序号来调整页面模块顺序。
          </p>
          <div className="space-y-3">
            {localOrder.map((sectionId, index) => (
              <div key={sectionId} className="flex items-center gap-3">
                <div className="flex items-center gap-2 w-24">
                  <Label className="text-sm font-medium">位置</Label>
                  <Input
                    type="number"
                    min={1}
                    max={localOrder.length}
                    value={index + 1}
                    onChange={(e) => handlePositionChange(sectionId, e.target.value)}
                    className="w-16 h-8 text-center"
                  />
                </div>
                <div className="flex-1 p-2 rounded-md bg-muted">
                  <span className="text-sm font-medium">{sectionNames[sectionId]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-between">
          <Button variant="outline" onClick={onReset}>
            重置默认顺序
          </Button>
          <Button onClick={handleApply}>
            应用排序
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function LandingPage() {
  const [sectionOrder, setSectionOrder] = useState<SectionId[]>(defaultSectionOrder)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (over && active.id !== over.id) {
      setSectionOrder((items) => {
        const oldIndex = items.indexOf(active.id as SectionId)
        const newIndex = items.indexOf(over.id as SectionId)
        return arrayMove(items, oldIndex, newIndex)
      })
    }
  }

  const handleResetOrder = useCallback(() => {
    setSectionOrder(defaultSectionOrder)
    setSettingsOpen(false)
  }, [])

  const handleUpdateOrder = useCallback((newOrder: SectionId[]) => {
    setSectionOrder(newOrder)
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground select-text">
      <OrderSettingsDialog
        sectionOrder={sectionOrder}
        onUpdateOrder={handleUpdateOrder}
        onReset={handleResetOrder}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={sectionOrder} strategy={verticalListSortingStrategy}>
          {sectionOrder.map((sectionId, index) => (
            <SortableSection
              key={sectionId}
              id={sectionId}
              isFirst={index === 0}
              isDragging={activeId === sectionId}
            >
              <RenderSection sectionId={sectionId} />
            </SortableSection>
          ))}
        </SortableContext>

        <DragOverlay>
          {activeId ? (
            <div className="bg-background border border-primary rounded-lg shadow-xl opacity-90">
              <div className="p-4 text-center text-sm font-medium">
                {sectionNames[activeId as SectionId]}
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
