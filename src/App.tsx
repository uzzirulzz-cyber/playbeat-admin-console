import { Navigate, Route, Routes } from 'react-router'
import AppLayout from './components/layout/app-layout'
import AuthLayout from './pages/auth/AuthLayout'
import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import RecoverPassword from './pages/auth/RecoverPassword'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Catalog from './pages/Catalog'
import Orders from './pages/Orders'
import Customers from './pages/Customers'
import Billing from './pages/Billing'
import PricingPlans from './pages/PricingPlans'
import Projects from './pages/Projects'
import SalesAgents from './pages/SalesAgents'
import Inquiries from './pages/Inquiries'
import Settings from './pages/Settings'
import Preferences from './pages/Preferences'
import Faq from './pages/Faq'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/auth" element={<AuthLayout />}>
        <Route index element={<Navigate to="login" replace />} />
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="recover-password" element={<RecoverPassword />} />
      </Route>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/pricing-plans" element={<PricingPlans />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/sales-agents" element={<SalesAgents />} />
        <Route path="/inquiries" element={<Inquiries />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/preferences" element={<Preferences />} />
        <Route path="/faq" element={<Faq />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
