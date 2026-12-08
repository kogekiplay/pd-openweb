import type { ComponentProps } from 'react';
import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import Inbox from './components/Inbox';

export { Inbox };

export function index(options: ComponentProps<typeof Inbox> & { container: ArrayLike<Element | DocumentFragment> }) {
  const { container, ...others } = options;
  const root = createRootWithAntdConfig(container[0]!);

  root.render(<Inbox {...others} />);
}
