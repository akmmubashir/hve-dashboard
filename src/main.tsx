import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import AffaErp from './affa-erp.design'
import './affa-erp.design/index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <AffaErp />
    </HashRouter>
  </React.StrictMode>,
)
