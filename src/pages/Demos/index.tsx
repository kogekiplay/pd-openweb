import type { ComponentType } from 'react';
import styled from 'styled-components';
import RecordCard from 'src/pages/worksheet/components/RelateRecordCards/RecordCard';

const Con = styled.div`
  background: var(--color-background-primary);
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding: var(--space-4);
`;

const RecordsCon = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  grid-gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
`;

const records: (number & { rowid?: string })[] = [1, 2, 3, 4, 5];
const DemoRecordCard: ComponentType<{ record: number }> = RecordCard;

export default function Demo() {
  return (
    <Con>
      <RecordsCon>
        {records.map(record => (
          <DemoRecordCard key={record.rowid} record={record} />
        ))}
      </RecordsCon>
    </Con>
  );
}
