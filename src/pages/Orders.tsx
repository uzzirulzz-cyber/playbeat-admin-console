import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import {
  ChevronLeft, ChevronRight, Download, KeyRound, Loader2, PackageCheck,
  RotateCcw, Search, ShoppingCart, Undo2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PageHeader, StatCard, StatusBadge, LiveStamp, EmptyState } from '@/components/shared'
import {
  createGatewayRefund, fmtDate, fmtMoney, fmtNumber, getOrdersLog, getStats,
  updateOrderStatus, useEndpoint, type OrderRow,
} from '@/lib/api'
import { toCSV } from '@/lib/format'

const STATUS_FILTERS = ['all', 'pending', 'processing', 'shipped', 'delivered', 'completed', 'cancelled', 'refunded', 'payment_failed'] as const
const ADMIN_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const initialQ = new URLSearchParams(location.search).get('q') ?? ''

  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<string>('all')
  const [search, setSearch] = useState(initialQ)
  const [appliedSearch, setAppliedSearch] = useState(initialQ)
  const [includeTests, setIncludeTests] = useState(false)

  const log = useEndpoint(
    () => getOrdersLog({ page, limit: 25, status, search: appliedSearch || undefined, includeTests }),
    { refreshMs: 60000, deps: [page, status, appliedSearch, includeTests] },
  )
  const stats = useEndpoint(getStats, { refreshMs: 120000 })
  const currency = (stats.data?.stats?.currency as string) || 'PKR'

  const [selected, setSelected] = useState<OrderRow | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  // Apply "?q=" coming from the navbar search
  useEffect(() => {
    const q = params.get('q')
    if (q && q !== appliedSearch) {
      setSearch(q)
      setAppliedSearch(q)
      setPage(1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const orders = log.data?.orders ?? []
  const total = log.data?.total ?? 0
  const totalPages = log.data?.totalPages ?? 1

  const revenueShown = useMemo(() => orders.reduce((s, o) => (o.status === 'completed' ? s + o.totalAmount : s), 0), [orders])

  function applySearch(e: React.FormEvent) {
    e.preventDefault()
    setParams(search.trim() ? { q: search.trim() } : {})
    setAppliedSearch(search.trim())
    setPage(1)
  }

  async function changeStatus(order: OrderRow, next: string) {
    setActionBusy(true)
    try {
      const res = await updateOrderStatus(order.orderNumber, next)
      toast.success(res.message || `Order ${order.orderNumber} marked ${next}.`)
      log.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setActionBusy(false)
    }
  }

  async function refundOrder(order: OrderRow, amount: number | undefined, reasonCode: string, reasonNote: string) {
    setActionBusy(true)
    try {
      const res = await createGatewayRefund({ orderNumber: order.orderNumber, amount, reasonCode, reasonNote: reasonNote || undefined })
      toast.success(res.message || `Refund submitted for ${order.orderNumber}.`)
      setSelected(null)
      log.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setActionBusy(false)
    }
  }

  function exportCsv() {
    toCSV(
      orders.map((o) => ({
        orderNumber: o.orderNumber,
        date: o.createdAt,
        customer: o.customerName,
        email: o.customerEmail,
        amount: o.totalAmount,
        currency: o.currency,
        status: o.status,
        paymentMethod: o.paymentMethod ?? '',
        items: o.items.map((i) => `${i.name} x${i.quantity}`).join(' | '),
      })),
      `playbeat-orders-p${page}.csv`,
    )
  }

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Orders" description="Live order log from the store database — payments, fulfilment status and delivered license keys.">
        <LiveStamp source="GET /api/admin/orders-log" lastUpdated={log.lastUpdated} refreshing={log.refreshing} onRefresh={log.refresh} />
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!orders.length}>
          <Download className="mr-1.5 h-3.5 w-3.5" /> Export page
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Business orders (all time)" value={fmtNumber(stats.data?.stats?.totalOrders)} icon={ShoppingCart} hint="test orders excluded" />
        <StatCard label="Last 7 days" value={fmtNumber(stats.data?.stats?.recentOrders)} icon={PackageCheck} hint="new orders" />
        <StatCard label="Revenue on this page" value={fmtMoney(revenueShown, currency)} icon={RotateCcw} hint="completed rows only" />
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <form onSubmit={applySearch} className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order number, customer, email…"
                className="pl-9"
              />
            </form>
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1) }}>
              <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((s) => (
                  <SelectItem key={s} value={s}>{s === 'all' ? 'All statuses' : s.replace('_', ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={includeTests ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => { setIncludeTests((v) => !v); setPage(1) }}
            >
              {includeTests ? 'Test orders shown' : 'Include test orders'}
            </Button>
            {appliedSearch && (
              <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setAppliedSearch(''); setParams({}); setPage(1) }}>
                Clear search
              </Button>
            )}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13px]">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-bold">Order</th>
                  <th className="py-2 pr-3 font-bold">Customer</th>
                  <th className="py-2 pr-3 font-bold">Items</th>
                  <th className="py-2 pr-3 text-right font-bold">Amount</th>
                  <th className="py-2 pr-3 font-bold">Payment</th>
                  <th className="py-2 pr-3 font-bold">Status</th>
                  <th className="py-2 text-right font-bold">Placed</th>
                </tr>
              </thead>
              <tbody>
                {log.loading && orders.length === 0 ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}><td colSpan={7} className="py-2"><Skeleton className="h-9 w-full" /></td></tr>
                  ))
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <EmptyState icon={ShoppingCart} title="No orders match" body="Adjust the filters or clear the search. Test orders are hidden unless you include them." />
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr
                      key={o.id}
                      className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                      onClick={() => setSelected(o)}
                    >
                      <td className="py-2.5 pr-3 font-bold">
                        {o.orderNumber}
                        {o.isTest && <Badge variant="outline" className="ml-1.5 text-[9px]">test</Badge>}
                      </td>
                      <td className="max-w-[200px] py-2.5 pr-3">
                        <span className="block truncate font-semibold">{o.customerName}</span>
                        <span className="block truncate text-[11.5px] text-muted-foreground">{o.customerEmail}</span>
                      </td>
                      <td className="max-w-[220px] py-2.5 pr-3 text-[12px] text-muted-foreground">
                        <span className="block truncate">{o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</span>
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular font-bold">{fmtMoney(o.totalAmount, o.currency || currency)}</td>
                      <td className="py-2.5 pr-3 text-[12px] capitalize text-muted-foreground">{(o.paymentMethod ?? 'gateway').replace(/_/g, ' ')}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={o.status} /></td>
                      <td className="py-2.5 text-right text-[11.5px] text-muted-foreground">{fmtDate(o.createdAt, false)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between text-[12.5px]">
            <span className="text-muted-foreground">
              {fmtNumber(total)} orders · page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1 || log.refreshing} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="mr-1 h-3.5 w-3.5" /> Prev
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages || log.refreshing} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <OrderDetailDialog
        order={selected}
        busy={actionBusy}
        onClose={() => setSelected(null)}
        onStatus={changeStatus}
        onRefund={refundOrder}
      />
    </div>
  )
}

