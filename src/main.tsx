import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import App from './App'
import { startAnalytics } from './lib/track'
import './styles.css'

startAnalytics()

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <Analytics />
  </>,
)
