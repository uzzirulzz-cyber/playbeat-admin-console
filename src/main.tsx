import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { ThemeProvider } from 'next-themes'
import { Toaster } from 'sonner'
import '@fontsource-variable/manrope'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <AuthProvider>
        <HashRouter>
          <App />
        </HashRouter>
        <Toaster richColors position="top-right" toastOptions={{ style: { fontFamily: 'inherit' } }} />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)

// PWA: register service worker in production builds
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      /* offline support unavailable — app still works */
    })
  })
}
