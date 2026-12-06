import { Link } from 'react-router'
import { Home, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center">
      <p className="text-[88px] font-extrabold leading-none tracking-tight text-primary/25">404</p>
      <h2 className="mt-2 text-xl font-extrabold">Page not found</h2>
      <p className="mt-1.5 max-w-sm text-[13.5px] text-muted-foreground">
        This route doesn't exist in the PlayBeat console. Head back to the dashboard or open the menu.
      </p>
      <div className="mt-6 flex gap-2">
        <Button asChild>
          <Link to="/dashboard"><Home className="mr-2 h-4 w-4" /> Dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/"><ArrowLeft className="mr-2 h-4 w-4" /> Go home</Link>
        </Button>
      </div>
    </div>
  )
}
