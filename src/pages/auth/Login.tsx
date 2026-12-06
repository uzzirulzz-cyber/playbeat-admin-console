import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Loader2, Lock, ShieldCheck, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/lib/auth'
import { ApiError } from '@/lib/api'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!identifier.trim() || !password) {
      setError('Enter your admin username/email and password.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await login(identifier, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const e = err as ApiError
      setError(e.status === 0 ? e.message : e.message || 'Sign-in failed. Check your credentials.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-[22px] font-extrabold tracking-tight">Admin sign in</h1>
        <p className="text-[13px] text-muted-foreground">
          Secure console for <span className="font-semibold text-foreground">playbeat.digital</span>. Sessions are
          verified against the live store API on every load.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="identifier">Username or email</Label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="identifier"
            autoComplete="username"
            className="pl-9"
            placeholder="admin"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            disabled={busy}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link to="/auth/recover-password" className="text-[12px] font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className="pl-9 pr-16"
            placeholder="••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-muted-foreground hover:text-foreground"
          >
            {showPassword ? 'HIDE' : 'SHOW'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-destructive">
          {error}
        </div>
      )}

      <Button type="submit" className="w-full" size="lg" disabled={busy}>
        {busy ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying with store API…
          </>
        ) : (
          'Sign in to console'
        )}
      </Button>

      <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
        Staff accounts sign in with the email issued by the super administrator. Sessions expire after 7 days and are
        re-verified server-side.
      </p>
    </form>
  )
}
