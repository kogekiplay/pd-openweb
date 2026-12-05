import { createRoot } from 'react-dom/client';
import 'src/common/mdcss/surface-modern.less';
import PublicWorksheet from './PublicWorksheet';

const root = createRoot(document.querySelector('#app')!);

root.render(<PublicWorksheet />);
