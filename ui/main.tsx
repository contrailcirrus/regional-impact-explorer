/**
 * @fileoverview Browser entry point mounting `RegionalDashboard` into `#root`.
 */

import * as React from 'react';
import * as reactDOM from 'react-dom';
import { RegionalDashboard } from './components/RegionalDashboard';

const rootElement = document.getElementById('root');
if (rootElement) {
  reactDOM.render(<RegionalDashboard />, rootElement);
}
