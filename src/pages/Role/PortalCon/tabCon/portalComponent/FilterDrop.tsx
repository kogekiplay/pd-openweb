import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ClickAway from 'ming-ui/components/ClickAway';
import SingleFilter from 'src/pages/worksheet/common/WorkSheetFilter/common/SingleFilter';
import 'src/pages/worksheet/common/WorkSheetFilter/WorkSheetFilter.less';
import type { FormControl } from 'src/utils/controlTypes';

const ClickAwayable = ClickAway;

const Popup = styled.div`
  background: var(--color-background-card);
  width: 300px;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-lg);
  .addFilterCondition {
    padding: 5px var(--space-5) var(--space-5);
  }
  .conditionItem {
    padding: 15px var(--space-5) 0;
  }
`;

type FilterDropProps = {
  portal: import('src/redux/types').RootState['portal'];
  setFilter: typeof import('../../redux/actions').setFilter;
  appId: string;
};

export default function FilterDrop(props: FilterDropProps) {
  const { portal, setFilter, appId } = props;
  const { controls = [], filters = [] }: { controls?: FormControl[]; filters?: FilterDropProps['portal']['filters'] } = portal;
  const [show, setShow] = useState(false);
  return (
    <ClickAwayable
      className="InlineBlock filterBox TxtTop"
      onClickAwayExceptions={[
        '.selectUserBox',
        '.workSheetFilter',
        '.addFilterPopup',
        '.dropdownTrigger',
        '.filterControlOptionsList',
        '.mui-dialog-container',
        '.mui-datetimepicker',
        '.mui-datetimerangepicker',
        '.worksheetFilterOperateList',
        '.ant-picker-dropdown',
        '.CityPicker',
        '.CityPicker-wrapper',
        '.ant-modal-wrap',
      ]}
      onClick={() => setShow(true)}
      onClickAway={() => setShow(false)}
    >
      <Trigger
        action={['click']}
        popupVisible={show}
        popup={
          <Popup className="workSheetFilter">
            <div className="filterHeader">{_l('筛选')}</div>
            <SingleFilter
              canEdit
              columns={controls.filter(o => !['avatar', 'firstLoginTime', 'roleid', 'status'].includes(o.alias!))}
              filters={filters}
              onConditionsChange={conditions => {
                setFilter(conditions);
                setShow(true);
              }}
              appId={appId}
            />
          </Popup>
        }
        getPopupContainer={() => document.body}
        popupClassName="filterTrigger"
        popupAlign={{
          points: ['tr', 'br'],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
        zIndex={100}
      >
        <Tooltip placement="bottom" title={_l('筛选')}>
          <Icon className="mRight12 Font16 Hand actIcon InlineBlock TxtMiddle" icon="worksheet_filter" />
        </Tooltip>
      </Trigger>
    </ClickAwayable>
  );
}
