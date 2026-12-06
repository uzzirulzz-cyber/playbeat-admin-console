import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun, Gauge, Minimize2, MousePointerClick } from 'lucide-react'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PageHeader } from '@/components/shared'
import { cn } from '@/lib/utils'

const UI_KEY = 'pb_console_ui_v1'

interface UiPrefs {
  motion: 'full' | 'reduced'
  density: 'comfortable' | 'compact'
}

function loadUi(): UiPrefs {
  try {
    return { motion: 'full', density: 'comfortable', ...JSON.parse(localStorage.getItem(UI_KEY) ?? '{}') }
  } catch {
    return { motion: 'full', density: 'comfortable' }
  }
}

export default function Preferences() {
  const { theme, setTheme } = useTheme()
  const [ui, setUi] = useState<UiPrefs>(loadUi)

  useEffect(() => {
    document.documentElement.dataset.motion = ui.motion
    localStorage.setItem(UI_KEY, JSON.stringify(ui))
  }, [ui])

  const themes = [
    { key: 'light', label: 'Light', icon: Sun },
    { key: 'dark', label: 'Dark', icon: Moon },
    { key: 'system', label: 'System', icon: Monitor },
  ]

  return (
    <div className="animate-in-fade">
      <PageHeader title="Preferences" description="Console look and feel. Changes apply instantly and persist on this device." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <Sun className="h-4.5 w-4.5 text-primary" /> Appearance
            </CardTitle>
            <CardDescription>Theme mode for the whole console.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-2">
            {themes.map((t) => (
              <button
                key={t.key}
                onClick={() => { setTheme(t.key); toast.success(`${t.label} theme applied`) }}
                aria-pressed={theme === t.key}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-lg border p-4 text-[12.5px] font-bold transition-colors',
                  theme === t.key ? 'border-primary bg-primary/5 text-primary' : 'hover:bg-muted'
                )}
              >
                <t.icon className="h-5 w-5" />
                {t.label}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <Gauge className="h-4.5 w-4.5 text-primary" /> Motion
            </CardTitle>
            <CardDescription>Respect accessibility needs or save battery.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(
              [
                ['full', 'Full motion', 'Transitions and entrance animations on'],
                ['reduced', 'Reduced motion', 'Minimize non-essential animation'],
              ] as const
            ).map(([key, label, desc]) => (
              <button
                key={key}
                onClick={() => setUi({ ...ui, motion: key })}
                aria-pressed={ui.motion === key}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors',
                  ui.motion === key ? 'border-primary bg-primary/5' : 'hover:bg-muted'
                )}
              >
                <span>
                  <span className="block text-[13px] font-bold">{label}</span>
                  <span className="block text-[12px] text-muted-foreground">{desc}</span>
                </span>
                <span className={cn('h-3 w-3 rounded-full border-2', ui.motion === key ? 'border-primary bg-primary' : 'border-muted-foreground/40')} />
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <Minimize2 className="h-4.5 w-4.5 text-primary" /> Sidebar
            </CardTitle>
            <CardDescription>Default width when opening the console.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(
              [
                ['0', 'Expanded', 'Full labels and section groups'],
                ['1', 'Icon rail', 'Icons only, more room for data'],
              ] as const
            ).map(([val, label, desc]) => {
              const active = (localStorage.getItem('pb_sidebar_collapsed') ?? '0') === val
              return (
                <button
                  key={val}
                  onClick={() => {
                    localStorage.setItem('pb_sidebar_collapsed', val)
                    toast.success(`${label} sidebar will be used on next load`)
                  }}
                  aria-pressed={active}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors',
                    active ? 'border-primary bg-primary/5' : 'hover:bg-muted'
                  )}
                >
                  <span>
                    <span className="block text-[13px] font-bold">{label}</span>
                    <span className="block text-[12px] text-muted-foreground">{desc}</span>
                  </span>
                  <span className={cn('h-3 w-3 rounded-full border-2', active ? 'border-primary bg-primary' : 'border-muted-foreground/40')} />
                </button>
              )
            })}
            <p className="flex items-center gap-1.5 pt-1 text-[11.5px] text-muted-foreground">
              <MousePointerClick className="h-3.5 w-3.5" /> Tip: use the chevron button in the navbar to toggle anytime.
            </p>
          </CardContent>
        </Card>
      </div>

      <Button
        variant="outline"
        className="mt-4"
        onClick={() => {
          localStorage.removeItem('pb_console_ui_v1')
          localStorage.removeItem('pb_sidebar_collapsed')
          setUi({ motion: 'full', density: 'comfortable' })
          toast.success('Preferences reset to defaults')
        }}
      >
        Reset preferences
      </Button>
    </div>
  )
}
