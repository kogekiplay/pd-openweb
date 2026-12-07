import { Icon } from 'ming-ui';
import { CircleAdd } from '../../styled';

export default function Department(props: { displayRow?: boolean }) {
  return (
    <CircleAdd displayRow={props.displayRow}>
      <Icon icon="add" />
    </CircleAdd>
  );
}
