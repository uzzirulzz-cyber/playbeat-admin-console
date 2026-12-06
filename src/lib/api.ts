// Real API client for the PlayBeat Digital backend (izoko — playbeat.digital).
// Every value shown in the dashboard comes from these endpoints; nothing is
// mocked or estimated client-side. When a data source is unavailable, the
// response carries { available: false, reason } and the UI says so explicitly.
import { useCallback, useEffect, useRef, useState } from 'react'

export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ?? 'https://playbeat.digital'
).replace(/\/+$/, '')

export const SALES_AGENT_BASE = (
  import.meta.env.VITE_SALES_AGENT_URL ?? ''
).replace(/\/+$/, '')

const TOKEN_KEY = 'playbeat_admin_token'

export class ApiError extends Error {
  status: number
  code?: string
  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable */
  }
}

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined>) {
  const url = new URL(`${API_BASE}${path}`)
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }
  return url.toString()
}

async function parse<T>(res: Response): Promise<T> {
  let body: any = null
  try {
    body = await res.json()
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const message = body?.error || body?.message || `Request failed (${res.status})`
    throw new ApiError(res.status, message, body?.code)
  }
  return (body?.data !== undefined && body?.success === undefined ? body : body) as T
}

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; query?: Record<string, string | number | boolean | undefined> } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(30000),
    })
  } catch (e: any) {
    throw new ApiError(0, e?.name === 'TimeoutError' ? 'The server took too long to respond.' : `Cannot reach ${API_BASE} — check your connection.`, 'NETWORK')
  }
  return parse<T>(res)
}

// ---------------------------------------------------------------------------
// Types (subset of the backend payload shapes the dashboard renders)
// ---------------------------------------------------------------------------

export interface AdminSession {
  id?: string
  email: string
  name: string
  role: string
  authority?: 'admin' | 'manager' | 'supervisor'
  permissions?: string[]
  staffId?: string | null
  department?: string | null
}

export interface Unavailable {
  available: false
  reason: string
}

export function isUnavailable(x: unknown): x is Unavailable {
  return typeof x === 'object' && x !== null && (x as Unavailable).available === false
}

export interface Stats {
  totalProducts: number
  activeProducts: number
  totalOrders: number
  totalRevenue: number
  lowStock: number
  recentOrders: number
  totalUsers?: number
  testOrdersExcluded?: number
  statusCounts?: Record<string, number>
  paymentStatusCounts?: Record<string, number>
  currency?: string
  windowDays?: number
  netRevenue?: number
  grossRevenue?: number
  [k: string]: unknown
}

export interface OrderItem {
  name: string
  quantity: number
  price: number
  variantName?: string
  licenseKeys?: string[]
  placeholderKeysOmitted?: number
}

export interface OrderRow {
  id: string
  isTest: boolean
  orderNumber: string
  customerName: string
  customerEmail: string
  totalAmount: number
  currency: string
  status: string
  paymentMethod?: string
  paymentStatus?: string
  items: OrderItem[]
  licenseKeysDelivered?: string[]
  createdAt: string
  [k: string]: unknown
}

export interface OrdersLog {
  success: boolean
  page: number
  limit: number
  total: number
  totalPages: number
  orders: OrderRow[]
  customers?: { email: string; name: string; orderCount: number; lifetimeValue: number; lastOrderAt: string }[]
}

export interface RevenuePoint {
  date: string
  revenue: number
  orders: number
}

export interface RevenueChart {
  success: boolean
  days: number
  series: RevenuePoint[]
  totalRevenue: number
  totalOrders: number
  deltaPct: number | null
  avgDaily: number
  bestDay: RevenuePoint
  currency?: string
}

export interface TopProduct {
  name: string
  totalSold: number
  totalRevenue: number
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  active?: boolean
  createdAt?: string
  lastLoginAt?: string | null
  emailVerified?: boolean
  orderCount?: number
  lifetimeValue?: number
  staffId?: string | null
  department?: string | null
  authority?: string
  permissions?: string[]
  provider?: string
  [k: string]: unknown
}

export interface SystemHealth {
  database?: { connected?: boolean; latencyMs?: number; collections?: number; lastBackupAt?: string | null }
  counts?: { products?: number; orders?: number; users?: number; backups?: number; pendingOrders?: number; lowStock?: number }
  memory?: { heapUsedMb?: number; heapTotalMb?: number; rssMb?: number }
  uptimeSeconds?: number
  version?: string
  [k: string]: unknown
}

