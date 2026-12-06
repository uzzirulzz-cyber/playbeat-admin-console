import { useEffect, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { Download, Package, Search, TriangleAlert, Warehouse } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, StatCard, LiveStamp, EmptyState } from '@/components/shared'
import {
  fmtMoney, fmtNumber, getAdminInventory, getProducts, getStats, useEndpoint,
  type InventoryItem,
} from '@/lib/api'
import { toCSV } from '@/lib/format'

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const initialQ = new URLSearchParams(location.search).get('q') ?? ''

  const [search, setSearch] = useState(initialQ)
  const [applied, setApplied] = useState(initialQ)

  const products = useEndpoint(() => getProducts({ limit: 60, search: applied || undefined }), { refreshMs: 120000, deps: [applied] })
  const inventory = useEndpoint(getAdminInventory, { refreshMs: 120000 })
  const stats = useEndpoint(getStats, { refreshMs: 120000 })
  const currency = (stats.data?.stats?.currency as string) || 'PKR'

  const items = (inventory.data?.items ?? []) as InventoryItem[]
  const summary = inventory.data?.summary as { finite: number; unlimited: number; lowStock: number; outOfStock: number } | undefined

  const list = products.data?.products ?? []
  const categories = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of list) {
      const c = p.category || 'Other'
      m.set(c, (m.get(c) ?? 0) + 1)
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
  }, [list])

  useEffect(() => {
    const q = params.get('q')
    if (q && q !== applied) {
      setSearch(q)
      setApplied(q)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Catalog" description="The live product catalog served by the storefront API, plus real stock positions from the inventory ledger.">
        <LiveStamp source="GET /api/products + /api/admin/inventory" lastUpdated={products.lastUpdated} refreshing={products.refreshing} onRefresh={products.refresh} />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active products" value={fmtNumber(stats.data?.stats?.activeProducts)} icon={Package} hint={`of ${fmtNumber(stats.data?.stats?.totalProducts)} total`} />
        <StatCard label="Stock-tracked" value={fmtNumber(summary?.finite)} icon={Warehouse} hint={`${fmtNumber(summary?.unlimited)} unlimited (digital)`} />
        <StatCard label="Low stock" value={fmtNumber(summary?.lowStock)} icon={TriangleAlert} hint="at or below threshold" />
        <StatCard label="Out of stock" value={fmtNumber(summary?.outOfStock)} icon={TriangleAlert} hint="needs restock or disable" />
      </div>

      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products">Products ({fmtNumber(products.data?.total ?? list.length)})</TabsTrigger>
          <TabsTrigger value="stock">Stock ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-4 space-y-4">
          <Card>
            <CardContent className="pt-5">
              <form
                onSubmit={(e) => { e.preventDefault(); setParams(search.trim() ? { q: search.trim() } : {}); setApplied(search.trim()) }}
                className="relative max-w-md"
              >
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" className="pl-9" />
              </form>

              {categories.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {categories.map(([c, n]) => (
                    <button
                      key={c}
                      onClick={() => { setSearch(c); setApplied(c); setParams({ q: c }) }}
                      className="rounded-full border px-2.5 py-1 text-[11px] font-bold text-muted-foreground hover:bg-muted"
                    >
                      {c} · {n}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {products.loading && list.length === 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)}
            </div>
          ) : list.length === 0 ? (
            <Card><CardContent><EmptyState icon={Package} title="No products found" body={applied ? `Nothing matches “${applied}”.` : 'The catalog is empty — create products from the storefront admin API.'} /></CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => {
                const inv = items.find((i) => i.id === p.id)
                return (
                  <Card key={p.id} className="overflow-hidden transition-shadow hover:shadow-md">
                    <CardContent className="flex gap-3 p-4">
                      {p.image ? (
                        <img src={p.image} alt="" className="h-20 w-20 shrink-0 rounded-lg border object-cover" loading="lazy" />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                          <Package className="h-7 w-7" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-bold">{p.name}</p>
                        <p className="mt-0.5 text-[11.5px] capitalize text-muted-foreground">{p.category ?? 'uncategorised'}</p>
                        <p className="tabular mt-1.5 text-[15px] font-extrabold">{fmtMoney(p.price, p.currency || currency)}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {p.active === false ? <Badge variant="secondary" className="text-[10px]">hidden</Badge> : <Badge className="bg-success/10 text-success text-[10px]">active</Badge>}
                          {p.digital ? <Badge variant="outline" className="text-[10px]">digital</Badge> : <Badge variant="outline" className="text-[10px]">physical</Badge>}
                          {inv?.stockMode === 'finite' && (
                            <Badge variant="outline" className={`text-[10px] ${inv.outOfStock ? 'border-destructive/40 text-destructive' : inv.lowStock ? 'border-warning/40 text-warning' : ''}`}>
                              {inv.outOfStock ? 'out of stock' : `stock ${inv.stock}`}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="stock" className="mt-4">
          <Card>
            <CardContent className="pt-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[13px] font-bold">Stock positions</p>
                <Button
                  variant="outline" size="sm"
                  onClick={() => toCSV(items.map((i) => ({ name: i.name, sku: i.sku ?? '', category: i.category ?? '', mode: i.stockMode, stock: i.stock ?? 'unlimited', lowStock: i.lowStock, outOfStock: i.outOfStock })), 'playbeat-stock.csv')}
                  disabled={!items.length}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Export
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead>
                    <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="py-2 pr-3 font-bold">Product</th>
                      <th className="py-2 pr-3 font-bold">SKU</th>
                      <th className="py-2 pr-3 font-bold">Category</th>
                      <th className="py-2 pr-3 font-bold">Mode</th>
                      <th className="py-2 text-right font-bold">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.loading && items.length === 0 ? (
                      Array.from({ length: 8 }).map((_, i) => (
                        <tr key={i}><td colSpan={5} className="py-2"><Skeleton className="h-8 w-full" /></td></tr>
                      ))
                    ) : items.length === 0 ? (
                      <tr><td colSpan={5}><EmptyState icon={Warehouse} title="No stock data" body="Digital products without stock tracking show as unlimited." /></td></tr>
                    ) : (
                      items.map((i) => (
                        <tr key={i.id} className="border-b hover:bg-muted/40">
                          <td className="max-w-[280px] truncate py-2.5 pr-3 font-semibold">{i.name}</td>
                          <td className="py-2.5 pr-3 font-mono text-[11.5px] text-muted-foreground">{i.sku ?? '—'}</td>
                          <td className="py-2.5 pr-3 text-[12px] capitalize text-muted-foreground">{i.category ?? '—'}</td>
                          <td className="py-2.5 pr-3 text-[12px] capitalize">{i.stockMode}</td>
                          <td className="py-2.5 text-right tabular font-bold">
                            {i.stockMode === 'unlimited' ? '∞' : (
                              <span className={i.outOfStock ? 'text-destructive' : i.lowStock ? 'text-warning' : ''}>{i.stock}</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
