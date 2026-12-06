import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { SidebarContent } from './sidebar'
import { Navbar } from './navbar'
import { useAuth } from '@/lib/auth'
import { API_BASE, useEndpoint, getSystemHealth } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export default function AppLayout() {
  const { user, initializing } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pb_sidebar_collapsed') === '1')

  const health = useEndpoint(getSystemHealth, { refreshMs: 60000 })
  const dbConnected = health.data?.health?.database?.connected !== false
  const dbLatency = health.data?.health?.database?.latencyMs

  useEffect(() => {
    localStorage.setItem('pb_sidebar_collapsed', collapsed ? '1' : '0')
  }, [collapsed])

  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  if (initializing) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-[13px] font-semibold">Restoring session from playbeat.digital…</p>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 lg:block',
          collapsed ? 'w-[68px]' : 'w-64'
        )}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SidebarContent mobile onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className={cn('flex min-h-dvh flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[68px]' : 'lg:pl-64')}>
        <Navbar onOpenMobile={() => setMobileOpen(true)} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
        <footer className="px-6 pb-5 text-center text-[11px] text-muted-foreground">
          PlayBeat Admin Console · connected to <span className="font-semibold">{API_BASE.replace(/^https?:\/\//, '')}</span> ·
          database {health.loading ? 'checking…' : dbConnected ? 'online' : 'unreachable'}
          {dbConnected && dbLatency != null ? ` · ${dbLatency} ms` : ''} ·
          {' '}figures refresh automatically every 60 s
        </footer>
      </div>
    </div>
  )
}
