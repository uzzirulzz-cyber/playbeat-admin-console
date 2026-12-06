import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { initials, pct } from '@/lib/format'
import { timeAgo } from '@/lib/api'

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight lg:text-2xl">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

export function StatCard({
  label, value, delta, icon: Icon, hint,
}: {
  label: string
  value: string
  delta?: number
  icon: LucideIcon
  hint?: string
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-semibold text-muted-foreground">{label}</p>
          <p className="tabular mt-1.5 text-[22px] font-extrabold leading-none tracking-tight">{value}</p>
          {delta !== undefined && (
            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-bold">
              <span className={cn('rounded-full px-1.5 py-0.5', delta >= 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive')}>
                {pct(delta)}
              </span>
              {hint && <span className="font-medium text-muted-foreground">{hint}</span>}
            </p>
          )}
        </div>
        <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

const BADGE_STYLES: Record<string, string> = {
  paid: 'bg-success/10 text-success',
  active: 'bg-success/10 text-success',
  completed: 'bg-success/10 text-success',
  'in-progress': 'bg-info/10 text-info',
  pending: 'bg-warning/10 text-warning',
  review: 'bg-info/10 text-info',
  draft: 'bg-muted text-muted-foreground',
  refunded: 'bg-info/10 text-info',
  new: 'bg-primary/10 text-primary',
  overdue: 'bg-destructive/10 text-destructive',
  cancelled: 'bg-destructive/10 text-destructive',
  banned: 'bg-destructive/10 text-destructive',
  inactive: 'bg-muted text-muted-foreground',
  archived: 'bg-muted text-muted-foreground',
  replied: 'bg-info/10 text-info',
  closed: 'bg-muted text-muted-foreground',
  'on-hold': 'bg-warning/10 text-warning',
  Enterprise: 'bg-primary/10 text-primary',
  Professional: 'bg-info/10 text-info',
  Basic: 'bg-muted text-muted-foreground',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold capitalize',
        BADGE_STYLES[status] ?? 'bg-muted text-muted-foreground',
        className
      )}
    >
      {status.replace('-', ' ')}
    </span>
  )
}

export function PersonAvatar({ name, color, size = 'md' }: { name: string; color?: string; size?: 'sm' | 'md' }) {
  return (
    <Avatar className={cn('border', size === 'sm' ? 'h-7 w-7' : 'h-9 w-9')}>
      <AvatarFallback
        className="text-[11px] font-extrabold text-white"
        style={{ backgroundColor: color ?? '#0891b2' }}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

export function EmptyState({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <div className="rounded-full bg-muted p-3.5 text-muted-foreground">
        <Icon className="h-6 w-6" />
      </div>
      <p className="text-[14px] font-bold">{title}</p>
      {body && <p className="max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
    </div>
  )
}

/** Provenance stamp: which live source a panel is reading from + last refresh. */
export function LiveStamp({
  source, lastUpdated, refreshing, onRefresh, className,
}: {
  source: string
  lastUpdated: number | null
  refreshing?: boolean
  onRefresh?: () => void
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-[11px] font-semibold text-muted-foreground', className)}>
      <span className="truncate">Source: {source}</span>
      <span className="text-border">·</span>
      <span className="whitespace-nowrap">{lastUpdated ? timeAgo(lastUpdated) : 'loading…'}</span>
      {onRefresh && (
        <button
          onClick={onRefresh}
          className="rounded p-1 hover:bg-muted"
          aria-label="Refresh now"
          disabled={refreshing}
        >
          <RefreshCw className={cn('h-3 w-3', refreshing && 'animate-spin')} />
        </button>
      )}
    </span>
  )
}

/** Panel shown when a backend data source is explicitly unavailable. */
export function UnavailablePanel({ title, reason }: { title: string; reason: string }) {
  return (
    <div className="rounded-lg border border-dashed bg-muted/30 px-4 py-6 text-center">
      <p className="text-[13px] font-bold">{title} — not available</p>
      <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-muted-foreground">{reason}</p>
    </div>
  )
}

/** recharts shared props that follow the current theme */
export const chartGrid = 'hsl(var(--border) / 0.6)'
export const chartTick = { fill: 'hsl(var(--muted-foreground))', fontSize: 11 } as const
export const CHART_COLORS = {
  primary: 'hsl(192 91% 40%)',
  primarySoft: 'hsl(192 91% 40% / 0.18)',
  success: 'hsl(142 65% 42%)',
  warning: 'hsl(38 92% 50%)',
  info: 'hsl(210 90% 55%)',
  muted: 'hsl(215 12% 55%)',
  violet: 'hsl(262 80% 62%)',
  pink: 'hsl(330 80% 58%)',
}
