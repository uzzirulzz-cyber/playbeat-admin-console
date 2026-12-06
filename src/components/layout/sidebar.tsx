import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import {
  LayoutDashboard, BarChart3, Package, ShoppingCart, Users, CreditCard,
  Tags, FolderKanban, UserCog, Inbox, Settings, SlidersHorizontal, CircleHelp,
  type LucideIcon,
} from 'lucide-react'
import { Logo } from './logo'
import { API_BASE } from '@/lib/api'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  badge?: string
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    title: 'Commerce',
    items: [
      { to: '/catalog', label: 'Catalog', icon: Package },
      { to: '/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    title: 'Payments',
    items: [
      { to: '/billing', label: 'Billing', icon: CreditCard },
      { to: '/pricing-plans', label: 'Pricing Plans', icon: Tags },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/sales-agents', label: 'Staff & Roles', icon: UserCog },
      { to: '/inquiries', label: 'Inquiries', icon: Inbox },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/preferences', label: 'Preferences', icon: SlidersHorizontal },
      { to: '/faq', label: 'FAQ', icon: CircleHelp },
    ],
  },
]

function NavList({ onNavigate, collapsed }: { onNavigate?: () => void; collapsed?: boolean }) {
  return (
    <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main">
      {NAV.map((group) => (
        <div key={group.title} className="mt-4 first:mt-1">
          {!collapsed && (
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-sidebar-foreground/40">
              {group.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-semibold transition-colors duration-150',
                      collapsed && 'justify-center px-0 py-2.5',
                      isActive
                        ? 'bg-sidebar-accent text-white'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-white'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sidebar-primary" />
                      )}
                      <item.icon className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-sidebar-primary')} />
                      {!collapsed && item.label}
                      {!collapsed && item.badge && (
                        <span className="ml-auto rounded-full bg-sidebar-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-sidebar-primary">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function SidebarContent({
  onNavigate,
  collapsed,
  mobile,
}: {
  onNavigate?: () => void
  collapsed?: boolean
  mobile?: boolean
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn('flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border', collapsed ? 'justify-center px-2' : 'px-5')}>
        <Logo />
        {!collapsed && (
          <div className="leading-tight">
            <p className="text-[15px] font-extrabold tracking-tight text-white">PlayBeat</p>
            <p className="text-[11px] font-semibold text-sidebar-foreground/50">Admin Console</p>
          </div>
        )}
      </div>
      <NavList onNavigate={onNavigate} collapsed={collapsed} />
      {!mobile && !collapsed && <SidebarLiveFooter />}
    </div>
  )
}

function SidebarLiveFooter() {
  const [mode, setMode] = useState<'loading' | 'up' | 'down'>('loading')
  useEffect(() => {
    let alive = true
    const check = () => {
      fetch(`${API_BASE}/api/health`, { signal: AbortSignal.timeout(12000) })
        .then((r) => { if (alive) setMode(r.ok ? 'up' : 'down') })
        .catch(() => { if (alive) setMode('down') })
    }
    check()
    const timer = window.setInterval(check, 60000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [])

  return (
    <div className="shrink-0 border-t border-sidebar-border p-4">
      <div className="rounded-lg bg-sidebar-accent/60 p-3">
        <p className="flex items-center gap-2 text-[12px] font-bold text-white">
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              mode === 'up' ? 'bg-emerald-400' : mode === 'down' ? 'bg-red-400' : 'bg-amber-300 animate-pulse'
            )}
          />
          Store API: {mode === 'up' ? 'LIVE' : mode === 'down' ? 'UNREACHABLE' : 'CHECKING…'}
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-sidebar-foreground/60">
          {API_BASE.replace(/^https?:\/\//, '')} · payments rail Rapid Gateway (easypaisa / jazzcash / card).
        </p>
      </div>
    </div>
  )
}
