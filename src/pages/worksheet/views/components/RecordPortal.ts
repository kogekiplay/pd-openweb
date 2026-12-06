import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import _ from 'lodash';
import type { ReactNode } from 'react';

interface RecordPortalProps {
  children?: ReactNode;
  closeEdit?: (() => void) | undefined;
}

export default function RecordPortal({ children, closeEdit = _.noop }: RecordPortalProps) {
  let $el = document.createElement('div');
  $el.className = 'editingRecordItemWrap';
  useEffect(() => {
    document.body.appendChild($el);
    const clickHandler = (e: MouseEvent) => {
      e.stopPropagation();
      if ((e.target as Element).className === 'editingRecordItemWrap') {
        $el.parentElement && $el.parentElement.removeChild($el);
        closeEdit();
      }
    };

    $el.addEventListener('click', clickHandler);
    return () => {
      $el.parentElement && $el.parentElement.removeChild($el);
      closeEdit();
      $el.removeEventListener('click', clickHandler);
    };
  });
  return createPortal(children, $el);
}
