import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Bell, LogOut, Menu, Moon, Search, Settings, Sun, User as UserIcon, ChevronsLeft, ChevronsRight, Inbox } from 'lucide-react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth'
import { getSupportMessages, timeAgo, useEndpoint, type SupportMessage } from '@/lib/api'
import { initials } from '@/lib/format'

export const PAGE_TITLES: [string, string][] = [
  ['/dashboard', 'Dashboard'],
  ['/analytics', 'Analytics'],
  ['/catalog', 'Catalog'],
  ['/orders', 'Orders'],
  ['/customers', 'Customers'],
  ['/billing', 'Billing & Payments'],
  ['/pricing-plans', 'Pricing Plans'],
  ['/projects', 'Projects'],
  ['/sales-agents', 'Staff & Roles'],
  ['/inquiries', 'Inquiries'],
  ['/settings', 'Settings'],
  ['/preferences', 'Preferences'],
  ['/faq', 'FAQ'],
]

export function pageTitle(pathname: string): string {
  for (const [prefix, title] of PAGE_TITLES) {
    if (pathname.startsWith(prefix)) return title
  }
  return 'Dashboard'
}

export function Navbar({
  onOpenMobile, collapsed, onToggleCollapse,
}: {
  onOpenMobile: () => void
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [q, setQ] = useState('')

  const title = pageTitle(pathname)

  // Live support inbox: real unread count from the store API (hidden on 403).
  const support = useEndpoint(getSupportMessages, { refreshMs: 60000 })
  const newMessages = support.data?.counts?.new ?? 0
  const canSeeSupport = support.status === 200 || support.loading
  const recentMessages: SupportMessage[] = (support.data?.messages ?? []).slice(0, 6)

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    if (!query) return
    if (/^(pb|PB)[-_]?\d/i.test(query) || /order/i.test(query)) {
      navigate(`/orders?q=${encodeURIComponent(query)}`)
    } else if (query.includes('@')) {
      navigate(`/customers?q=${encodeURIComponent(query)}`)
    } else {
      navigate(`/catalog?q=${encodeURIComponent(query)}`)
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur-md lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobile} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </Button>
      <h1 className="hidden text-[17px] font-extrabold tracking-tight sm:block">{title}</h1>

      <form onSubmit={submitSearch} className="relative ml-auto hidden w-full max-w-xs md:block" role="search">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search orders, customers, catalog…"
          className="h-9 rounded-full bg-muted/60 pl-9 pr-16 text-[13px]"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border bg-background px-1.5 text-[10px] font-semibold text-muted-foreground">
          {navigator.platform?.includes('Mac') ? '⌘K' : 'Ctrl+K'}
        </kbd>
      </form>

      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleCollapse}
        className="hidden lg:inline-flex"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronsRight className="h-4.5 w-4.5" /> : <ChevronsLeft className="h-4.5 w-4.5" />}
      </Button>

      <Button
        variant="ghost" size="icon"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        aria-label="Toggle theme"
      >
        <Sun className="h-[18px] w-[18px] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
        <Moon className="absolute h-[18px] w-[18px] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
      </Button>

      {canSeeSupport && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label={`Support inbox${newMessages ? `, ${newMessages} new` : ''}`}>
              <Bell className="h-[18px] w-[18px]" />
              {newMessages > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                  {newMessages}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              Support inbox
              {newMessages > 0 && <Badge className="text-[10px]">{newMessages} new</Badge>}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {recentMessages.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">
                {support.loading ? 'Loading…' : 'No support messages right now.'}
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {recentMessages.map((m) => (
                  <DropdownMenuItem
                    key={m._id ?? m.id ?? m.email}
                    className="flex cursor-pointer flex-col items-start gap-0.5 py-2.5"
                    onSelect={() => { navigate('/inquiries'); }}
                  >
                    <span className="flex w-full items-center gap-2 text-[13px] font-bold">
                      {m.status === 'new' && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                      <Inbox className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{m.subject || '(no subject)'}</span>
                      <span className="ml-auto text-[10px] font-medium text-muted-foreground">{timeAgo(Date.parse(m.createdAt))}</span>
                    </span>
                    <span className="truncate text-[12px] text-muted-foreground">{m.name} · {m.email}</span>
                  </DropdownMenuItem>
                ))}
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/inquiries" className="text-[12.5px] font-bold text-primary">Open all inquiries →</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 transition-colors hover:bg-muted lg:pr-3" aria-label="Account menu">
            <Avatar className="h-8 w-8 border">
              <AvatarFallback className="bg-primary/15 text-[12px] font-extrabold text-primary">
                {initials(user?.name ?? 'PB')}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left leading-tight lg:block">
              <span className="block text-[13px] font-bold">{user?.name}</span>
              <span className="block text-[11px] text-muted-foreground">{user?.email}</span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel className="font-normal">
            <p className="text-[13px] font-bold">{user?.name}</p>
            <Badge variant="secondary" className="mt-1 text-[10px] capitalize">
              {user?.role === 'admin' ? 'Administrator' : user?.role || 'staff'}
              {user?.authority && user.authority !== 'admin' ? ` · ${user.authority}` : ''}
            </Badge>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/settings"><UserIcon className="mr-2 h-4 w-4" /> Profile & Settings</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/preferences"><Settings className="mr-2 h-4 w-4" /> Preferences</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={async () => { await logout(); toast.success('Signed out'); }}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
