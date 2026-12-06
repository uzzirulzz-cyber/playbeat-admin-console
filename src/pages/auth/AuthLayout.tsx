import { Navigate, Outlet } from 'react-router'
import { Logo } from '@/components/layout/logo'
import { useAuth } from '@/lib/auth'

export default function AuthLayout() {
  const { user } = useAuth()
  if (user) return <Navigate to="/dashboard" replace />
  return (
    <div className="flex min-h-dvh">
      <div className="hidden w-[42%] flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <Logo />
          <div className="leading-tight">
            <p className="text-[17px] font-extrabold tracking-tight text-white">PlayBeat</p>
            <p className="text-[12px] font-semibold text-sidebar-foreground/50">Admin Console</p>
          </div>
        </div>
        <div>
          <p className="max-w-md text-[26px] font-extrabold leading-snug tracking-tight text-white">
            Storefront, sales and operations — one command center.
          </p>
          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-sidebar-foreground/60">
            Live snapshot of playbeat.digital: Rapid Gateway checkout, service catalog,
            sales agent activity and billing — rebuilt on the Vuestic Admin enterprise suite.
          </p>
          <div className="mt-8 flex gap-6 text-[12px] font-semibold text-sidebar-foreground/50">
            <span>44 catalog SKUs</span>
            <span>·</span>
            <span>3 payment rails</span>
            <span>·</span>
            <span>Realtime orders</span>
          </div>
        </div>
        <p className="text-[12px] text-sidebar-foreground/40">© 2026 PlayBeat Digital LLC</p>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo />
            <p className="text-[17px] font-extrabold">PlayBeat Console</p>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  )
}
