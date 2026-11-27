import { BrowserRouter } from 'react-router-dom'
import { ToastHost } from '@/components/ui'
import { AppRoutes } from './router'
import { useAppLifecycle } from './useAppLifecycle'

export function App() {
  useAppLifecycle()
  return (
    <BrowserRouter>
      <div className="app">
        <AppRoutes />
        <ToastHost />
      </div>
    </BrowserRouter>
  )
}
