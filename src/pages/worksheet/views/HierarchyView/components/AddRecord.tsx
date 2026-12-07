import type { MouseEvent } from 'react';
import { Icon } from 'ming-ui';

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
    <Icon icon="add" />
  </AddRecord>
);
