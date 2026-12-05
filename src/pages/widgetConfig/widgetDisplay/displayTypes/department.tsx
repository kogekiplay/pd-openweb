import { CircleAdd } from '../../styled';

export default function Department(props: { displayRow?: boolean }) {
  return (
    <CircleAdd displayRow={props.displayRow}>
      <i className="icon-add"></i>
    </CircleAdd>
  );
}
