import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { openAddRecord } from 'mobile/Record/addRecord';
import { getFirstGroupDefaultValue, getSecondGroupDefaultValue } from 'worksheet/views/BoardView/util';
import { pathCompletion } from 'src/utils/common';

const AddBtnWrap = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 40px;
  background-color: var(--color-background-card);
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius-sm);

  &:active {
    background-color: var(--color-background-hover);
  }

  .icon {
    font-size: 28px;
    color: var(--color-primary-text);
  }
`;

const AddRecordBtn = (props: { viewData: { key: string }[]; [prop: string]: any }) => {
  const {
    className,
    appId,
    view,
    worksheetInfo,
    sheetSwitchPermit,
    secondGroupControl,
    boardData,
    itemFirstGroup,
    secondGroupControlId,
    secondGroupOpt,
    addBoardViewRecord,
    viewData,
  } = props;
  const { viewControl } = view;

  const handleClick = () => {
    if (window.isMingDaoApp && window.APP_OPEN_NEW_PAGE) {
      window.location.href = pathCompletion(`/mobile/addRecord/${appId}/${worksheetInfo.worksheetId}/${view.viewId}`);
      return;
    }

    const firstGroupValue = getFirstGroupDefaultValue(itemFirstGroup, boardData);
    const secondGroupValue = secondGroupControl ? getSecondGroupDefaultValue(secondGroupControl, secondGroupOpt) : '';
    const defaultFormData = {
      ...(firstGroupValue === '-1' || !firstGroupValue ? {} : { [viewControl]: firstGroupValue }),
      ...(secondGroupValue === '-1' || !secondGroupValue ? {} : { [secondGroupControlId]: secondGroupValue }),
    };

    openAddRecord({
      className: 'full',
      worksheetInfo,
      appId: appId,
      worksheetId: worksheetInfo.worksheetId,
      viewId: view.viewId,
      addType: 2,
      entityName: worksheetInfo.entityName,
      defaultFormData,
      defaultFormDataEditable: false,
      // openRecord: this.sheetViewOpenRecord,
      onAdd: (record: Record<string, any>) => {
        if (_.isEmpty(record)) {
          return;
        }

        let key = itemFirstGroup.key;

        // 一级分组为-1时，表示未指定，新增的数据要重新判断在哪个一级分组下
        if (key === '-1') {
          const firstGroupKeys = viewData.map(group => group.key);
          key = firstGroupKeys.find(item => item !== '-1' && record[viewControl].includes(item)) ?? '-1';
        }

        addBoardViewRecord({ item: record, key });
      },
      showDraftsEntry: true,
      sheetSwitchPermit,
    });
  };

  return (
    <AddBtnWrap className={`addBoardRecord ${className}`} onClick={handleClick}>
      <Icon icon="add" />
    </AddBtnWrap>
  );
};

export default AddRecordBtn;