export interface LiveOverview {
  available: boolean
  reason?: string
  days?: number
  generatedAt?: string
  platform?: Record<string, unknown>
  metrics?: Record<string, number>
  series?: { date: string; [k: string]: unknown }[]
  top?: Record<string, unknown[]>
  sources?: Record<string, unknown>
  [k: string]: unknown
}

export interface FirstPartyAnalytics {
  days: number
  totalEvents: number
  pageViews: number
  uniqueVisitors: number
  productViews: number
  signups: number
  addToCart: number
  checkout: number
  paidOrders: number
  series: { date: string; views: number; sessions: number }[]
  topPages: { path: string; views: number }[]
  topProducts: { id?: string; name: string; views: number }[]
  devices: { device: string; count: number }[]
  referrers: { source: string; count: number }[]
  topSearches: { query: string; count: number }[]
}

export interface Ga4Report {
  available: true
  property: string
  days: number
  syncedAt: string
  totals: { activeUsers: number; sessions: number; screenPageViews: number; bounceRate: number | null; avgSessionSeconds: number | null; conversions?: number | null }
  series: { date: string; activeUsers: number; sessions: number; views: number }[]
  topPages: { path: string; views: number; activeUsers?: number }[]
  sources: { source: string; activeUsers: number; sessions?: number }[]
  devices: { device: string; activeUsers: number }[]
}

export interface AdSenseReport {
  available: true
  account: string
  days: number
  currency: string
  syncedAt: string
  totals: { earnings: number; impressions: number; clicks: number; ctr: number | null; rpm: number | null; pageViews?: number | null }
  series: { date: string; earnings: number; impressions: number; clicks: number }[]
  topUnits?: { unit: string; earnings: number; impressions: number }[]
}

export interface GscSnapshot {
  available: boolean
  reason?: string
  property?: string
  syncedAt?: string
  ranges?: Record<string, { clicks: number; impressions: number; ctr: number; position: number | null }>
  topPages?: { url: string; clicks: number; impressions: number; ctr: number; position: number }[]
}

export interface Product {
  id: string
  name: string
  slug?: string
  sku?: string
  category?: string
  price: number
  currency?: string
  digital?: boolean
  stock?: number | null
  image?: string
  active?: boolean
  rating?: number
  reviewCount?: number
  soldCount?: number
  plans?: { id: string; label: string; months?: number; price: number; originalPrice?: number; badge?: string }[]
  [k: string]: unknown
}

export interface SupportMessage {
  _id?: string
  id?: string
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'pending' | 'resolved'
  createdAt: string
  [k: string]: unknown
}

export interface ServiceRequest {
  _id: string
  requestId?: string
  name?: string
  fullName?: string
  businessName?: string
  email?: string
  service?: string
  serviceType?: string
  budget?: string
  details?: string
  status?: string
  createdAt: string
  [k: string]: unknown
}

export interface InventoryItem {
  id: string
  name: string
  slug?: string
  sku?: string
  category?: string
  image?: string | null
  stockMode: 'finite' | 'unlimited'
  stock: number | null
  lowStockThreshold: number
  lowStock: boolean
  outOfStock: boolean
}

export interface Coupon {
  id?: string
  code: string
  type: string
  value: number
  active: boolean
  usedCount: number
  usageLimit?: number | null
  expiresAt?: string | null
  createdAt?: string
  description?: string
  minSubtotal?: number
  [k: string]: unknown
}

export interface GatewayStatus {
  configured: boolean
  mode?: string
  publicKeyMasked?: string
  methods?: string[]
  lastSyncAt?: string | null
  reason?: string
  webhookSecretConfigured?: boolean
  [k: string]: unknown
}

export interface GatewayLog {
  id: string
  orderNumber?: string
  event?: string
  type?: string
  status?: string
  amount?: number
  currency?: string
  receivedAt?: string
  [k: string]: unknown
}

export interface GatewayRefund {
  id: string
  orderNumber?: string
  amount?: number
  currency?: string
  status?: string
  reason?: string
  createdAt?: string
  [k: string]: unknown
}

export interface InventoryAsset {
  title: string
  repo?: string
  url?: string
  price?: string
  category?: string
  status?: string
}

export interface AssetLead {
  id: string
  created_at: string
  asset?: string
  buyer_name?: string
  email?: string
  company?: string
  budget?: string
  acquisition_type?: string
  notes?: string
  status?: string
  source?: string
}

