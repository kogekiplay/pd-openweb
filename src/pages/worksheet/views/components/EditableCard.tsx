import { forwardRef } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import worksheetAjax from 'src/api/worksheet';
import type { WorksheetView } from 'src/pages/worksheet/types';
import type { FormControl } from 'src/utils/controlTypes';
import BaseCard from './BaseCard';

const EditableCardWrap = styled.div`
  position: relative;
  &:hover {
    .editTitleText,
    .recordOperateWrap {
      visibility: visible;
    }
  }
  .editTitleText {
    position: absolute;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background-color: var(--color-background-secondary);
    right: 20px;
    top: 12px;
    visibility: hidden;
    text-align: center;
    line-height: 24px;
    color: var(--color-text-tertiary);
    cursor: pointer;
    i {
      vertical-align: text-top;
    }
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

type TitleUpdate = FormControl | { data: Record<string, FormControl['value']>; rowId?: string | undefined };

interface EditableCardProps {
  stateData?: { path?: unknown[] | undefined } | undefined;
  data: { rowId?: string | undefined; [key: string]: unknown };
  type?: string | undefined;
  currentView: WorksheetView & { appId?: string | undefined; groupId?: string | undefined; projectId?: string | undefined };
  updateTitleData?: { update(value: TitleUpdate): void }['update'] | undefined;
  className?: string | undefined;
  showNull?: boolean | undefined;
  hoverShowAll?: boolean | undefined;
  canDrag?: boolean | undefined;
  isCharge?: boolean | undefined;
  buttonsCheckStatus?: unknown;
  allowCopy?: boolean | undefined;
  allowRecreate?: boolean | undefined;
  sheetSwitchPermit?: unknown;
  editTitle?: (() => void) | undefined;
  onCopySuccess?: ((event: { recordId?: string }) => void) | undefined;
  onDelete?: ((event: { recordId?: string }) => void) | undefined;
  onUpdate?: ((update: FormControl) => void) | undefined;
}

const EditableCard = forwardRef<HTMLDivElement, EditableCardProps>((props, ref) => {
  const { stateData = {}, data, type, currentView, updateTitleData } = props;
  const rowId = data.rowId;
  let { childType, viewControls } = currentView;

  const updateRow = (controlItem: FormControl, value: FormControl['value']) => {
    if (type === 'board') {
      updateTitleData!({ ...controlItem, value });
      return;
    }

    let worksheetId = currentView.worksheetId;

    if (String(childType) === '2') {
      const currentIndex = stateData.path!.length - 1;
      worksheetId = _.get(viewControls![currentIndex], 'worksheetId');
    }

    worksheetAjax.updateWorksheetRow({ rowId, worksheetId, newOldControl: [{ ...controlItem, value }] }).then(res => {
      if (res.data && res.resultCode === 1) {
        const nextControl = { [controlItem.controlId!]: value };
        updateTitleData!({ data: nextControl, rowId });
      }
    });
  };

  return (
    <EditableCardWrap ref={ref}>
      <BaseCard {...props} onChange={updateRow} />
    </EditableCardWrap>
  );
});

export default EditableCard;
