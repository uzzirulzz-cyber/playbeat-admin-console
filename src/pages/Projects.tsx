import {
  Briefcase, FolderKanban, Globe2, Layers, ServerCrash,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, StatCard, StatusBadge, LiveStamp, EmptyState, UnavailablePanel } from '@/components/shared'
import {
  fmtDate, fmtNumber, getAssetPortfolio, getSalesAgentToken, getServicesPortfolio,
  getServiceRequestStats, getServiceRequests, getAssetLeads, useEndpoint, type InventoryAsset,
} from '@/lib/api'

const REQUEST_STATUS: Record<string, string> = {
  new: 'new',
  contacted: 'in-progress',
  requirements_review: 'review',
  proposal_draft: 'review',
  proposal_sent: 'in-progress',
  in_progress: 'in-progress',
  waiting_customer: 'pending',
  negotiation: 'in-progress',
  approved: 'active',
  completed: 'completed',
}

export default function Projects() {
  const requests = useEndpoint(getServiceRequests, { refreshMs: 120000 })
  const requestStats = useEndpoint(getServiceRequestStats, { refreshMs: 120000 })
  const portfolio = useEndpoint(getServicesPortfolio, { refreshMs: 300000 })
  const token = getSalesAgentToken()
  const assets = useEndpoint(getAssetPortfolio, { refreshMs: 600000 })
  const leads = useEndpoint(() => getAssetLeads(token), { refreshMs: 600000, enabled: Boolean(token) })

  const stats = requestStats.data?.stats
  const reqList = requests.data?.requests ?? []
  const assetList = (assets.data?.assets ?? []) as InventoryAsset[]

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader
        title="Projects & Assets"
        description="Client service requests from the storefront, the published services portfolio, and the playbeat-inventory asset catalog — each with its own live source."
      >
        <LiveStamp source="/api/admin/service-requests" lastUpdated={requests.lastUpdated} refreshing={requests.refreshing} onRefresh={requests.refresh} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Service requests" value={fmtNumber(stats?.total)} icon={Briefcase} hint="all-time submissions" />
        <StatCard label="Active pipeline" value={fmtNumber(stats?.active)} icon={FolderKanban} hint={`${fmtNumber(stats?.new)} new`} />
        <StatCard label="Completed" value={fmtNumber(stats?.completed)} icon={Layers} hint="delivered engagements" />
        <StatCard label="Asset catalog" value={assets.data?.available ? String(assetList.length) : '—'} icon={Globe2} hint="playbeat-inventory" />
      </div>

      <Tabs defaultValue="requests">
        <TabsList>
          <TabsTrigger value="requests">Service requests</TabsTrigger>
          <TabsTrigger value="portfolio">Services portfolio</TabsTrigger>
          <TabsTrigger value="assets">Asset inventory</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="mt-4">
          <Card>
            <CardContent className="pt-5">
              {requests.loading && reqList.length === 0 ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}
                </div>
              ) : reqList.length === 0 ? (
                <EmptyState icon={Briefcase} title="No service requests" body="Requests submitted from the storefront services page appear here." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-[13px]">
                    <thead>
                      <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                        <th className="py-2 pr-3 font-bold">Request</th>
                        <th className="py-2 pr-3 font-bold">Client</th>
                        <th className="py-2 pr-3 font-bold">Service</th>
                        <th className="py-2 pr-3 font-bold">Budget</th>
                        <th className="py-2 pr-3 font-bold">Status</th>
                        <th className="py-2 text-right font-bold">Received</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reqList.map((r) => (
                        <tr key={r._id} className="border-b hover:bg-muted/40">
                          <td className="py-2.5 pr-3 font-mono text-[12px] font-bold">{r.requestId ?? r._id.slice(-6)}</td>
                          <td className="max-w-[200px] py-2.5 pr-3">
                            <span className="block truncate font-semibold">{r.fullName ?? r.name ?? '—'}</span>
                            <span className="block truncate text-[11.5px] text-muted-foreground">{r.email ?? ''}</span>
                          </td>
                          <td className="max-w-[180px] truncate py-2.5 pr-3 text-[12px]">{r.service ?? r.serviceType ?? '—'}</td>
                          <td className="py-2.5 pr-3 text-[12px]">{r.budget ?? '—'}</td>
                          <td className="py-2.5 pr-3"><StatusBadge status={REQUEST_STATUS[r.status ?? 'new'] ?? r.status ?? 'new'} /></td>
                          <td className="py-2.5 text-right text-[11.5px] text-muted-foreground">{fmtDate(r.createdAt, false)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="portfolio" className="mt-4">
          <Card>
            <CardContent className="pt-5">
              {(portfolio.data?.portfolio ?? []).length === 0 && portfolio.loading ? (
                <Skeleton className="h-40 w-full" />
              ) : (portfolio.data?.portfolio ?? []).length === 0 ? (
                <EmptyState icon={Layers} title="Portfolio empty" body="Published service portfolio items appear here." />
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {(portfolio.data?.portfolio ?? []).map((p, i) => (
                    <div key={String(p._id ?? i)} className="rounded-lg border p-3.5">
                      <p className="text-[13.5px] font-bold">{String(p.title ?? p.name ?? 'Untitled')}</p>
                      <p className="mt-1 line-clamp-2 text-[12px] text-muted-foreground">{String(p.summary ?? p.description ?? '')}</p>
                      <div className="mt-2 flex items-center gap-2">
                        {p.category ? <Badge variant="outline" className="text-[10px]">{String(p.category)}</Badge> : null}
                        {p.active === false ? <Badge variant="secondary" className="text-[10px]">hidden</Badge> : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assets" className="mt-4 space-y-4">
          {!assets.data?.available && assets.error === null && !assets.loading ? (
            <UnavailablePanel title="playbeat-inventory" reason={assets.data?.reason ?? 'Sales-agent worker URL is not configured.'} />
          ) : assets.error ? (
            <UnavailablePanel title="playbeat-inventory" reason={assets.error} />
          ) : assets.loading && !assetList.length ? (
            <Skeleton className="h-48 w-full" />
          ) : (
            <>
              <Card>
                <CardContent className="pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[13px] font-bold">Asset catalog (for-sale portfolio)</p>
                    <LiveStamp source="sales-agent /api/projects" lastUpdated={assets.lastUpdated} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {assetList.map((a, i) => (
                      <div key={i} className="rounded-lg border p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13.5px] font-bold">{a.title}</p>
                          <Badge variant="outline" className="shrink-0 text-[9.5px] uppercase">{a.status ?? 'unverified'}</Badge>
                        </div>
                        <p className="mt-1 text-[12px] text-muted-foreground">{a.category}</p>
                        <div className="mt-2 flex items-center justify-between text-[12px]">
                          <span className="font-bold">{a.price ?? 'Offers invited'}</span>
                          {a.repo && <span className="font-mono text-[11px] text-muted-foreground">{a.repo}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[13px] font-bold">Buyer inquiries (sales CRM · Cloudflare D1)</p>
                    <LiveStamp source="sales-agent /api/admin/leads" lastUpdated={leads.lastUpdated} />
                  </div>
                  {!token ? (
                    <UnavailablePanel title="Sales CRM leads" reason="Set VITE_SALES_AGENT_TOKEN to the worker's ADMIN_TOKEN to read real buyer inquiries from the sales CRM." />
                  ) : leads.data?.available === false ? (
                    <UnavailablePanel title="Sales CRM leads" reason={leads.data.reason ?? 'Sales CRM unavailable.'} />
                  ) : (leads.data?.leads ?? []).length === 0 ? (
                    <EmptyState icon={ServerCrash} title="No buyer inquiries recorded" body="The for-sale catalog has no recorded buyer offers yet — new /inquiry submissions land here." />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-[13px]">
                        <thead>
                          <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                            <th className="py-2 pr-3 font-bold">Asset</th>
                            <th className="py-2 pr-3 font-bold">Buyer</th>
                            <th className="py-2 pr-3 font-bold">Budget</th>
                            <th className="py-2 pr-3 font-bold">Acquisition</th>
                            <th className="py-2 text-right font-bold">Received</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(leads.data?.leads ?? []).map((l) => (
                            <tr key={l.id} className="border-b hover:bg-muted/40">
                              <td className="py-2.5 pr-3 font-semibold">{l.asset ?? '—'}</td>
                              <td className="max-w-[220px] py-2.5 pr-3">
                                <span className="block truncate font-semibold">{l.buyer_name ?? '—'}</span>
                                <span className="block truncate text-[11.5px] text-muted-foreground">{l.email ?? ''}</span>
                              </td>
                              <td className="py-2.5 pr-3">{l.budget ?? '—'}</td>
                              <td className="py-2.5 pr-3 text-[12px] capitalize text-muted-foreground">{(l.acquisition_type ?? '—').replace(/_/g, ' ')}</td>
                              <td className="py-2.5 text-right text-[11.5px] text-muted-foreground">{fmtDate(l.created_at, false)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
