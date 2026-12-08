import type { MouseEvent, ReactNode } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';

function click(func: () => void) {
  return (e: MouseEvent) => {
    e.stopPropagation();
    func();
  };
}

export default function RecordTag(props: { disabled?: boolean | undefined; title?: ReactNode; onClick?: (() => void) | null | undefined; onDelete: () => void; enumDefault?: number | undefined }) {
  const { disabled, title, onClick, onDelete, enumDefault } = props;

  return (
    <div
      className={cx('customFormCapsule', { capsuleLink: !!onClick })}
      onClick={e => {
        e.stopPropagation();
        onClick && onClick();
      }}
    >
      {title}
      {!disabled && enumDefault === 2 && <Icon icon="minus-square" className="capsuleDel" onClick={click(onDelete)} />}
    </div>
  );
}
