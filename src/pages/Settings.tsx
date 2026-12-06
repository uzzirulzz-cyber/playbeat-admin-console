import { useState } from 'react'
import { toast } from 'sonner'
import {
  DatabaseBackup, Fingerprint, History, Loader2, LockKeyhole, Save,
  SlidersHorizontal, UserCog,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, StatCard, LiveStamp } from '@/components/shared'
import {
  changeAdminPassword, createBackup, fmtDate, fmtNumber, getAdminProfile,
  getAuditLogs, getBackups, getCmsSettings, getOauthConfig, getSystemHealth,
  getTrackingConfig, updateAdminProfile, updateCmsSettings, updateTrackingConfig,
  useEndpoint, type AuditEntry,
} from '@/lib/api'
import { useAuth } from '@/lib/auth'

export default function Settings() {
  const { user } = useAuth()
  const profile = useEndpoint(getAdminProfile, { refreshMs: 0 })
  const health = useEndpoint(getSystemHealth, { refreshMs: 60000 })
  const audit = useEndpoint(() => getAuditLogs({ limit: 50 }), { refreshMs: 120000 })
  const backups = useEndpoint(getBackups, { refreshMs: 300000 })
  const tracking = useEndpoint(getTrackingConfig, { refreshMs: 0 })
  const oauth = useEndpoint(getOauthConfig, { refreshMs: 0 })
  const cms = useEndpoint(getCmsSettings, { refreshMs: 0 })

  const h = health.data?.health
  const p = (profile.data?.profile ?? {}) as Record<string, unknown>

  const [name, setName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwBusy, setPwBusy] = useState(false)
  const [backupBusy, setBackupBusy] = useState(false)

  const t = (tracking.data?.config ?? {}) as Record<string, unknown>

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Settings" description="Your console account, platform identity, tracking integrations and system operations — all backed by the live API.">
        <LiveStamp source="GET /api/admin/profile" lastUpdated={profile.lastUpdated} refreshing={profile.refreshing} onRefresh={profile.refresh} />
      </PageHeader>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
                  <UserCog className="h-4 w-4 text-primary" /> Console identity
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {profile.loading && !profile.data ? (
                  <Skeleton className="h-32 w-full" />
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-[16px] font-extrabold text-primary">
                        {(String(p.name ?? user?.name ?? 'PB').slice(0, 2)).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[14px] font-bold">{String(p.name ?? user?.name ?? '—')}</p>
                        <p className="text-[12.5px] text-muted-foreground">{String(p.email ?? user?.email ?? '—')}</p>
                        <Badge variant="secondary" className="mt-1 text-[10px] capitalize">
                          {String(p.role ?? user?.role ?? 'admin')}{user?.authority ? ` · ${user.authority}` : ''}
                        </Badge>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Display name</Label>
                      <Input
                        value={name || String(p.name ?? '')}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                      <MetaField label="Department" value={String(p.department ?? '—')} />
                      <MetaField label="Staff ID" value={String(p.staffId ?? '—')} />
                      <MetaField label="Last login" value={p.lastLoginAt ? fmtDate(String(p.lastLoginAt)) : '—'} />
                      <MetaField label="Sign-in method" value={String(p.provider ?? 'password')} />
                    </div>
                    <Button
                      disabled={savingProfile}
                      onClick={async () => {
                        setSavingProfile(true)
                        try {
                          await updateAdminProfile({ name: name || String(p.name ?? '') })
                          toast.success('Profile updated.')
                          profile.refresh()
                        } catch (err) {
                          toast.error((err as Error).message)
                        } finally {
                          setSavingProfile(false)
                        }
                      }}
                    >
                      {savingProfile ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Save profile
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
                  <LockKeyhole className="h-4 w-4 text-primary" /> Password
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label>Current password</Label>
                  <Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label>New password (8+ characters)</Label>
                  <Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label>Confirm new password</Label>
                  <Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
                </div>
                <Button
                  disabled={pwBusy}
                  onClick={async () => {
                    if (pw.next.length < 8) return toast.error('New password must be at least 8 characters.')
                    if (pw.next !== pw.confirm) return toast.error('Passwords do not match.')
                    setPwBusy(true)
                    try {
                      const res = await changeAdminPassword({ currentPassword: pw.current, newPassword: pw.next })
                      toast.success(res.message || 'Password changed.')
                      setPw({ current: '', next: '', confirm: '' })
                    } catch (err) {
                      toast.error((err as Error).message)
                    } finally {
                      setPwBusy(false)
                    }
                  }}
                >
                  {pwBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Change password
                </Button>
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  Super-administrator password changes are stored as a bcrypt hash override in the admin profile and
                  take effect immediately on every console session.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
                <History className="h-4 w-4 text-primary" /> Audit log
              </CardTitle>
              <p className="text-[12px] text-muted-foreground">Latest 50 administrative actions recorded by the API.</p>
            </CardHeader>
            <CardContent>
              {(audit.data?.logs ?? []).length === 0 && audit.loading ? (
                <Skeleton className="h-40 w-full" />
              ) : (audit.data?.logs ?? []).length === 0 ? (
                <p className="text-[13px] text-muted-foreground">No audit entries yet.</p>
              ) : (
                <div className="max-h-[420px] overflow-y-auto">
                  <table className="w-full text-[12.5px]">
                    <tbody>
                      {(audit.data?.logs ?? []).map((e: AuditEntry, i) => (
                        <tr key={e._id ?? e.id ?? i} className="border-b">
                          <td className="py-2 pr-3 font-mono text-[11px] text-muted-foreground">{fmtDate(e.at)}</td>
                          <td className="py-2 pr-3 font-bold">{e.action}</td>
                          <td className="max-w-[220px] truncate py-2 pr-3 text-muted-foreground">
                            {typeof e.actor === 'string' ? e.actor : e.actor?.email ?? 'system'}
                            {e.detail ? ` — ${e.detail}` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
                <SlidersHorizontal className="h-4 w-4 text-primary" /> Tracking tags (GA4 / GTM / AdSense / Google Ads)
              </CardTitle>
              <p className="text-[12px] text-muted-foreground">
                Public tag IDs served to the storefront. Values marked “env” are managed in Vercel environment
                variables and cannot be changed here.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {tracking.loading && !tracking.data ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TagField
                      label="GA4 measurement ID"
                      value={String(t.ga4MeasurementId ?? '')}
                      source={String((tracking.data?.source as Record<string, string> | undefined)?.ga4MeasurementId ?? 'db')}
                      onSave={(v) => saveTracking({ ga4MeasurementId: v }, tracking.refresh)}
                    />
                    <TagField
                      label="GTM container ID"
                      value={String(t.gtmContainerId ?? '')}
                      source={String((tracking.data?.source as Record<string, string> | undefined)?.gtmContainerId ?? 'db')}
                      onSave={(v) => saveTracking({ gtmContainerId: v }, tracking.refresh)}
                    />
                    <TagField
                      label="AdSense client ID"
                      value={String(t.adsenseClientId ?? '')}
                      source={String((tracking.data?.source as Record<string, string> | undefined)?.adsenseClientId ?? 'db')}
                      onSave={(v) => saveTracking({ adsenseClientId: v }, tracking.refresh)}
                    />
                    <TagField
                      label="Google Ads conversion ID"
                      value={String(t.googleAdsConversionId ?? '')}
                      source={String((tracking.data?.source as Record<string, string> | undefined)?.googleAdsConversionId ?? 'db')}
                      onSave={(v) => saveTracking({ googleAdsConversionId: v }, tracking.refresh)}
                    />
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                    Server-side GA4/AdSense reporting (Analytics page) uses the service-account configured via
                    GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY, with the property set through
                    GA4_PROPERTY_ID and the AdSense account through ADSENSE_ACCOUNT_ID.
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-[15px] font-extrabold">Social OAuth</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {oauth.loading && !oauth.data ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                Object.entries((oauth.data?.status ?? {}) as Record<string, unknown>)
                  .filter(([, v]) => typeof v === 'boolean' || typeof v === 'string')
                  .map(([k, v]) => (
                    <div key={k} className="rounded-lg border p-3 text-[12.5px]">
                      <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{k}</p>
                      <p className="mt-1 font-bold">{typeof v === 'boolean' ? (v ? 'configured' : 'not set') : String(v)}</p>
                    </div>
                  ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Database" value={h?.database?.connected ? 'online' : 'unreachable'} icon={Fingerprint} hint={h?.database?.latencyMs != null ? `${h?.database?.latencyMs} ms` : undefined} />
            <StatCard label="Collections counted" value={fmtNumber(h?.counts?.products)} icon={DatabaseBackup} hint="products" />
            <StatCard label="Restore points" value={fmtNumber(h?.counts?.backups)} icon={DatabaseBackup} hint="snapshots stored" />
            <StatCard label="Uptime" value={h?.uptimeSeconds ? `${Math.floor(h.uptimeSeconds / 3600)}h` : '—'} icon={History} hint="API process" />
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-[15px] font-extrabold">Backups</CardTitle>
              <Button
                size="sm"
                disabled={backupBusy}
                onClick={async () => {
                  setBackupBusy(true)
                  try {
                    await createBackup()
                    toast.success('Restore point created.')
                    backups.refresh()
                  } catch (err) {
                    toast.error((err as Error).message)
                  } finally {
                    setBackupBusy(false)
                  }
                }}
              >
                {backupBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create restore point
              </Button>
            </CardHeader>
            <CardContent>
              {(backups.data?.backups ?? []).length === 0 && backups.loading ? (
                <Skeleton className="h-24 w-full" />
              ) : (backups.data?.backups ?? []).length === 0 ? (
                <p className="text-[13px] text-muted-foreground">No restore points yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {(backups.data?.backups ?? []).slice(0, 8).map((b, i) => (
                    <li key={String((b as Record<string, unknown>)._id ?? i)} className="flex items-center justify-between rounded-lg border px-3 py-2 text-[12.5px]">
                      <span className="font-bold">{String((b as Record<string, unknown>).label ?? (b as Record<string, unknown>).id ?? 'snapshot')}</span>
                      <span className="text-muted-foreground">{fmtDate(String((b as Record<string, unknown>).createdAt ?? ''))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {cms.data?.settings && (
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="text-[15px] font-extrabold">Site identity (CMS)</CardTitle>
                <LiveStamp source="GET /api/admin/cms/settings" lastUpdated={cms.lastUpdated} />
              </CardHeader>
              <CardContent className="space-y-3">
                <CmsField
                  label="Store name"
                  value={String((cms.data.settings as Record<string, Record<string, unknown>>).branding?.storeName ?? '')}
                  onSave={(v) => saveCms({ branding: { storeName: v } }, cms.refresh)}
                />
                <CmsField
                  label="Support email"
                  value={String((cms.data.settings as Record<string, Record<string, unknown>>).branding?.supportEmail ?? '')}
                  onSave={(v) => saveCms({ branding: { supportEmail: v } }, cms.refresh)}
                />
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

async function saveTracking(patch: Record<string, unknown>, refresh: () => void) {
  try {
    await updateTrackingConfig(patch)
    toast.success('Tracking configuration saved.')
    refresh()
  } catch (err) {
    toast.error((err as Error).message)
  }
}

async function saveCms(patch: Record<string, unknown>, refresh: () => void) {
  try {
    await updateCmsSettings(patch)
    toast.success('Site settings saved.')
    refresh()
  } catch (err) {
    toast.error((err as Error).message)
  }
}

function MetaField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-2.5">
      <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="truncate font-semibold">{value}</p>
    </div>
  )
}

function TagField({ label, value, source, onSave }: { label: string; value: string; source: string; onSave: (v: string) => void }) {
  const [v, setV] = useState<string | null>(null)
  const locked = source === 'env'
  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <Label className="text-[12px]">{label}</Label>
        <Badge variant="outline" className="text-[9.5px] uppercase">{source}</Badge>
      </div>
      <div className="mt-2 flex gap-2">
        <Input value={v ?? value} onChange={(e) => setV(e.target.value)} disabled={locked} className="font-mono text-[12px]" />
        <Button size="sm" variant="outline" disabled={locked || v === null} onClick={() => { onSave(v ?? value); setV(null) }}>
          Save
        </Button>
      </div>
    </div>
  )
}

function CmsField({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState<string | null>(null)
  return (
    <div>
      <Label className="text-[12px]">{label}</Label>
      <div className="mt-1.5 flex gap-2">
        <Input value={v ?? value} onChange={(e) => setV(e.target.value)} />
        <Button size="sm" variant="outline" disabled={v === null} onClick={() => { onSave(v ?? value); setV(null) }}>
          Save
        </Button>
      </div>
    </div>
  )
}
