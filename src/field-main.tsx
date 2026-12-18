import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import AffaFieldApp from './affa-field-app.design'
import './affa-field-app.design/index.css'
import './shared/affa/theme.css'
import { applyTheme, savedTheme } from './shared/affa/theme'
applyTheme(savedTheme())

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <AffaFieldApp />
    </HashRouter>
  </React.StrictMode>,
)
