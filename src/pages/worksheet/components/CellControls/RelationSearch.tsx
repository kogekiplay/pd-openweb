import type { CSSProperties, MouseEventHandler } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import _ from 'lodash';
import styled from 'styled-components';
import { openRelateRelateRecordTable } from 'worksheet/components/RelateRecordTableDialog';
import { RELATION_SEARCH_SHOW_TYPE } from 'worksheet/constants/enum';
import { openRelationSearchDialog } from 'src/components/Form/DesktopForm/widgets/RelationSearch';
import { Icon } from 'ming-ui';

const Con = styled.div`
  .relationSearchTag {
    display: inline-block;
    background-color: var(--color-primary-transparent-light);
    border-radius: var(--radius-sm);
    height: 21px;
    line-height: 21px;
    padding: 0 6px;
    font-size: var(--font-sm);
    cursor: pointer;
    .icon {
      font-size: var(--font-lg);
      color: var(--color-text-tertiary);
      margin-right: 5px;
      position: relative;
      top: 2px;
    }
  }
`;

interface Props {
  isCharge?: boolean | undefined;
  editable?: boolean | undefined;
  projectId?: string | undefined;
  appId?: string | undefined;
  worksheetId?: string | undefined;
  viewId?: string | undefined;
  recordId?: string | undefined;
  cell: FormControl;
  rowFormData?: FormControl[] | (() => FormControl[]) | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  onClick?: MouseEventHandler<HTMLDivElement> | undefined;
}

export default function RelationSearch(props: Props) {
  const {
    isCharge,
    editable,
    projectId,
    appId,
    worksheetId,
    viewId,
    recordId,
    cell,
    rowFormData,
    className,
    style,
    onClick,
  } = props;
  return (
    <Con className={className} style={style} onClick={onClick}>
      <div
        className="relationSearchTag"
        onClick={e => {
          e.stopPropagation();
          if (cell.type === 51 && _.get(cell, 'advancedSetting.showtype') === String(RELATION_SEARCH_SHOW_TYPE.LIST)) {
            openRelateRelateRecordTable({
              // title: .recordTitle,
              appId,
              viewId,
              worksheetId,
              recordId,
              control: cell,
              formdata: _.isFunction(rowFormData) ? rowFormData() : rowFormData,
              allowEdit: editable,
            });
          } else {
            openRelationSearchDialog({
              projectId,
              recordId,
              worksheetId,
              viewId,
              isCharge,
              control: {
                ...cell,
                advancedSetting: {
                  ...(cell.advancedSetting || {}),
                  showtype: String(RELATION_SEARCH_SHOW_TYPE.CARD),
                },
              },
              forData: _.isFunction(rowFormData) ? rowFormData() : rowFormData,
            });
          }
        }}
      >
        <Icon icon="table" />
        {_l('查看')}
      </div>
    </Con>
  );
}
