import PropTypes from 'prop-types';
import styled from 'styled-components';
import MobileCardCellControl from './MobileCardCellControl';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';

const MobileCardCellControlsWrap = styled.div`
  ${props => (props.colNuber === 2 ? ' display: grid;grid-template-columns: 1fr 1fr;grid-column-gap: 4px;' : '')}
  overflow: hidden;
  padding: var(--space-4) var(--space-3) var(--space-2);
`;

type MobileCardProps = {
  className?: string | undefined;
  colNuber?: number | undefined;
  controls: FormControl[];
  row: RecordRow;
  [key: string]: unknown;
};

export default function MobileCardCellControls(props: MobileCardProps) {
  const { className, colNuber = 1, controls, row } = props;

  return (
    <MobileCardCellControlsWrap colNuber={colNuber} className={className}>
      {controls.map(c => {
        return (
          <MobileCardCellControl
            {...props}
            cellCellWrapClassName={`pBottom12 ${c.className ? c.className : ''}`}
            key={c.controlId}
            control={c}
            canedit={c.canEdit}
            updateCell={c.updateCell ? (data: Record<string, unknown>) => c.updateCell!({ ...data, row }) : undefined}
          />
        );
      })}
    </MobileCardCellControlsWrap>
  );
}

MobileCardCellControls.propTypes = {
  className: PropTypes.string,
  colNuber: PropTypes.number,
  controls: PropTypes.array.isRequired,
  row: PropTypes.object.isRequired,
  showControlName: PropTypes.bool,
  isMain: PropTypes.bool,
  sheetSwitchPermit: PropTypes.array,
  appId: PropTypes.string,
  isMobileTable: PropTypes.bool,
};
