import { useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Percent, Tag, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader, StatCard, LiveStamp, EmptyState } from '@/components/shared'
import { createCoupon, deleteCoupon, fmtDate, getCoupons, useEndpoint, type Coupon } from '@/lib/api'

export default function PricingPlans() {
  const coupons = useEndpoint(getCoupons, { refreshMs: 120000 })
  const list = coupons.data?.coupons ?? []

  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ code: '', type: 'percent', value: '10', description: '' })

  async function submit() {
    const value = Number(form.value)
    if (!/^[A-Z0-9_-]{3,40}$/.test(form.code.toUpperCase())) {
      toast.error('Code must be 3–40 characters (A–Z, 0–9, dash, underscore).')
      return
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Enter a valid discount value.')
      return
    }
    if (form.type === 'percent' && value > 100) {
      toast.error('Percentage discounts cannot exceed 100%.')
      return
    }
    setBusy(true)
    try {
      const res = await createCoupon({
        code: form.code.toUpperCase(),
        type: form.type,
        value,
        description: form.description || undefined,
        active: true,
      })
      toast.success(res.message || `Coupon ${form.code.toUpperCase()} saved.`)
      setOpen(false)
      setForm({ code: '', type: 'percent', value: '10', description: '' })
      coupons.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(c: Coupon) {
    if (!window.confirm(`Delete coupon ${c.code}? Customers will no longer be able to apply it.`)) return
    try {
      await deleteCoupon(c.code)
      toast.success(`Coupon ${c.code} deleted.`)
      coupons.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const active = list.filter((c) => c.active).length

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Pricing & Promotions" description="Live discount coupons enforced by the store checkout — create, review usage and retire codes.">
        <LiveStamp source="GET /api/admin/coupons" lastUpdated={coupons.lastUpdated} refreshing={coupons.refreshing} onRefresh={coupons.refresh} />
        <Button size="sm" onClick={() => setOpen((v) => !v)}>
          {open ? 'Close' : <><Tag className="mr-1.5 h-3.5 w-3.5" /> New coupon</>}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Coupons" value={String(list.length)} icon={Tag} hint="all codes" />
        <StatCard label="Active" value={String(active)} icon={Percent} hint="redeemable at checkout" />
        <StatCard label="Redemptions" value={String(list.reduce((s, c) => s + (c.usedCount ?? 0), 0))} icon={Percent} hint="all-time uses" />
      </div>

      {open && (
        <Card>
          <CardContent className="grid grid-cols-1 gap-3 pt-5 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Code</Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="EID25" className="font-mono" />
            </div>
            <div className="space-y-1">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percent off</SelectItem>
                  <SelectItem value="fixed">Fixed amount</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Value</Label>
              <Input value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} inputMode="decimal" />
            </div>
            <div className="space-y-1">
              <Label>Description (optional)</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Eid promotion" />
            </div>
            <div className="sm:col-span-4">
              <Button disabled={busy} onClick={submit}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save coupon
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-5">
          {coupons.loading && list.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : list.length === 0 ? (
            <EmptyState icon={Tag} title="No coupons yet" body="Create the first discount code — it is enforced server-side at checkout." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13px]">
                <thead>
                  <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3 font-bold">Code</th>
                    <th className="py-2 pr-3 font-bold">Discount</th>
                    <th className="py-2 pr-3 font-bold">Status</th>
                    <th className="py-2 pr-3 text-right font-bold">Used</th>
                    <th className="py-2 pr-3 font-bold">Expires</th>
                    <th className="py-2 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.code} className="border-b hover:bg-muted/40">
                      <td className="py-2.5 pr-3">
                        <span className="font-mono font-bold">{c.code}</span>
                        {c.description ? <span className="block text-[11.5px] text-muted-foreground">{c.description}</span> : null}
                      </td>
                      <td className="py-2.5 pr-3 font-bold">
                        {c.type === 'percent' ? `${c.value}%` : `${c.value} off`}
                      </td>
                      <td className="py-2.5 pr-3">
                        {c.active ? <Badge className="bg-success/10 text-success text-[10px]">active</Badge> : <Badge variant="secondary" className="text-[10px]">disabled</Badge>}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular font-bold">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                      <td className="py-2.5 pr-3 text-[12px] text-muted-foreground">{c.expiresAt ? fmtDate(c.expiresAt, false) : 'no expiry'}</td>
                      <td className="py-2.5 text-right">
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => remove(c)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
