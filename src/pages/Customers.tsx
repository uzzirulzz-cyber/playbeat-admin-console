import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { Download, Mail, Search, ShieldCheck, UserPlus, Users as UsersIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader, StatCard, LiveStamp, EmptyState, PersonAvatar } from '@/components/shared'
import { fmtDate, fmtMoney, fmtNumber, getOrdersLog, getUsers, useEndpoint } from '@/lib/api'
import { toCSV } from '@/lib/format'

const ROLE_STYLES: Record<string, string> = {
  admin: 'bg-primary/10 text-primary',
  staff: 'bg-info/10 text-info',
  user: 'bg-muted text-muted-foreground',
}

export default function Customers() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const initialQ = new URLSearchParams(location.search).get('q') ?? ''

  const [search, setSearch] = useState(initialQ)
  const [applied, setApplied] = useState(initialQ)

  const users = useEndpoint(getUsers, { refreshMs: 120000 })
  const orders = useEndpoint(() => getOrdersLog({ page: 1, limit: 1 }), { refreshMs: 300000 })

  // customer roll-up comes back with page 1 of the order log
  const customerStats = useMemo(() => {
    const map = new Map<string, { name: string; orderCount: number; lifetimeValue: number; lastOrderAt: string }>()
    for (const c of orders.data?.customers ?? []) map.set(c.email.toLowerCase(), c)
    return map
  }, [orders.data])

  const all = users.data?.users ?? []
  const filtered = useMemo(() => {
    if (!applied) return all
    const q = applied.toLowerCase()
    return all.filter((u) => u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q))
  }, [all, applied])

  useEffect(() => {
    const q = params.get('q')
    if (q && q !== applied) {
      setSearch(q)
      setApplied(q)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const staffCount = all.filter((u) => u.role === 'staff' || u.role === 'admin').length
  const buyerEmails = new Set(customerStats.keys())
  const withOrders = all.filter((u) => buyerEmails.has(u.email.toLowerCase())).length

  function exportCsv() {
    toCSV(
      filtered.map((u) => ({
        name: u.name,
        email: u.email,
        role: u.role,
        provider: u.provider,
        registered: u.createdAt,
        orderCount: customerStats.get(u.email.toLowerCase())?.orderCount ?? 0,
        lifetimeValue: customerStats.get(u.email.toLowerCase())?.lifetimeValue ?? 0,
      })),
      'playbeat-customers.csv',
    )
  }

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Customers" description="Every registered account in the playbeat.digital database, joined with real order totals.">
        <LiveStamp source="GET /api/admin/users" lastUpdated={users.lastUpdated} refreshing={users.refreshing} onRefresh={users.refresh} />
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!filtered.length}>
          <Download className="mr-1.5 h-3.5 w-3.5" /> Export
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Registered users" value={fmtNumber(all.length)} icon={UsersIcon} hint="accounts in store database" />
        <StatCard label="Staff & admin accounts" value={fmtNumber(staffCount)} icon={ShieldCheck} hint="console access" />
        <StatCard label="Paying customers" value={fmtNumber(withOrders)} icon={UserPlus} hint="matched to ≥1 order" />
      </div>

      <Card>
        <CardContent className="pt-5">
          <form
            onSubmit={(e) => { e.preventDefault(); setParams(search.trim() ? { q: search.trim() } : {}); setApplied(search.trim()) }}
            className="relative max-w-md"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" className="pl-9" />
          </form>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-bold">User</th>
                  <th className="py-2 pr-3 font-bold">Role</th>
                  <th className="py-2 pr-3 font-bold">Sign-up</th>
                  <th className="py-2 pr-3 font-bold">Provider</th>
                  <th className="py-2 pr-3 text-right font-bold">Orders</th>
                  <th className="py-2 text-right font-bold">Lifetime value</th>
                </tr>
              </thead>
              <tbody>
                {users.loading && all.length === 0 ? (
                  Array.from({ length: 7 }).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="py-2"><Skeleton className="h-9 w-full" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState icon={UsersIcon} title={applied ? 'No matching users' : 'No registered users yet'} body={applied ? 'Try a different search term.' : 'Accounts appear here the moment customers register on the storefront.'} />
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const st = customerStats.get(u.email.toLowerCase())
                    return (
                      <tr key={u.id} className="border-b transition-colors hover:bg-muted/40">
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <PersonAvatar name={u.name} size="sm" />
                            <div className="min-w-0">
                              <span className="block max-w-[220px] truncate font-bold">{u.name}</span>
                              <span className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                                <Mail className="h-3 w-3 shrink-0" />
                                <span className="max-w-[220px] truncate">{u.email}</span>
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge className={`text-[10px] capitalize ${ROLE_STYLES[u.role] ?? ''}`}>{u.role}</Badge>
                          {u.staffId ? <span className="ml-1.5 text-[10.5px] text-muted-foreground">{u.staffId}</span> : null}
                        </td>
                        <td className="py-2.5 pr-3 text-[12px] text-muted-foreground">{fmtDate(u.createdAt, false)}</td>
                        <td className="py-2.5 pr-3 text-[12px] capitalize text-muted-foreground">{u.provider}</td>
                        <td className="py-2.5 pr-3 text-right tabular font-bold">{fmtNumber(st?.orderCount ?? 0)}</td>
                        <td className="py-2.5 text-right tabular font-bold">{st ? fmtMoney(st.lifetimeValue) : '—'}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11.5px] text-muted-foreground">
            Showing {filtered.length} of {all.length} accounts · lifetime value is the net sum of that customer's paid
            orders (test orders excluded) as aggregated by the store API.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
