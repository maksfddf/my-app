import React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import App from './App'
import { useCalm } from './lib/calm'
import './styles.css'

function Root() {
  const calm = useCalm()
  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'user'}>
      <App />
    </MotionConfig>
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline cache is optional */
    })
  })
}