function OrderDetailDialog({
  order, busy, onClose, onStatus, onRefund,
}: {
  order: OrderRow | null
  busy: boolean
  onClose: () => void
  onStatus: (o: OrderRow, s: string) => void
  onRefund: (o: OrderRow, amount: number | undefined, code: string, note: string) => void
}) {
  const [refundOpen, setRefundOpen] = useState(false)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundCode, setRefundCode] = useState('CUSTOMER_REQUEST')
  const [refundNote, setRefundNote] = useState('')

  useEffect(() => {
    setRefundOpen(false)
    setRefundAmount('')
    setRefundNote('')
  }, [order])

  return (
    <Dialog open={Boolean(order)} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="max-w-lg">
        {order && (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                Order {order.orderNumber} <StatusBadge status={order.status} />
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 text-[13px]">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border bg-muted/20 p-3">
                <Field label="Customer" value={order.customerName} />
                <Field label="Email" value={order.customerEmail} />
                <Field label="Placed" value={fmtDate(order.createdAt)} />
                <Field label="Payment method" value={(order.paymentMethod ?? 'gateway').replace(/_/g, ' ')} />
                <Field label="Amount" value={fmtMoney(order.totalAmount, order.currency)} />
                <Field label="Fulfilment" value={order.status.replace(/_/g, ' ')} />
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Items</p>
                <ul className="space-y-1.5">
                  {order.items.map((i, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{i.name}</span>
                        {i.variantName && <span className="block text-[11.5px] text-muted-foreground">{i.variantName}</span>}
                      </span>
                      <span className="tabular whitespace-nowrap font-bold">×{i.quantity} · {fmtMoney(i.price, order.currency)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {(order.licenseKeysDelivered?.length || order.items.some((i) => i.licenseKeys?.length)) ? (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    <KeyRound className="h-3.5 w-3.5" /> Delivered license keys
                  </p>
                  <ul className="space-y-1 font-mono text-[11.5px]">
                    {[
                      ...(order.licenseKeysDelivered ?? []),
                      ...order.items.flatMap((i) => i.licenseKeys ?? []),
                    ].map((k, idx) => (
                      <li key={idx} className="truncate rounded bg-muted/50 px-2 py-1">{k}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2 pt-1">
                {ADMIN_STATUSES.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={order.status === s ? 'default' : 'outline'}
                    disabled={busy || order.status === s}
                    onClick={() => onStatus(order, s)}
                  >
                    {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                    Mark {s}
                  </Button>
                ))}
                <Button size="sm" variant="destructive" className="ml-auto" onClick={() => setRefundOpen((v) => !v)}>
                  <Undo2 className="mr-1.5 h-3.5 w-3.5" /> Gateway refund
                </Button>
              </div>

              {refundOpen && (
                <div className="space-y-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[11.5px]">Amount (blank = full)</Label>
                      <Input value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} placeholder={String(order.totalAmount)} inputMode="decimal" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11.5px]">Reason code</Label>
                      <Select value={refundCode} onValueChange={setRefundCode}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['CUSTOMER_REQUEST', 'OUT_OF_STOCK', 'DUPLICATE_ORDER', 'FRAUD', 'OTHER'].map((c) => (
                            <SelectItem key={c} value={c}>{c.replace(/_/g, ' ')}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11.5px]">Internal note (optional)</Label>
                    <Textarea rows={2} value={refundNote} onChange={(e) => setRefundNote(e.target.value)} />
                  </div>
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => onRefund(order, refundAmount ? Number(refundAmount) : undefined, refundCode, refundNote)}>
                    {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Undo2 className="mr-1.5 h-3.5 w-3.5" />}
                    Submit refund via Rapid Gateway
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate font-semibold capitalize">{value}</p>
    </div>
  )
}
