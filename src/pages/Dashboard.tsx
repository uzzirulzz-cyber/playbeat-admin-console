import { Link } from 'react-router'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  DollarSign, ShoppingCart, Users, Package, ArrowRight, TriangleAlert,
  Activity, Database, RadioTower, Server,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader, StatCard, StatusBadge, LiveStamp, UnavailablePanel, CHART_COLORS, chartGrid, chartTick } from '@/components/shared'
import {
  fmtMoney, fmtNumber, fmtDate, getRevenueChart, getStats, getSystemHealth,
  getTopProducts, getRecentOrders, getLiveDashboard, isUnavailable, useEndpoint,
} from '@/lib/api'
import { num } from '@/lib/format'

const PIE_COLORS = [CHART_COLORS.primary, CHART_COLORS.success, CHART_COLORS.info, CHART_COLORS.warning, CHART_COLORS.violet, CHART_COLORS.pink]

export default function Dashboard() {
  const stats = useEndpoint(getStats, { refreshMs: 60000 })
  const health = useEndpoint(getSystemHealth, { refreshMs: 60000 })
  const revenue = useEndpoint(() => getRevenueChart(30), { refreshMs: 120000 })
  const top = useEndpoint(getTopProducts, { refreshMs: 300000 })
  const recent = useEndpoint(getRecentOrders, { refreshMs: 60000 })
  const live = useEndpoint(() => getLiveDashboard(7), { refreshMs: 60000 })

  const s = stats.data?.stats
  const currency = (s?.currency as string) || 'PKR'
  const h = health.data?.health
  const registeredUsers = h?.counts?.users ?? (s?.totalUsers as number | undefined)
  const statusCounts = Object.entries(s?.statusCounts ?? {})
  const revenueSeries = (revenue.data?.series ?? []).map((p) => ({
    ...p,
    label: new Date(p.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  }))
  const liveRaw = live.data?.dashboard
  const liveUnavailable = liveRaw && isUnavailable(liveRaw) ? liveRaw : null
  const liveData = liveRaw && !isUnavailable(liveRaw) ? liveRaw : null
  const liveMetrics = (liveData?.metrics ?? undefined) as Record<string, number> | undefined

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader
        title="Welcome back"
        description="PlayBeat Digital — every figure below is read live from the playbeat.digital store API and refreshed automatically."
      >
        <LiveStamp source="GET /api/admin/stats" lastUpdated={stats.lastUpdated} refreshing={stats.refreshing} onRefresh={stats.refresh} />
        <Button asChild>
          <Link to="/orders">View all orders <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
        </Button>
      </PageHeader>

      {stats.error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-[13px] font-semibold text-destructive">
          Store API unreachable — {stats.error}
        </div>
      )}

      {/* KPI row — real aggregates */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Net revenue (all time)"
          value={stats.loading && !s ? '…' : fmtMoney(s?.totalRevenue, currency)}
          icon={DollarSign}
          hint={s?.testOrdersExcluded ? `${s.testOrdersExcluded} test orders excluded` : 'verified payments only'}
        />
        <StatCard
          label="Business orders"
          value={stats.loading && !s ? '…' : fmtNumber(s?.totalOrders)}
          icon={ShoppingCart}
          hint={`${fmtNumber(s?.recentOrders)} in the last 7 days`}
        />
        <StatCard
          label="Registered users"
          value={health.loading && !h ? '…' : fmtNumber(registeredUsers)}
          icon={Users}
          hint="accounts in store database"
        />
        <StatCard
          label="Active products"
          value={stats.loading && !s ? '…' : `${fmtNumber(s?.activeProducts)} / ${fmtNumber(s?.totalProducts)}`}
          icon={Package}
          hint={s?.lowStock ? `${s.lowStock} low stock` : 'stock healthy'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Revenue chart — real daily series */}
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="text-[15px] font-extrabold">Revenue report</CardTitle>
              <p className="mt-1 text-[12px] font-semibold text-muted-foreground">
                {revenue.data
                  ? `Last ${revenue.data.days} days · ${fmtMoney(revenue.data.totalRevenue, currency)} across ${fmtNumber(revenue.data.totalOrders)} orders${revenue.data.deltaPct != null ? ` · ${revenue.data.deltaPct >= 0 ? '+' : ''}${revenue.data.deltaPct.toFixed(1)}% vs previous window` : ''}`
                  : 'loading daily series…'}
              </p>
            </div>
            <LiveStamp source="/api/admin/revenue-chart" lastUpdated={revenue.lastUpdated} refreshing={revenue.refreshing} onRefresh={revenue.refresh} />
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {revenue.loading && !revenueSeries.length ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.32} />
                        <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={chartGrid} vertical={false} />
                    <XAxis dataKey="label" tick={chartTick} tickLine={false} axisLine={false} interval={4} />
                    <YAxis
                      tick={chartTick} tickLine={false} axisLine={false} width={58}
                      tickFormatter={(v: number) => `${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                    />
                    <Tooltip
                      formatter={(v, name) => [name === 'revenue' ? fmtMoney(Number(v), currency) : num(Number(v)), name === 'revenue' ? 'Revenue' : 'Orders']}
                      contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke={CHART_COLORS.primary} strokeWidth={2} fill="url(#rev)" name="revenue" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Order status breakdown — real counts */}
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Order status mix</CardTitle>
            <LiveStamp source="statusCounts" lastUpdated={stats.lastUpdated} />
          </CardHeader>
          <CardContent>
            {statusCounts.length === 0 ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusCounts.map(([name, value]) => ({ name, value }))} dataKey="value" nameKey="name" innerRadius={44} outerRadius={70} paddingAngle={3} strokeWidth={0}>
                        {statusCounts.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {statusCounts.map(([name, value], i) => (
                    <li key={name} className="flex items-center gap-2 text-[12.5px]">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="font-semibold capitalize">{name.replace(/_/g, ' ')}</span>
                      <span className="ml-auto tabular font-bold">{fmtNumber(value)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* PlayBeat Live workspace — separate data source, never mixed with Digital metrics */}
      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <RadioTower className="h-4 w-4 text-primary" /> PlayBeat.live workspace
            </CardTitle>
            <p className="mt-1 text-[12px] font-semibold text-muted-foreground">
              First-party Live events (playbeat_live_events) — kept separate from Digital analytics per data policy.
            </p>
          </div>
          <LiveStamp source="/api/admin/playbeat-live" lastUpdated={live.lastUpdated} refreshing={live.refreshing} onRefresh={live.refresh} />
        </CardHeader>
        <CardContent>
          {live.loading && !liveData ? (
            <Skeleton className="h-20 w-full" />
          ) : liveData ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Object.entries(liveMetrics ?? {}).slice(0, 8).map(([k, v]) => (
                <div key={k} className="rounded-lg border bg-muted/20 p-3">
                  <p className="truncate text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{k.replace(/([A-Z])/g, ' $1')}</p>
                  <p className="tabular mt-1 text-[18px] font-extrabold">{fmtNumber(Number(v))}</p>
                </div>
              ))}
              {Object.keys(liveMetrics ?? {}).length === 0 && (
                <p className="col-span-full text-[12.5px] text-muted-foreground">
                  Live workspace reported no first-party events for the selected window — reporting zero rather than substituting Digital metrics.
                </p>
              )}
            </div>
          ) : (
            <UnavailablePanel
              title="PlayBeat Live workspace"
              reason={liveUnavailable?.reason || live.error || 'Live bridge unavailable.'}
            />
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Recent orders — real feed */}
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Latest orders</CardTitle>
            <LiveStamp source="/api/admin/orders" lastUpdated={recent.lastUpdated} refreshing={recent.refreshing} onRefresh={recent.refresh} />
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {recent.loading && !recent.data ? (
              <div className="space-y-2 px-6 pb-6">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}
              </div>
            ) : (recent.data?.orders ?? []).length === 0 ? (
              <p className="px-6 pb-6 text-[13px] text-muted-foreground">No orders recorded yet.</p>
            ) : (
              <table className="w-full text-[13px]">
                <tbody>
                  {(recent.data?.orders ?? []).slice(0, 8).map((o) => (
                    <tr key={o.id} className="border-t">
                      <td className="py-2.5 pl-6 pr-2 font-bold">{o.orderNumber}</td>
                      <td className="px-2 py-2.5">
                        <span className="block max-w-[180px] truncate font-semibold">{o.customerName}</span>
                        <span className="block max-w-[180px] truncate text-[11.5px] text-muted-foreground">{o.customerEmail}</span>
                      </td>
                      <td className="px-2 py-2.5 text-right tabular font-bold">{fmtMoney(o.totalAmount, o.currency || currency)}</td>
                      <td className="px-2 py-2.5"><StatusBadge status={o.status} /></td>
                      <td className="py-2.5 pl-2 pr-6 text-right text-[11.5px] text-muted-foreground">{fmtDate(o.createdAt, false)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="border-t px-6 py-3">
              <Link to="/orders" className="text-[12.5px] font-bold text-primary hover:underline">Open full order log →</Link>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {/* Best sellers — real aggregation over paid orders */}
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <CardTitle className="text-[15px] font-extrabold">Best sellers</CardTitle>
              <LiveStamp source="/api/admin/top-products" lastUpdated={top.lastUpdated} />
            </CardHeader>
            <CardContent className="pb-3">
              {top.loading && !top.data ? (
                <Skeleton className="h-40 w-full" />
              ) : (top.data?.products ?? []).length === 0 ? (
                <p className="text-[12.5px] text-muted-foreground">No sales recorded yet.</p>
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={(top.data?.products ?? []).slice(0, 5)} layout="vertical" margin={{ left: 0, right: 12 }}>
                      <CartesianGrid stroke={chartGrid} horizontal={false} />
                      <XAxis type="number" tick={chartTick} tickLine={false} axisLine={false} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ ...chartTick, fontSize: 10 }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                      <Bar dataKey="totalSold" fill={CHART_COLORS.primary} radius={[0, 4, 4, 0]} name="units sold" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* System health — real probe */}
          <Card>
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <CardTitle className="text-[15px] font-extrabold">System health</CardTitle>
              <LiveStamp source="/api/admin/system-health" lastUpdated={health.lastUpdated} refreshing={health.refreshing} onRefresh={health.refresh} />
            </CardHeader>
            <CardContent className="space-y-2.5 text-[12.5px]">
              {health.loading && !h ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-primary" />
                    <span className="font-semibold">Database</span>
                    <span className="ml-auto font-bold">
                      {h?.database?.connected ? `online · ${h?.database?.latencyMs ?? '—'} ms` : 'unreachable'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-info" />
                    <span className="font-semibold">Uptime</span>
                    <span className="ml-auto tabular font-bold">
                      {h?.uptimeSeconds ? `${Math.floor(h.uptimeSeconds / 3600)}h ${Math.floor((h.uptimeSeconds % 3600) / 60)}m` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-success" />
                    <span className="font-semibold">Pending / processing</span>
                    <span className="ml-auto tabular font-bold">{fmtNumber(h?.counts?.pendingOrders)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TriangleAlert className="h-4 w-4 text-warning" />
                    <span className="font-semibold">Low stock</span>
                    <span className="ml-auto tabular font-bold">{fmtNumber(h?.counts?.lowStock)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-violet-500" />
                    <span className="font-semibold">Restore points</span>
                    <span className="ml-auto tabular font-bold">{fmtNumber(h?.counts?.backups)}</span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
