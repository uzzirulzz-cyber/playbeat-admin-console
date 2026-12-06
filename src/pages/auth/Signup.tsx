import { Link } from 'react-router'
import { KeyRound, ShieldCheck, UserCog } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function Signup() {
  return (
    <div className="animate-in-fade">
      <h2 className="text-2xl font-extrabold tracking-tight">Staff access</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">
        Admin console accounts are not self-registered. Every staff account is provisioned by the super
        administrator so permissions can be verified before access is granted.
      </p>

      <div className="mt-6 space-y-3">
        <div className="flex items-start gap-3 rounded-lg border bg-card p-3.5">
          <UserCog className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="text-[13.5px] font-bold">Need an account?</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              Ask the PlayBeat super administrator to create your staff account under
              <span className="font-semibold text-foreground"> Operations → Staff &amp; Roles</span>. You'll receive
              your email and a temporary password.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-lg border bg-card p-3.5">
          <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <div>
            <p className="text-[13.5px] font-bold">Have credentials already?</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              Sign in directly — staff logins use the email issued to you and hit the same verified API.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-lg border bg-card p-3.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <div>
            <p className="text-[13.5px] font-bold">Why no public sign-up?</p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              This console manages live orders, payments and customer records for playbeat.digital. Access is
              deliberately invitation-only.
            </p>
          </div>
        </div>
      </div>

      <Button asChild className="mt-6 w-full" size="lg">
        <Link to="/auth/login">Go to sign in</Link>
      </Button>
    </div>
  )
}
