import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Inbox, Mail, MailOpen, Send } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader, StatCard, StatusBadge, LiveStamp, EmptyState, PersonAvatar } from '@/components/shared'
import { fmtDate, getSupportMessages, updateSupportMessage, useEndpoint, type SupportMessage } from '@/lib/api'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
]

export default function Inquiries() {
  const support = useEndpoint(getSupportMessages, { refreshMs: 60000 })
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState<SupportMessage | null>(null)

  const messages = support.data?.messages ?? []
  const counts = support.data?.counts

  const filtered = useMemo(
    () => (filter === 'all' ? messages : messages.filter((m) => m.status === filter)),
    [messages, filter],
  )

  async function setStatus(message: SupportMessage, status: string) {
    const id = message._id ?? message.id
    if (!id) return
    try {
      await updateSupportMessage(String(id), status)
      toast.success(`Marked ${status}.`)
      support.refresh()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Inquiries" description="Contact-form messages and support tickets submitted on playbeat.digital — update status as your team works them.">
        <LiveStamp source="GET /api/admin/support-messages" lastUpdated={support.lastUpdated} refreshing={support.refreshing} onRefresh={support.refresh} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="New" value={String(counts?.new ?? 0)} icon={Inbox} hint="awaiting first reply" />
        <StatCard label="Pending" value={String(counts?.pending ?? 0)} icon={Send} hint="in progress" />
        <StatCard label="Resolved" value={String(counts?.resolved ?? 0)} icon={MailOpen} hint="closed threads" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardContent className="pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FILTERS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="text-[12px] text-muted-foreground">{filtered.length} shown</span>
            </div>

            <div className="mt-3 max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
              {support.loading && messages.length === 0 ? (
                Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
              ) : filtered.length === 0 ? (
                <EmptyState icon={Mail} title="No messages" body={filter === 'all' ? 'The inbox is empty.' : 'Nothing with this status.'} />
              ) : (
                filtered.map((m) => (
                  <button
                    key={m._id ?? m.id ?? m.email}
                    onClick={() => setSelected(m)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/40 ${selected && (selected._id ?? selected.id) === (m._id ?? m.id) ? 'border-primary/50 bg-primary/5' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <PersonAvatar name={m.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{m.subject || '(no subject)'}</span>
                      <StatusBadge status={m.status} />
                    </div>
                    <p className="mt-1.5 truncate pl-9 text-[12px] text-muted-foreground">
                      {m.name} · {m.email}
                    </p>
                    <p className="mt-0.5 truncate pl-9 text-[12px] text-muted-foreground/80">
                      {fmtDate(m.createdAt)}{m.message ? ` — ${m.message.slice(0, 60)}` : ''}
                    </p>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardContent className="pt-5">
            {selected ? (
              <div className="space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[16px] font-extrabold">{selected.subject || '(no subject)'}</h3>
                    <StatusBadge status={selected.status} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    From <span className="font-bold text-foreground">{selected.name}</span> &lt;{selected.email}&gt; · {fmtDate(selected.createdAt)}
                  </p>
                </div>

                <div className="whitespace-pre-wrap rounded-lg border bg-muted/20 p-4 text-[13px] leading-relaxed">
                  {selected.message || '(empty message)'}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-bold text-muted-foreground">Set status:</span>
                  {['new', 'pending', 'resolved'].map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={selected.status === s ? 'default' : 'outline'}
                      onClick={() => setStatus(selected, s)}
                    >
                      {s}
                    </Button>
                  ))}
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject ?? 'Your inquiry'} — PlayBeat Digital`)}`}
                    className="ml-auto"
                  >
                    <Button size="sm" variant="secondary"><Mail className="mr-1.5 h-3.5 w-3.5" /> Reply by email</Button>
                  </a>
                </div>

                {selected._id && (
                  <p className="text-[11px] text-muted-foreground">
                    Ticket ID <Badge variant="outline" className="font-mono text-[10px]">{String(selected._id).slice(-8)}</Badge> · stored in the store
                    database · status changes are audited.
                  </p>
                )}
              </div>
            ) : (
              <EmptyState icon={MailOpen} title="Select a message" body="Pick an inquiry on the left to read the full message and update its status." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
