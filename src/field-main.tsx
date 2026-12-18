import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import AffaFieldApp from './affa-field-app.design'
import './affa-field-app.design/index.css'
import './shared/affa/theme.css'
import { applyTheme, savedTheme } from './shared/affa/theme'
import { registerSW, OfflineBar } from './shared/affa/pwa'
applyTheme(savedTheme())
registerSW()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <OfflineBar />
    <HashRouter>
      <AffaFieldApp />
    </HashRouter>
  </React.StrictMode>,
)
