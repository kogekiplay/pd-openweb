import { find, get, identity } from 'lodash';
import { arrayOf, bool, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import RecordCoverCard from '../RelateRecordCards/RecordCoverCard';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';

const Con = styled.div`
  padding: 10px 0;
  display: grid;
  grid-gap: 12px;
`;

interface Props {
  col?: number | undefined;
  records: RecordRow[];
  controls: FormControl[];
  control?: Omit<FormControl, 'showControls'> & { showControls?: string[] | undefined };
  viewId?: string | undefined;
  disabled?: boolean | undefined;
  allowRemove?: boolean | undefined;
  isCharge?: boolean | undefined;
  getCoverUrl?: ((record: RecordRow) => string | undefined) | undefined;
  sourceEntityName?: string | undefined;
  allowlink?: string | undefined;
  onCardClick?: ((record: RecordRow) => void) | undefined;
  onDelete?: ((record: RecordRow) => void) | undefined;
}

export default function RecordCoverCardList(props: Props) {
  const {
    col = 3,
    records,
    controls,
    control,
    viewId,
    disabled,
    allowRemove,
    isCharge,
    getCoverUrl = () => undefined,
    sourceEntityName,
    allowlink,
    onCardClick = () => {},
    onDelete = () => {},
  } = props;
  const showControls = get(props, 'control.showControls') || [];
  return (
    <Con
      style={{
        gridTemplateColumns: `repeat(${col}, minmax(200px, 1fr))`,
      }}
    >
      {records.map((record, i) => (
        <RecordCoverCard
          style={{ margin: 0 }}
          key={i}
          controls={showControls.map((scid: string) => find(controls, c => c.controlId === scid)).filter(identity)}
          parentControl={control}
          data={record}
          viewId={viewId}
          disabled={disabled || !allowRemove}
          isCharge={isCharge}
          cover={getCoverUrl(record)}
          allowlink={allowlink}
          sourceEntityName={sourceEntityName}
          onClick={() => onCardClick(record)}
          onDelete={() => onDelete(record)}
        />
      ))}
    </Con>
  );
}

RecordCoverCardList.propTypes = {
  col: number,
  records: arrayOf(shape({})),
  controls: arrayOf(shape({})),
  control: shape({}),
  viewId: string,
  disabled: bool,
  isCharge: bool,
  coverUrl: string,
  sourceEntityName: string,
  allowlink: string,
  onClick: func,
  onDelete: func,
};
