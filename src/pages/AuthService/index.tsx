import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router } from 'react-router';
import 'src/common/mdcss/surface-modern.less';
import App from './App';

const root = createRoot(document.getElementById('app'));

root.render(
  <Router>
    <App />
  </Router>,
);
