import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import AffaFieldApp from './affa-field-app.design'
import './affa-field-app.design/index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <AffaFieldApp />
    </HashRouter>
  </React.StrictMode>,
)
