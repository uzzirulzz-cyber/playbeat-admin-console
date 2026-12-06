import { useState } from 'react'
import { toast } from 'sonner'
import {
  CreditCard, Undo2, Wallet, Webhook, Loader2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, StatCard, StatusBadge, LiveStamp, EmptyState, CHART_COLORS, chartGrid, chartTick } from '@/components/shared'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  createGatewayRefund, fmtDate, fmtMoney, fmtNumber, getGatewayConfig,
  getGatewayLogs, getGatewayRefunds, getRevenueChart, useEndpoint,
} from '@/lib/api'

function maskKey(v?: string | null): string {
  if (!v) return '—'
  if (v.length <= 8) return '••••'
  return `${v.slice(0, 4)}••••${v.slice(-4)}`
}

export default function Billing() {
  const config = useEndpoint(getGatewayConfig, { refreshMs: 120000 })
  const logs = useEndpoint(getGatewayLogs, { refreshMs: 60000 })
  const refunds = useEndpoint(getGatewayRefunds, { refreshMs: 120000 })
  const revenue = useEndpoint(() => getRevenueChart(30), { refreshMs: 300000 })

  const [refundOrder, setRefundOrder] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [busy, setBusy] = useState(false)

  const cfg = config.data
  const currency = 'PKR'
  const series = (revenue.data?.series ?? []).map((p) => ({
    ...p,
    label: new Date(p.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  }))

  async function submitRefund() {
    if (!refundOrder.trim()) {
      toast.error('Enter the order number to refund.')
      return
    }
    setBusy(true)
    try {
      const res = await createGatewayRefund({
        orderNumber: refundOrder.trim(),
        amount: refundAmount ? Number(refundAmount) : undefined,
        reasonCode: 'CUSTOMER_REQUEST',
      })
      toast.success(res.message || 'Refund submitted.')
      setRefundOrder('')
      setRefundAmount('')
      refunds.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader
        title="Billing & Payments"
        description="Live Rapid Gateway rail — configured credentials, webhook deliveries, settlement revenue and refunds. Payment states are gateway-owned; this panel never edits them."
      >
        <LiveStamp source="GET /api/admin/gateway-config" lastUpdated={config.lastUpdated} refreshing={config.refreshing} onRefresh={config.refresh} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Gateway status"
          value={config.loading && !cfg ? '…' : cfg?.configured ? `LIVE · ${cfg.mode ?? 'live'}` : 'not configured'}
          icon={CreditCard}
          hint={cfg?.configured ? `methods: ${(cfg.methods ?? []).join(', ') || 'default'}` : cfg?.reason ?? 'add keys in Settings → Payment gateway'}
        />
        <StatCard label="Revenue (30d)" value={fmtMoney(revenue.data?.totalRevenue, currency)} icon={Wallet} hint={`${fmtNumber(revenue.data?.totalOrders)} paid orders`} />
        <StatCard label="Webhook deliveries" value={fmtNumber(logs.data?.logs?.length)} icon={Webhook} hint="last 60 events" />
        <StatCard label="Refunds recorded" value={fmtNumber(refunds.data?.refunds?.length)} icon={Undo2} hint="gateway refund objects" />
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="text-[15px] font-extrabold">Settlement revenue</CardTitle>
            <p className="mt-1 text-[12px] font-semibold text-muted-foreground">Daily net order amount — same series the storefront reports.</p>
          </div>
          <LiveStamp source="/api/admin/revenue-chart" lastUpdated={revenue.lastUpdated} />
        </CardHeader>
        <CardContent>
          <div className="h-60">
            {revenue.loading && !series.length ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="bill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS.success} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={CHART_COLORS.success} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={chartGrid} vertical={false} />
                  <XAxis dataKey="label" tick={chartTick} tickLine={false} axisLine={false} interval={4} />
                  <YAxis tick={chartTick} tickLine={false} axisLine={false} width={58} tickFormatter={(v: number) => `${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                  <Tooltip formatter={(v) => [fmtMoney(Number(v), currency), 'Revenue']} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                  <Area type="monotone" dataKey="revenue" stroke={CHART_COLORS.success} strokeWidth={2} fill="url(#bill)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="logs">
        <TabsList>
          <TabsTrigger value="logs">Gateway logs</TabsTrigger>
          <TabsTrigger value="refunds">Refunds</TabsTrigger>
          <TabsTrigger value="new-refund">New refund</TabsTrigger>
        </TabsList>

        <TabsContent value="logs" className="mt-4">
          <Card>
            <CardContent className="pt-5">
              {logs.error ? (
                <EmptyState icon={Webhook} title="Gateway logs unavailable" body={logs.error} />
              ) : (logs.data?.logs ?? []).length === 0 ? (
                <EmptyState icon={Webhook} title="No gateway events yet" body="Rapid webhook deliveries appear here the moment customers pay." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-[13px]">
                    <thead>
                      <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                        <th className="py-2 pr-3 font-bold">Event</th>
                        <th className="py-2 pr-3 font-bold">Order</th>
                        <th className="py-2 pr-3 font-bold">Status</th>
                        <th className="py-2 pr-3 text-right font-bold">Amount</th>
                        <th className="py-2 text-right font-bold">Received</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(logs.data?.logs ?? []).map((l, i) => (
                        <tr key={l.id ?? i} className="border-b hover:bg-muted/40">
                          <td className="py-2.5 pr-3 font-semibold">{l.event ?? l.type ?? 'webhook'}</td>
                          <td className="py-2.5 pr-3 font-mono text-[12px]">{l.orderNumber ?? '—'}</td>
                          <td className="py-2.5 pr-3">{l.status ? <StatusBadge status={l.status} /> : '—'}</td>
                          <td className="py-2.5 pr-3 text-right tabular font-bold">{l.amount != null ? fmtMoney(l.amount, l.currency || currency) : '—'}</td>
                          <td className="py-2.5 text-right text-[11.5px] text-muted-foreground">{fmtDate(l.receivedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="refunds" className="mt-4">
          <Card>
            <CardContent className="pt-5">
              {refunds.error ? (
                <EmptyState icon={Undo2} title="Refund history unavailable" body={refunds.error} />
              ) : (refunds.data?.refunds ?? []).length === 0 ? (
                <EmptyState icon={Undo2} title="No refunds recorded" body="Refunds you submit are created on Rapid Gateway and tracked here." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-[13px]">
                    <thead>
                      <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                        <th className="py-2 pr-3 font-bold">Order</th>
                        <th className="py-2 pr-3 text-right font-bold">Amount</th>
                        <th className="py-2 pr-3 font-bold">Status</th>
                        <th className="py-2 text-right font-bold">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(refunds.data?.refunds ?? []).map((r, i) => (
                        <tr key={r.id ?? i} className="border-b hover:bg-muted/40">
                          <td className="py-2.5 pr-3 font-mono text-[12px] font-bold">{r.orderNumber ?? r.id}</td>
                          <td className="py-2.5 pr-3 text-right tabular font-bold">{fmtMoney(r.amount, r.currency || currency)}</td>
                          <td className="py-2.5 pr-3"><StatusBadge status={r.status ?? 'pending'} /></td>
                          <td className="py-2.5 text-right text-[11.5px] text-muted-foreground">{fmtDate(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="new-refund" className="mt-4">
          <Card>
            <CardContent className="max-w-md space-y-3 pt-5">
              <p className="text-[13px] font-semibold">Issue a Rapid Gateway refund</p>
              <input
                className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px]"
                placeholder="Order number (e.g. PB-1042)"
                value={refundOrder}
                onChange={(e) => setRefundOrder(e.target.value)}
              />
              <input
                className="w-full rounded-md border bg-transparent px-3 py-2 text-[13px]"
                placeholder={`Amount in ${currency} (blank = full refund)`}
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                inputMode="decimal"
              />
              <Button className="w-full" variant="destructive" disabled={busy} onClick={submitRefund}>
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Undo2 className="mr-2 h-4 w-4" />}
                Submit refund
              </Button>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                Refunds are executed server-side against Rapid Gateway with the stored secret key — no gateway
                credentials ever reach the browser. Amount defaults to the full order when left blank.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {cfg && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[15px] font-extrabold">Rail configuration (masked)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
            <MaskField label="Mode" value={cfg.mode ?? '—'} />
            <MaskField label="Public key" value={cfg.publicKeyMasked ?? maskKey(cfg.publicKey as string | undefined)} />
            <MaskField label="Secret key" value={cfg.configured ? 'configured (write-only)' : 'not set'} />
            <MaskField label="Webhook salt" value={cfg.webhookSecretConfigured ? 'configured' : 'not set'} />
            <MaskField label="Methods" value={(cfg.methods ?? []).join(', ') || '—'} />
            <MaskField label="Last status sync" value={cfg.lastSyncAt ? fmtDate(cfg.lastSyncAt) : '—'} />
            <MaskField label="Webhook URL" value="https://playbeat.digital/webhooks/rapid-gateway" />
            {cfg.reason ? <MaskField label="Note" value={cfg.reason} /> : null}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function MaskField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 truncate font-semibold">{value}</p>
    </div>
  )
}
