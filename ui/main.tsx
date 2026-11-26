import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { RegionalDashboard } from './components/RegionalDashboard';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RegionalDashboard />
  </StrictMode>
)
