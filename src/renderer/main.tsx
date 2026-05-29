import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/300.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/noto-sans-arabic/400.css'
import '@fontsource/noto-sans-arabic/500.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import './tokens.css'
import './styles.css'
import { applyAppearance } from './appearance/apply'
import { useStore } from './store'

const { theme, appearanceOverrides } = useStore.getState()
applyAppearance(theme, appearanceOverrides)

const root = createRoot(document.getElementById('root')!)
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