export interface AuditEntry {
  _id?: string
  id?: string
  at: string
  action: string
  actor?: { email?: string; name?: string } | string
  targetType?: string
  targetId?: string
  detail?: string
  [k: string]: unknown
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function adminLogin(identifier: string, password: string): Promise<{ token: string; admin: AdminSession }> {
  const body = identifier.includes('@')
    ? { email: identifier.trim(), password }
    : { username: identifier.trim(), password }
  const data = await api<{ success: boolean; token: string; admin: AdminSession }>('/api/auth/admin/login', { method: 'POST', body })
  if (!data.token) throw new ApiError(401, 'Login did not return a session token.')
  return { token: data.token, admin: data.admin }
}

export async function adminMe(): Promise<AdminSession | null> {
  try {
    const data = await api<{ success: boolean; admin?: AdminSession; token?: string }>('/api/auth/admin/me')
    if (data?.admin) return data.admin
    return null
  } catch {
    return null
  }
}

export async function adminLogout(): Promise<void> {
  try {
    await api('/api/auth/admin/logout', { method: 'POST' })
  } catch {
    /* best effort */
  }
}

export async function forgotPassword(email: string): Promise<{ success: boolean; message?: string }> {
  return api('/api/auth/forgot-password', { method: 'POST', body: { email } })
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export const getStats = () => api<{ success: boolean; stats: Stats }>('/api/admin/stats')
export const getSystemHealth = () => api<{ success: boolean; health: SystemHealth }>('/api/admin/system-health')
export const getRevenueChart = (days: number) => api<RevenueChart>('/api/admin/revenue-chart', { query: { days } })
export const getTopProducts = () => api<{ success: boolean; products: TopProduct[] }>('/api/admin/top-products')
export const getLiveDashboard = (days = 7) =>
  api<{ success: boolean; dashboard: LiveOverview | Unavailable }>('/api/admin/playbeat-live', { query: { days } })
export const getFirstPartyAnalytics = (days: number) =>
  api<{ success: boolean; analytics: FirstPartyAnalytics }>('/api/analytics/summary', { query: { days } })

// ---------------------------------------------------------------------------
// Orders + payments (Rapid Gateway)
// ---------------------------------------------------------------------------

export const getOrdersLog = (q: { page?: number; limit?: number; status?: string; search?: string; includeTests?: boolean } = {}) =>
  api<OrdersLog>('/api/admin/orders-log', {
    query: { page: q.page ?? 1, limit: q.limit ?? 25, status: q.status ?? 'all', search: q.search, includeTests: q.includeTests },
  })
export const getRecentOrders = () => api<{ success: boolean; orders: OrderRow[] }>('/api/admin/orders')
export const updateOrderStatus = (orderNumber: string, status: string, note?: string) =>
  api<{ success: boolean; message?: string }>('/api/admin/orders/status', { method: 'POST', body: { orderNumber, status, note } })
export const getGatewayConfig = () => api<GatewayStatus & { success: boolean }>('/api/admin/gateway-config')
export const getGatewayLogs = () => api<{ success: boolean; logs: GatewayLog[] }>('/api/admin/gateway-logs')
export const getGatewayRefunds = () => api<{ success: boolean; refunds: GatewayRefund[] }>('/api/admin/gateway-refunds')
export const createGatewayRefund = (body: { orderNumber: string; amount?: number; reasonCode?: string; reasonNote?: string }) =>
  api<{ success: boolean; message?: string }>('/api/admin/gateway-refund', { method: 'POST', body })

// ---------------------------------------------------------------------------
// Users & staff
// ---------------------------------------------------------------------------

export const getUsers = () => api<{ success: boolean; users: AdminUser[] }>('/api/admin/users')
export interface UsersOverview {
  users: { id: string; name: string; email: string; role: string; staffId: string | null; provider: string; createdAt: string }[]
}
export const getStaff = () =>
  api<{ success: boolean; staff: AdminUser[]; superAdmin?: { email: string; role: string } }>('/api/admin/staff')
export const createStaff = (body: { name: string; email: string; password: string; role?: string; authority?: string; department?: string; permissions?: string[] }) =>
  api<{ success: boolean; message?: string }>('/api/admin/staff/create', { method: 'POST', body })
export const updateStaff = (body: { userId: string; active?: boolean; authority?: string; department?: string; permissions?: string[] }) =>
  api<{ success: boolean; message?: string }>('/api/admin/staff/update', { method: 'POST', body })
export const deleteStaff = (userId: string) =>
  api<{ success: boolean; message?: string }>('/api/admin/staff/delete', { method: 'POST', body: { userId } })
export const promoteStaff = (userId: string, staffId: string) =>
  api<{ success: boolean }>('/api/admin/staff/promote', { method: 'POST', body: { userId, staffId } })
export const demoteStaff = (userId: string) =>
  api<{ success: boolean }>('/api/admin/staff/demote', { method: 'POST', body: { userId } })

// ---------------------------------------------------------------------------
// Catalog & inventory
// ---------------------------------------------------------------------------

export const getProducts = (q: { limit?: number; page?: number; search?: string; category?: string } = {}) =>
  api<{ success: boolean; count: number; total: number; page: number; totalPages: number; products: Product[] }>('/api/products', {
    query: { limit: q.limit ?? 60, page: q.page ?? 1, search: q.search, category: q.category },
  })
export const getAdminInventory = () =>
  api<{
    success: boolean
    items: InventoryItem[]
    summary: { finite: number; unlimited: number; lowStock: number; outOfStock: number }
    movements: { id: string; productName?: string; delta: number; reason?: string; actor?: string; at: string }[]
  }>('/api/admin/inventory')
export const getCategories = () => api<{ success: boolean; categories: { slug: string; label: string; enabled?: boolean }[] }>('/api/admin/categories')

// ---------------------------------------------------------------------------
// Support, service requests, portfolio
// ---------------------------------------------------------------------------

export const getSupportMessages = () =>
  api<{ success: boolean; messages: SupportMessage[]; counts: { new: number; pending: number; resolved: number } }>('/api/admin/support-messages')
export const updateSupportMessage = (id: string, status: string) =>
  api<{ success: boolean }>(`/api/admin/support-messages/${encodeURIComponent(id)}`, { method: 'PUT', body: { status } })
export const getServiceRequests = () =>
  api<{ success: boolean; requests: ServiceRequest[] }>('/api/admin/service-requests')
export const getServiceRequestStats = () =>
  api<{ success: boolean; stats: { total: number; new: number; active: number; completed: number; byStatus: Record<string, number> } }>('/api/admin/service-requests', {
    query: { stats: 1 },
  })
export const getServicesPortfolio = () => api<{ success: boolean; portfolio: Record<string, unknown>[] }>('/api/admin/services-portfolio')

// ---------------------------------------------------------------------------
// Coupons / promotions
// ---------------------------------------------------------------------------

export const getCoupons = () => api<{ success: boolean; coupons: Coupon[] }>('/api/admin/coupons')
export const createCoupon = (body: Record<string, unknown>) =>
  api<{ success: boolean; message?: string }>('/api/admin/coupons', { method: 'POST', body })
export const deleteCoupon = (code: string) => api<{ success: boolean }>('/api/admin/coupons/delete', { method: 'POST', body: { code } })

// ---------------------------------------------------------------------------
// Settings / system
// ---------------------------------------------------------------------------

export const getAdminProfile = () => api<{ success: boolean; profile: Record<string, unknown>; activity?: unknown[] }>('/api/admin/profile')
export const updateAdminProfile = (body: Record<string, unknown>) =>
  api<{ success: boolean; message?: string }>('/api/admin/profile', { method: 'PUT', body })
export const changeAdminPassword = (body: { currentPassword?: string; newPassword: string }) =>
  api<{ success: boolean; message?: string }>('/api/admin/profile/password', { method: 'POST', body })
export const getCmsSettings = () => api<{ success: boolean; settings: Record<string, unknown>; updatedAt: string | null }>('/api/admin/cms/settings')
export const updateCmsSettings = (body: Record<string, unknown>) =>
  api<{ success: boolean; message?: string }>('/api/admin/cms/settings', { method: 'PUT', body })
export const getTrackingConfig = () => api<{ success: boolean; config: Record<string, unknown>; source?: Record<string, string> }>('/api/admin/tracking-config')
export const updateTrackingConfig = (body: Record<string, unknown>) =>
  api<{ success: boolean; message?: string }>('/api/admin/tracking-config', { method: 'PUT', body })
export const getOauthConfig = () => api<{ success: boolean; status: Record<string, unknown>; audits?: unknown[] }>('/api/admin/oauth-config')
export const getAuditLogs = (q: { limit?: number; action?: string } = {}) =>
  api<{ success: boolean; logs: AuditEntry[] }>('/api/admin/audit-logs', { query: { limit: q.limit ?? 100, action: q.action } })
export const getBackups = () => api<{ success: boolean; backups: Record<string, unknown>[] }>('/api/admin/backup')
export const createBackup = (label?: string) =>
  api<{ success: boolean; message?: string }>('/api/admin/backup', { method: 'POST', body: { label } })

// ---------------------------------------------------------------------------
// Google integrations (GA4 / AdSense) — service-account backed, server-side
// ---------------------------------------------------------------------------

export const getGa4Report = (days = 28) =>
  api<{ success: boolean; ga4: Ga4Report | Unavailable }>('/api/admin/google/ga4', { query: { days } })
export const getAdSenseReport = (days = 28) =>
  api<{ success: boolean; adsense: AdSenseReport | Unavailable }>('/api/admin/google/adsense', { query: { days } })
export const refreshGsc = () =>
  api<{ success: boolean; gsc: GscSnapshot }>('/api/admin/seo', { method: 'POST', body: { action: 'gsc-refresh' } })
export const getGscSnapshotFromHistory = () =>
  api<{ success: boolean; gsc?: GscSnapshot }>('/api/admin/seo', { method: 'POST', body: { action: 'cwv-history' } })

// ---------------------------------------------------------------------------
// playbeat-inventory (asset portfolio + sales CRM via the sales-agent worker)
// ---------------------------------------------------------------------------

export async function getAssetPortfolio(): Promise<{ available: boolean; reason?: string; assets: InventoryAsset[] }> {
  if (!SALES_AGENT_BASE) return { available: false, reason: 'Sales-agent worker URL is not configured (VITE_SALES_AGENT_URL).', assets: [] }
  try {
    const data = await fetch(`${SALES_AGENT_BASE}/api/projects`, { signal: AbortSignal.timeout(15000) })
    const body: any = await data.json().catch(() => null)
    if (!data.ok || !body?.projects) return { available: false, reason: `Sales-agent responded ${data.status}.`, assets: [] }
    return { available: true, assets: body.projects as InventoryAsset[] }
  } catch {
    return { available: false, reason: 'Sales-agent worker is unreachable.', assets: [] }
  }
}

export async function getAssetLeads(token: string): Promise<{ available: boolean; reason?: string; leads: AssetLead[] }> {
  if (!SALES_AGENT_BASE) return { available: false, reason: 'Sales-agent worker URL is not configured (VITE_SALES_AGENT_URL).', leads: [] }
  try {
    const res = await fetch(`${SALES_AGENT_BASE}/api/admin/leads`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    })
    const body: any = await res.json().catch(() => null)
    if (res.status === 401) return { available: false, reason: 'Sales CRM rejected the admin token — set the worker ADMIN_TOKEN as VITE_SALES_AGENT_TOKEN.', leads: [] }
    if (!res.ok || !body?.leads) return { available: false, reason: `Sales CRM responded ${res.status}.`, leads: [] }
    return { available: true, leads: body.leads as AssetLead[] }
  } catch {
    return { available: false, reason: 'Sales CRM (Cloudflare D1) is unreachable.', leads: [] }
  }
}

export function getSalesAgentToken(): string {
  return import.meta.env.VITE_SALES_AGENT_TOKEN ?? ''
}

// ---------------------------------------------------------------------------
// Live-data hooks — polling, visibility-aware, provenance-aware
// ---------------------------------------------------------------------------

export interface EndpointState<T> {
  data: T | null
  error: string | null
  status: number | null
  loading: boolean
  refreshing: boolean
  lastUpdated: number | null
  refresh: () => void
}

export function useEndpoint<T>(
  fetcher: () => Promise<T>,
  opts: { refreshMs?: number; enabled?: boolean; deps?: unknown[] } = {},
): EndpointState<T> {
  const { refreshMs = 60000, enabled = true } = opts
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<number | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<number | null>(null)
  const inFlight = useRef(false)

  const run = useCallback(async (isRefresh: boolean) => {
    if (inFlight.current) return
    inFlight.current = true
    if (isRefresh) setRefreshing(true)
    try {
      const result = await fetcherRef.current()
      setData(result)
      setError(null)
      setStatus(200)
      setLastUpdated(Date.now())
    } catch (e: unknown) {
      const err = e as ApiError
      setError(err?.message || 'Request failed')
      setStatus(err?.status ?? 0)
    } finally {
      inFlight.current = false
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    setLoading(true)
    void run(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...(opts.deps ?? [])])

  useEffect(() => {
    if (!enabled || !refreshMs) return
    let timer: number | undefined
    const tick = () => {
      if (document.visibilityState === 'visible') void run(true)
    }
    timer = window.setInterval(tick, refreshMs)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void run(true)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      if (timer) window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, refreshMs, ...(opts.deps ?? [])])

  const refresh = useCallback(() => void run(true), [run])
  return { data, error, status, loading, refreshing, lastUpdated, refresh }
}

export function fmtMoney(value: number | null | undefined, currency = 'PKR'): string {
  const n = Number(value ?? 0)
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n)
}

export function fmtNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat('en-US').format(Number(value ?? 0))
}

export function fmtDate(value: string | number | Date | null | undefined, withTime = true): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function timeAgo(ts: number | null): string {
  if (!ts) return 'never'
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000))
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  return `${h}h ago`
}
