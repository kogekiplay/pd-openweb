import type { MouseEvent } from 'react';

import { AddRecord } from '../styled';

export default ({ onAdd }: { onAdd: () => void }) => (
  <AddRecord
    size={24}
    className="addHierarchyRecord"
    onClick={(e: MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      onAdd();
    }}
  >
    <i className="icon icon-add" />
  </AddRecord>
);
