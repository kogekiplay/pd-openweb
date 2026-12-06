import cx from 'classnames';
import { MdLink } from 'ming-ui';

interface ListNameProps {
  item: { id: string; enabled: boolean; name: string; explain?: string };
  type?: number | string;
}

export default ({ item, type }: ListNameProps) => {
  const typeArgs = type ? `#type=${type}` : '';

  return (
    <MdLink
      to={`/workflowedit/${item.id}${typeArgs}`}
      target={window.isWxWork || window.isMDClient ? '_self' : '_blank'}
      className={cx('flexColumn nameBox colorPrimary', { unable: !item.enabled })}
    >
      <div className="ellipsis Font14">{item.name}</div>
      <div className="ellipsis Font12 textDisabled">{item.explain}</div>
    </MdLink>
  );
};
