import { useEffect, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  Activity, Eye, Globe, LineChart as LineChartIcon, MonitorSmartphone,
  MousePointerClick, Search as SearchIcon, TrendingUp, Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, StatCard, LiveStamp, UnavailablePanel, CHART_COLORS, chartGrid, chartTick } from '@/components/shared'
import {
  fmtNumber, getAdSenseReport, getFirstPartyAnalytics, getGa4Report,
  refreshGsc, useEndpoint, isUnavailable, type GscSnapshot,
} from '@/lib/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

const PIE_COLORS = [CHART_COLORS.primary, CHART_COLORS.success, CHART_COLORS.info, CHART_COLORS.warning, CHART_COLORS.violet, CHART_COLORS.pink]

export default function Analytics() {
  const [windowDays, setWindowDays] = useState(28)
  const firstParty = useEndpoint(() => getFirstPartyAnalytics(windowDays), { refreshMs: 120000, deps: [windowDays] })
  const ga4 = useEndpoint(() => getGa4Report(windowDays), { refreshMs: 300000, deps: [windowDays] })
  const adsense = useEndpoint(() => getAdSenseReport(windowDays), { refreshMs: 300000, deps: [windowDays] })

  const [gscSnap, setGscSnap] = useState<GscSnapshot | null>(null)
  const [gscBusy, setGscBusy] = useState(false)
  const [gscUpdated, setGscUpdated] = useState<number | null>(null)

  const refreshSearchConsole = async (announce = false) => {
    setGscBusy(true)
    try {
      const res = await refreshGsc()
      setGscSnap(res.gsc ?? null)
      setGscUpdated(Date.now())
      if (announce) {
        if (res.gsc?.available) toast.success('Search Console snapshot refreshed.')
        else toast.error(res.gsc?.reason ?? 'Search Console unavailable.')
      }
    } catch (err) {
      if (announce) toast.error((err as Error).message)
      setGscSnap({ available: false, reason: (err as Error).message })
    } finally {
      setGscBusy(false)
    }
  }

  useEffect(() => {
    void refreshSearchConsole()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const a = firstParty.data?.analytics
  const ga = ga4.data?.ga4
  const as = adsense.data?.adsense

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader
        title="Analytics"
        description="First-party storefront analytics plus Google integrations. Each source is labelled with its provenance and last sync — unavailable sources say so explicitly and are never substituted."
      >
        <Tabs value={String(windowDays)} onValueChange={(v) => setWindowDays(Number(v))}>
          <TabsList className="h-8">
            {[7, 28, 90].map((d) => (
              <TabsTrigger key={d} value={String(d)} className="h-6 px-2.5 text-[12px]">{d}d</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </PageHeader>

      <Tabs defaultValue="storefront">
        <TabsList>
          <TabsTrigger value="storefront">Storefront (first-party)</TabsTrigger>
          <TabsTrigger value="ga4">Google Analytics 4</TabsTrigger>
          <TabsTrigger value="adsense">AdSense</TabsTrigger>
          <TabsTrigger value="search">Search Console</TabsTrigger>
        </TabsList>

        {/* ------------------------- First-party ------------------------- */}
        <TabsContent value="storefront" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <LiveStamp source="GET /api/analytics/summary" lastUpdated={firstParty.lastUpdated} refreshing={firstParty.refreshing} onRefresh={firstParty.refresh} />
          </div>

          {firstParty.error ? (
            <UnavailablePanel title="First-party analytics" reason={firstParty.error} />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Page views" value={fmtNumber(a?.pageViews)} icon={Eye} hint={`last ${a?.days ?? windowDays} days`} />
                <StatCard label="Unique visitors" value={fmtNumber(a?.uniqueVisitors)} icon={Users} hint="by session" />
                <StatCard label="Product views" value={fmtNumber(a?.productViews)} icon={MonitorSmartphone} hint={`${fmtNumber(a?.addToCart)} add-to-cart`} />
                <StatCard label="Checkouts" value={fmtNumber(a?.checkout)} icon={MousePointerClick} hint={`${fmtNumber(a?.paidOrders)} paid orders`} />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-[15px] font-extrabold">Daily page views</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    {firstParty.loading && !a ? (
                      <Skeleton className="h-full w-full" />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={a?.series ?? []} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                          <CartesianGrid stroke={chartGrid} vertical={false} />
                          <XAxis dataKey="date" tick={chartTick} tickLine={false} axisLine={false} tickFormatter={(v: string) => v.slice(5)} interval={Math.floor((a?.series.length ?? 28) / 7)} />
                          <YAxis tick={chartTick} tickLine={false} axisLine={false} width={40} />
                          <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                          <Line type="monotone" dataKey="views" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} name="views" />
                          <Line type="monotone" dataKey="sessions" stroke={CHART_COLORS.violet} strokeWidth={2} dot={false} name="sessions" />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <Card>
                  <CardHeader><CardTitle className="text-[15px] font-extrabold">Top pages</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5">
                    {(a?.topPages ?? []).length === 0 ? (
                      <p className="text-[12.5px] text-muted-foreground">No page-view events yet.</p>
                    ) : (
                      (a?.topPages ?? []).map((p) => (
                        <div key={p.path} className="flex items-center gap-2 text-[12.5px]">
                          <span className="truncate font-mono text-[11.5px]">{p.path}</span>
                          <span className="ml-auto tabular font-bold">{fmtNumber(p.views)}</span>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-[15px] font-extrabold">Traffic sources</CardTitle></CardHeader>
                  <CardContent>
                    {(a?.referrers ?? []).length === 0 ? (
                      <p className="text-[12.5px] text-muted-foreground">No referrer data yet.</p>
                    ) : (
                      <>
                        <div className="h-40">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={a?.referrers ?? []} dataKey="count" nameKey="source" innerRadius={38} outerRadius={62} paddingAngle={3} strokeWidth={0}>
                                {(a?.referrers ?? []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                              </Pie>
                              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <ul className="mt-2 space-y-1">
                          {(a?.referrers ?? []).slice(0, 5).map((r, i) => (
                            <li key={r.source} className="flex items-center gap-2 text-[12px]">
                              <span className="h-2 w-2 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                              <span className="truncate font-semibold capitalize">{r.source}</span>
                              <span className="ml-auto tabular font-bold">{fmtNumber(r.count)}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-[15px] font-extrabold">Devices & top products</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(a?.devices ?? []).map((d) => (
                        <span key={d.device} className="rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize">
                          {d.device} · {fmtNumber(d.count)}
                        </span>
                      ))}
                      {(a?.devices ?? []).length === 0 && <span className="text-[12.5px] text-muted-foreground">No device data yet.</span>}
                    </div>
                    <div className="space-y-1.5 border-t pt-3">
                      {(a?.topProducts ?? []).slice(0, 5).map((p) => (
                        <div key={p.name} className="flex items-center gap-2 text-[12.5px]">
                          <Activity className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span className="truncate font-semibold">{p.name}</span>
                          <span className="ml-auto tabular font-bold">{fmtNumber(p.views)}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        {/* ------------------------- GA4 ------------------------- */}
        <TabsContent value="ga4" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <LiveStamp source="GET /api/admin/google/ga4" lastUpdated={ga4.lastUpdated} refreshing={ga4.refreshing} onRefresh={ga4.refresh} />
          </div>
          {!ga4.data ? (
            <Skeleton className="h-64 w-full" />
          ) : isUnavailable(ga) ? (
            <UnavailablePanel title="Google Analytics 4" reason={ga.reason} />
          ) : ga ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Active users" value={fmtNumber(ga.totals.activeUsers)} icon={Users} hint={`property ${ga.property}`} />
                <StatCard label="Sessions" value={fmtNumber(ga.totals.sessions)} icon={Activity} hint={`last ${ga.days} days`} />
                <StatCard label="Page views" value={fmtNumber(ga.totals.screenPageViews)} icon={Eye} hint="screenPageViews" />
                <StatCard
                  label="Bounce rate"
                  value={ga.totals.bounceRate != null ? `${(ga.totals.bounceRate * 100).toFixed(1)}%` : '—'}
                  icon={TrendingUp}
                  hint={ga.totals.avgSessionSeconds != null ? `avg ${Math.round(ga.totals.avgSessionSeconds)}s per session` : undefined}
                />
              </div>
              <Card>
                <CardHeader><CardTitle className="text-[15px] font-extrabold">GA4 daily users</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ga.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke={chartGrid} vertical={false} />
                        <XAxis dataKey="date" tick={chartTick} tickLine={false} axisLine={false} tickFormatter={(v: string) => v.slice(5)} />
                        <YAxis tick={chartTick} tickLine={false} axisLine={false} width={40} />
                        <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                        <Line type="monotone" dataKey="activeUsers" stroke={CHART_COLORS.primary} strokeWidth={2} dot={false} name="active users" />
                        <Line type="monotone" dataKey="sessions" stroke={CHART_COLORS.violet} strokeWidth={2} dot={false} name="sessions" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <Card>
                  <CardHeader><CardTitle className="text-[15px] font-extrabold">Top pages (GA4)</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5">
                    {ga.topPages.slice(0, 8).map((p) => (
                      <div key={p.path} className="flex items-center gap-2 text-[12.5px]">
                        <span className="truncate font-mono text-[11.5px]">{p.path}</span>
                        <span className="ml-auto tabular font-bold">{fmtNumber(p.views)}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-[15px] font-extrabold">Sources & devices (GA4)</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5">
                    {ga.sources.slice(0, 6).map((s) => (
                      <div key={s.source} className="flex items-center gap-2 text-[12.5px]">
                        <Globe className="h-3.5 w-3.5 shrink-0 text-info" />
                        <span className="truncate font-semibold capitalize">{s.source}</span>
                        <span className="ml-auto tabular font-bold">{fmtNumber(s.activeUsers)}</span>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-1.5 border-t pt-2">
                      {ga.devices.map((d) => (
                        <span key={d.device} className="rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize">
                          {d.device} · {fmtNumber(d.activeUsers)}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : null}
        </TabsContent>

        {/* ------------------------- AdSense ------------------------- */}
        <TabsContent value="adsense" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <LiveStamp source="GET /api/admin/google/adsense" lastUpdated={adsense.lastUpdated} refreshing={adsense.refreshing} onRefresh={adsense.refresh} />
          </div>
          {!adsense.data ? (
            <Skeleton className="h-64 w-full" />
          ) : isUnavailable(as) ? (
            <UnavailablePanel title="AdSense revenue" reason={as.reason} />
          ) : as ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Estimated earnings" value={`${as.currency === 'USD' ? '$' : ''}${as.totals.earnings.toFixed(2)}`} icon={TrendingUp} hint={`account ${as.account}`} />
                <StatCard label="Ad impressions" value={fmtNumber(as.totals.impressions)} icon={MonitorSmartphone} hint={`last ${as.days} days`} />
                <StatCard label="Clicks" value={fmtNumber(as.totals.clicks)} icon={MousePointerClick} hint={as.totals.ctr != null ? `CTR ${(as.totals.ctr * 100).toFixed(2)}%` : undefined} />
                <StatCard label="Page RPM" value={as.totals.rpm != null ? as.totals.rpm.toFixed(2) : '—'} icon={LineChartIcon} hint={`currency ${as.currency}`} />
              </div>
              <Card>
                <CardHeader><CardTitle className="text-[15px] font-extrabold">Daily estimated earnings</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={as.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke={chartGrid} vertical={false} />
                        <XAxis dataKey="date" tick={chartTick} tickLine={false} axisLine={false} tickFormatter={(v: string) => v.slice(5)} />
                        <YAxis tick={chartTick} tickLine={false} axisLine={false} width={48} />
                        <Tooltip formatter={(v) => [Number(v).toFixed(2), 'earnings']} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                        <Bar dataKey="earnings" fill={CHART_COLORS.warning} radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </TabsContent>

        {/* ------------------------- Search Console ------------------------- */}
        <TabsContent value="search" className="mt-4 space-y-4">
          <div className="flex justify-end gap-3">
            <LiveStamp source="POST /api/admin/seo (gsc-refresh)" lastUpdated={gscUpdated} refreshing={gscBusy} />
            <Button size="sm" variant="outline" onClick={() => refreshSearchConsole(true)}>
              <SearchIcon className="mr-1.5 h-3.5 w-3.5" /> Refresh now
            </Button>
          </div>
          {!gscSnap ? (
            <div className="space-y-3">
              <Skeleton className="h-32 w-full" />
              <p className="text-center text-[12.5px] text-muted-foreground">Click “Refresh now” to pull a live Search Console snapshot.</p>
            </div>
          ) : !gscSnap.available ? (
            <UnavailablePanel title="Search Console" reason={gscSnap.reason ?? 'Search Console is not configured.'} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {Object.entries(gscSnap.ranges ?? {}).map(([label, r]) => (
                <Card key={label}>
                  <CardHeader>
                    <CardTitle className="text-[13px] font-extrabold uppercase tracking-wide">{label}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-[13px]">
                    <div className="flex justify-between"><span className="text-muted-foreground">Clicks</span><span className="tabular font-bold">{fmtNumber(r.clicks)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Impressions</span><span className="tabular font-bold">{fmtNumber(r.impressions)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">CTR</span><span className="tabular font-bold">{r.ctr}%</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Avg. position</span><span className="tabular font-bold">{r.position ?? '—'}</span></div>
                  </CardContent>
                </Card>
              ))}
              {gscSnap.topPages && gscSnap.topPages.length > 0 && (
                <Card className="md:col-span-3">
                  <CardHeader><CardTitle className="text-[15px] font-extrabold">Top pages (28d clicks)</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5">
                    {gscSnap.topPages.slice(0, 8).map((p) => (
                      <div key={p.url} className="flex items-center gap-2 text-[12.5px]">
                        <span className="truncate font-mono text-[11.5px]">{p.url}</span>
                        <span className="ml-auto whitespace-nowrap tabular font-bold">{fmtNumber(p.clicks)} clicks</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
