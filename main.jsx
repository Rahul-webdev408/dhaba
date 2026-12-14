import { createRoot } from 'react-dom/client';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import './styles.css';
import Site from './Site.jsx';
import Admin from './Admin.jsx';

createRoot(document.getElementById('root')).render(
  location.pathname.startsWith('/admin') ? <Admin /> : <Site />,
);
