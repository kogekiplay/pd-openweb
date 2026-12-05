import { CommonDisplay } from '../../styled';
import { getAdvanceSetting } from '../../util';

export default function RichText(props: { data: Parameters<typeof getAdvanceSetting>[0] }) {
  const minHeight = getAdvanceSetting(props.data, 'minheight') || 90;
  return <CommonDisplay height={minHeight - 2}></CommonDisplay>;
}
