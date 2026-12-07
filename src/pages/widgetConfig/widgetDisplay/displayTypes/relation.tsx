import { Icon } from 'ming-ui';
import { CommonDisplay } from '../../styled';
import { getRelationText } from '../../util/index';

export default function Relation({ data }: { data: { enumDefault: number } }) {
  const text = getRelationText(data.enumDefault);
  return (
    <CommonDisplay>
      <div className="intro">
        <Icon icon="add" />
        <span>{text}</span>
      </div>
    </CommonDisplay>
  );
}
