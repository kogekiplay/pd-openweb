import { Icon } from 'ming-ui';
import './css/result.less';

export default function (props: {
  id: string;
  avatar: React.ReactNode;
  name: string | undefined;
  deleteFn: (id: string) => void;
}) {
  const { id, avatar, name, deleteFn } = props;
  return (
    <div className="GSelect-result-subItem" key={`subItem-${id}`}>
      {avatar}
      <div className="GSelect-result-subItem__name overflow_ellipsis">{name}</div>
      <div className="GSelect-result-subItem__remove" onClick={() => deleteFn(id)}>
        <Icon icon="delete" />
      </div>
    </div>
  );
}
