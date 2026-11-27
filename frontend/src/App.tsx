import { Toasts } from '@/components/ui'
import AppRouter from '@/router/AppRouter'
import { StoreProvider } from '@/store'

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
      <Toasts />
    </StoreProvider>
  )
}
