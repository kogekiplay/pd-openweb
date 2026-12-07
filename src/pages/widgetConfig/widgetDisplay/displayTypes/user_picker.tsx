import { Icon } from 'ming-ui';
import { CircleAdd } from '../../styled';

export default function UserPicker(props: { displayRow?: boolean }) {
  return (
    <CircleAdd displayRow={props.displayRow}>
      <Icon icon="add" />
    </CircleAdd>
  );
}
