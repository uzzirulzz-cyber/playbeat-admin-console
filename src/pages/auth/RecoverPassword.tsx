import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { MailCheck, Mail, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { forgotPassword } from '@/lib/api'

export default function RecoverPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError('Enter a valid email address')
      return
    }
    setBusy(true)
    setError('')
    try {
      await forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError((err as Error).message || 'Could not send the reset link. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="animate-in-fade">
      <h2 className="text-2xl font-extrabold tracking-tight">Recover password</h2>
      {sent ? (
        <div className="mt-6">
          <div className="flex items-center gap-3 rounded-lg border border-success/30 bg-success/10 p-4">
            <MailCheck className="h-6 w-6 shrink-0 text-success" />
            <div>
              <p className="text-[14px] font-bold">Check your email</p>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                If <span className="font-semibold text-foreground">{email}</span> belongs to a registered account, a reset link is on its way.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className="mt-5 w-full">
            <Link to="/auth/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            Enter your account email and the store API will send a reset link. Super-administrator passwords are
            managed in Admin → Settings → Profile.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" placeholder="admin@playbeat.digital" value={email} onChange={(e) => setEmail(e.target.value)} className={error ? 'border-destructive' : ''} />
              {error && <p className="text-[12px] font-semibold text-destructive">{error}</p>}
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
              Send reset link
            </Button>
            <p className="text-center text-[13px]">
              <Link to="/auth/login" className="font-bold text-primary hover:underline">← Back to sign in</Link>
            </p>
          </form>
        </>
      )}
    </div>
  )
}
