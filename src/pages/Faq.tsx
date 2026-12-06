import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { Card, CardContent } from '@/components/ui/card'
import { PageHeader } from '@/components/shared'

const FAQS = [
  {
    q: 'How does checkout work on the live storefront?',
    a: 'playbeat.digital runs on the Rapid Gateway rail (LIVE) with manual rails as fallback. PayPal demo was removed in the 2026-12-06 snapshot. Every checkout requires a customer sign-up via Firebase auth — the /api/auth/* session API enforces the gate.',
  },
  {
    q: 'What is the difference between list price and Intl B2B price?',
    a: 'Storefront list USD is the live PK-market price shown on /services. Intl B2B USD is the international floor. Sales may never go below the minimum acceptable price without owner approval, per the catalog pricing policy.',
  },
  {
    q: 'How do I onboard a new sales agent?',
    a: 'Add them under Sales Agents, then assign orders and inquiries to their name. Quota attainment is estimated from closed-won deals booked against their monthly quota; activity logging keeps the daily feed auditable.',
  },
  {
    q: 'Where does the catalog data come from?',
    a: 'All 44 SKUs are synced from the live catalog workbook (catalog_products.json in the repo snapshot). Category, tier, delivery window and support terms match the storefront exactly. Use Catalog → Export CSV for offline edits.',
  },
  {
    q: 'How are refunds and cancellations handled?',
    a: 'Set the order status to Refunded or Cancelled in the Orders table. Refunded amounts are excluded from revenue reporting; the original record is kept for the ledger. Payment-rail reconciliation happens in the billing worker.',
  },
  {
    q: 'Is any of this data shared across devices?',
    a: 'No — this console is a self-contained demo. Records persist in this browser via local storage and never leave the device. The production console reads from the Cloudflare D1 backend behind the admin worker.',
  },
]

export default function Faq() {
  return (
    <div className="animate-in-fade">
      <PageHeader title="FAQ" description="Operating notes for the PlayBeat Digital admin console." />
      <Card>
        <CardContent className="p-2 sm:p-4">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="px-3 text-left text-[14px] font-bold hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="px-3 text-[13.5px] leading-relaxed text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  )
}
