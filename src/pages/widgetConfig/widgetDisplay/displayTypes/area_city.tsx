import { Icon } from 'ming-ui';
import { getAreaHintText } from 'src/pages/widgetConfig/util/setting';
import { CommonDisplay } from '../../styled';

export default function Area(props: { data: Parameters<typeof getAreaHintText>[0] }) {
  const { data } = props;
  const hintText = getAreaHintText(data);

  return (
    <CommonDisplay className="select">
      <span>{hintText}</span>
      <Icon icon="arrow-down-border" />
    </CommonDisplay>
  );
}
