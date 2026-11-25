/**
 * @fileoverview Browser entry point mounting `RegionalDashboard` into `#root`.
 */

import { createRoot } from 'react-dom/client';
import { RegionalDashboard } from './components/RegionalDashboard';

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(<RegionalDashboard />);
}
