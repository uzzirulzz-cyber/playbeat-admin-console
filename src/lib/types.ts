export type Tier = 'Basic' | 'Professional' | 'Enterprise'

export interface CatalogSeed {
  sku: string
  name: string
  category: string
  tier: Tier
  price: number
  intlPrice: number
  delivery: string
  support: string
  description: string
  features: string
  industry: string
}

export type ProductStatus = 'active' | 'draft' | 'archived'

export interface Product extends CatalogSeed {
  status: ProductStatus
  sales: number
  rating: number
}

export type CustomerStatus = 'active' | 'inactive' | 'banned'

export interface Customer {
  id: string
  name: string
  email: string
  company: string
  country: string
  status: CustomerStatus
  joined: string
  color: string
}

export type OrderStatus = 'paid' | 'pending' | 'refunded' | 'cancelled'
export type OrderChannel = 'storefront' | 'manual' | 'direct'

export interface Order {
  id: string
  customerId: string
  sku: string
  amount: number
  status: OrderStatus
  channel: OrderChannel
  date: string
  agentId: string
}

export type ProjectStatus = 'in-progress' | 'review' | 'on-hold' | 'completed'

export interface Project {
  id: string
  name: string
  client: string
  sku: string
  progress: number
  status: ProjectStatus
  due: string
  budget: number
  spent: number
  team: string[]
}

export interface AgentActivity {
  date: string
  type: 'call' | 'email' | 'demo' | 'deal' | 'follow-up'
  note: string
}

export interface Agent {
  id: string
  name: string
  role: string
  email: string
  quota: number
  closed: number
  activity: AgentActivity[]
}

export type InquiryStatus = 'new' | 'replied' | 'closed'

export interface Inquiry {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: InquiryStatus
  date: string
}

export type InvoiceStatus = 'paid' | 'pending' | 'overdue'

export interface Invoice {
  id: string
  customer: string
  amount: number
  status: InvoiceStatus
  issued: string
  due: string
}

export interface PaymentMethod {
  id: string
  brand: string
  last4: string
  holder: string
  exp: string
  primary: boolean
}

export interface AppNotification {
  id: string
  title: string
  body: string
  time: string
  read: boolean
}

export interface AnalyticsPoint {
  date: string
  views: number
  clicks: number
  earnings: number
}

export interface TopPage {
  path: string
  views: number
  ctr: number
  rpm: number
}

export interface RegionRevenue {
  region: string
  revenue: number
  orders: number
  share: number
}
