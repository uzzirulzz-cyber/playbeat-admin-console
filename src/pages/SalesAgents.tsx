import { useState } from 'react'
import { toast } from 'sonner'
import { Loader2, ShieldCheck, UserCog, UserPlus } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { PageHeader, StatCard, LiveStamp, EmptyState, PersonAvatar } from '@/components/shared'
import { createStaff, deleteStaff, fmtDate, getStaff, updateStaff, useEndpoint, type AdminUser } from '@/lib/api'
import { initials } from '@/lib/format'

const MODULES = ['products', 'inventory', 'orders', 'customers', 'support', 'coupons', 'cms', 'reviews', 'analytics', 'audit'] as const
const AUTHORITIES = ['admin', 'manager', 'supervisor'] as const

export default function Staff() {
  const staff = useEndpoint(getStaff, { refreshMs: 120000 })
  const list = staff.data?.staff ?? []
  const superAdmin = staff.data?.superAdmin

  const [createOpen, setCreateOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', department: '', authority: 'supervisor' })

  async function submitCreate() {
    if (!form.name.trim() || !form.email.trim() || form.password.length < 6) {
      toast.error('Name, email and a 6+ character password are required.')
      return
    }
    setBusy(true)
    try {
      const res = await createStaff({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        department: form.department.trim() || undefined,
        authority: form.authority,
        permissions: MODULES as unknown as string[],
      })
      toast.success(res.message || 'Staff account created.')
      setCreateOpen(false)
      setForm({ name: '', email: '', password: '', department: '', authority: 'supervisor' })
      staff.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive(member: AdminUser, active: boolean) {
    try {
      await updateStaff({ userId: member.id, active })
      toast.success(`${member.name} ${active ? 'reactivated' : 'deactivated'}.`)
      staff.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function setAuthority(member: AdminUser, authority: string) {
    try {
      await updateStaff({ userId: member.id, authority })
      toast.success(`${member.name} is now ${authority}.`)
      staff.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function remove(member: AdminUser) {
    if (!window.confirm(`Delete the staff account for ${member.email}? This cannot be undone.`)) return
    try {
      await deleteStaff(member.id)
      toast.success('Staff account removed.')
      staff.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Staff & Roles" description="Real console accounts managed in the store database. Permissions are enforced server-side on every admin route.">
        <LiveStamp source="GET /api/admin/staff" lastUpdated={staff.lastUpdated} refreshing={staff.refreshing} onRefresh={staff.refresh} />
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><UserPlus className="mr-1.5 h-3.5 w-3.5" /> Create staff account</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>New staff account</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Full name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ayesha Khan" />
              </div>
              <div className="space-y-1">
                <Label>Work email</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="ayesha@playbeat.digital" />
              </div>
              <div className="space-y-1">
                <Label>Temporary password (6+ chars)</Label>
                <Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Authority</Label>
                  <Select value={form.authority} onValueChange={(v) => setForm({ ...form, authority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {AUTHORITIES.map((a) => <SelectItem key={a} value={a} className="capitalize">{a}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Department</Label>
                  <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="Support" />
                </div>
              </div>
              <p className="text-[11.5px] text-muted-foreground">
                New accounts receive the default permission kit for their authority tier; refine it any time.
              </p>
              <Button className="w-full" disabled={busy} onClick={submitCreate}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create account
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Staff accounts" value={String(list.length)} icon={UserCog} hint="plus super administrator" />
        <StatCard label="Active" value={String(list.filter((s) => s.active).length)} icon={ShieldCheck} hint="able to sign in" />
        <StatCard label="Super admin" value={superAdmin ? '1' : '—'} icon={ShieldCheck} hint={superAdmin?.email ?? ''} />
      </div>

      <Card>
        <CardContent className="pt-5">
          {staff.loading && list.length === 0 ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : list.length === 0 ? (
            <EmptyState icon={UserCog} title="No staff accounts yet" body="Create the first staff account — it is stored in the users collection and enforced on every admin API route." />
          ) : (
            <ul className="divide-y">
              {list.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                  <PersonAvatar name={m.name} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[13.5px] font-bold">
                      {m.name}
                      <Badge className="text-[10px] capitalize" variant="secondary">{m.authority ?? 'supervisor'}</Badge>
                      {m.staffId && <span className="text-[10.5px] font-semibold text-muted-foreground">{m.staffId}</span>}
                    </p>
                    <p className="text-[12px] text-muted-foreground">
                      {m.email} · {m.department ?? 'no department'} · joined {fmtDate(m.createdAt, false)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {(m.permissions ?? []).map((p) => (
                        <span key={p} className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">{p}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Select value={m.authority ?? 'supervisor'} onValueChange={(v) => setAuthority(m, v)}>
                      <SelectTrigger className="h-8 w-[120px] text-[12px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {AUTHORITIES.map((a) => <SelectItem key={a} value={a} className="capitalize">{a}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-muted-foreground">Active</span>
                      <Switch checked={m.active !== false} onCheckedChange={(v) => toggleActive(m, v)} />
                    </div>
                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => remove(m)}>
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
              {superAdmin && (
                <li className="flex items-center gap-3 py-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-[11px] font-extrabold text-primary">
                    {initials('Super Admin')}
                  </div>
                  <div className="flex-1">
                    <p className="text-[13.5px] font-bold">PlayBeat Super Administrator</p>
                    <p className="text-[12px] text-muted-foreground">{superAdmin.email} · platform credentials · full authority</p>
                  </div>
                  <Badge className="text-[10px]">super_admin</Badge>
                </li>
              )}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
