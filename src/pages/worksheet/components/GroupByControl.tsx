import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import { includes } from 'lodash';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon as MingIcon, Menu, MenuItem, UserHead } from 'ming-ui';
import addRecord from 'worksheet/common/newRecord/addRecord';
import CustomScore from 'src/ming-ui/components/CustomScore';
import { WIDGETS_TO_API_TYPE_ENUM } from 'src/pages/widgetConfig/config/widget';
import { FROM } from 'src/pages/worksheet/components/CellControls/enum';
import Options from 'src/pages/worksheet/components/CellControls/Options';
import { controlState } from 'src/utils/control';

const Con = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
  background-color: var(--color-background-secondary);
  padding: var(--space-3);
  .controlContent {
    margin-right: 6px;
    display: flex;
    align-items: center;
    max-width: calc(100% - 90px);
    overflow: hidden;
    > * {
      max-width: 100%;
    }
    .cellOptions,
    .cellOption {
      max-width: 100%;
    }
    .customScoreWrap {
      .StarScore-item:not(.active) {
        display: none;
      }
    }
  }
  .count {
    color: var(--color-text-tertiary);
    font-size: var(--font-xs);
    margin: 0 var(--space-2);
  }
  .controlText {
    color: var(--color-text-title);
    font-size: var(--font-md);
    font-weight: bold;
  }
  .cellOptions .cellOption {
    margin: 0;
  }
  .Score-wrapper.customScoreWrap .text {
    color: var(--color-text-title);
    font-size: var(--font-md);
    font-weight: bold;
    margin-left: 5px !important;
  }
  .hoverShow {
    display: none;
  }
  &.hover,
  &:hover {
    .hoverShow {
      display: flex;
    }
    .count {
      display: none;
    }
  }
`;

const Icon = styled.div`
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-primary);
  font-size: var(--font-lg);
  margin-right: 6px;
  cursor: pointer;
  .icon-arrow-down {
    font-size: var(--font-sm);
    &.folded {
      transform: rotate(-90deg);
    }
  }
  &:hover {
    background-color: var(--color-background-hover);
  }
`;

type GroupControl = import('src/utils/controlTypes').FormControl;
type GroupRow = import('src/utils/controlTypes').RecordRow;
interface GroupValue {
  control?: GroupControl | undefined;
  groupKey?: string | number | undefined;
  name?: string | undefined;
}

export function getDefaultValue({ control, groupKey, name }: GroupValue = {}) {
  if (String(groupKey) === '-1') {
    return {};
  }

  const isOptions = includes(
    [WIDGETS_TO_API_TYPE_ENUM.FLAT_MENU, WIDGETS_TO_API_TYPE_ENUM.MULTI_SELECT, WIDGETS_TO_API_TYPE_ENUM.DROP_DOWN],
    control!.type,
  );

  if (isOptions) {
    return { [control!.controlId!]: JSON.stringify([groupKey]) };
  } else if (control!.type === WIDGETS_TO_API_TYPE_ENUM.SCORE) {
    return { [control!.controlId!]: groupKey };
  } else if (control!.type === WIDGETS_TO_API_TYPE_ENUM.RELATE_SHEET) {
    return { [control!.controlId!]: JSON.stringify([{ sid: groupKey, name }]) };
  }

  return { [control!.controlId!]: `[${name}]` };
}

export function ControlContent(props: GroupValue & {
  appId?: string | undefined;
  projectId?: string | undefined;
  groupEmptyName?: string | undefined;
}) {
  const { projectId, control = {}, groupKey, name, groupEmptyName, appId } = props;

  if (String(groupKey) === '-1') {
    return (
      <div className="controlContent">
        <div className="controlText ellipsis"> {groupEmptyName} </div>
      </div>
    );
  }

  const isOptions = includes(
    [WIDGETS_TO_API_TYPE_ENUM.FLAT_MENU, WIDGETS_TO_API_TYPE_ENUM.MULTI_SELECT, WIDGETS_TO_API_TYPE_ENUM.DROP_DOWN],
    control!.type,
  );

  if (isOptions && control.enumDefault2 === 1) {
    return (
      <div className="controlContent">
        <Options
          cell={{
            ...control,
            value: groupKey && JSON.stringify([groupKey]),
          }}
          style={{ padding: 0 }}
          from={FROM.CARD}
        />
      </div>
    );
  } else if (control!.type === WIDGETS_TO_API_TYPE_ENUM.SCORE) {
    return (
      <div className="controlContent">
        <CustomScore hideTip backgroundColor="var(--color-border-primary)" score={name} data={control} disabled />
      </div>
    );
  } else if (control!.type === WIDGETS_TO_API_TYPE_ENUM.USER_PICKER) {
    const account = safeParse(name);
    return (
      account && (
        <div className="controlContent">
          <UserHead
            appId={appId}
            projectId={projectId}
            size={21}
            className="cellUserHead"
            user={{
              userHead: account.avatar,
              accountId: account.accountId,
            }}
          />
          <div className="controlText ellipsis mLeft5"> {account.fullname} </div>
        </div>
      )
    );
  }

  let showText = name;

  if (control!.type === WIDGETS_TO_API_TYPE_ENUM.ORG_ROLE) {
    showText = safeParse(name).organizeName;
  } else if (control!.type === WIDGETS_TO_API_TYPE_ENUM.DEPARTMENT) {
    showText = safeParse(name).departmentName;
  }

  return (
    <div className="controlContent">
      <div className="controlText ellipsis"> {showText} </div>
    </div>
  );
}

ControlContent.propTypes = {
  groupKey: PropTypes.string,
  name: PropTypes.string,
  control: PropTypes.shape({}),
  appId: PropTypes.string,
};

export default function GroupByControl(props: GroupValue & {
  control: GroupControl;
  appId?: string | undefined;
  projectId?: string | undefined;
  worksheetId?: string | undefined;
  viewId?: string | undefined;
  view?: import('src/pages/worksheet/types').WorksheetView | undefined;
  className?: string | undefined;
  folded?: boolean | undefined;
  allFolded?: boolean | undefined;
  style?: import('react').CSSProperties | undefined;
  count?: number | undefined;
  allowAdd?: boolean | undefined;
  lineEditable?: boolean | undefined;
  onFold?: (folded: boolean) => void;
  onAllFold?: (folded: boolean) => void;
  onAdd?(record: GroupRow): void;
}) {
  const {
    projectId,
    worksheetId,
    view = {},
    appId,
    viewId,
    className,
    folded,
    style = {},
    groupKey,
    name,
    count = 0,
    allowAdd = false,
    lineEditable = true,
    onFold = () => {},
    onAllFold = () => {},
    onAdd,
  } = props;
  const [popupVisible, setPopupVisible] = useState(false);
  const originControl = props.control;
  const control = _.assign(
    {},
    originControl,
    originControl.type === WIDGETS_TO_API_TYPE_ENUM.SHEET_FIELD ? { type: originControl.sourceControlType } : {},
  );
  const groupEmptyName = _.get(view, 'advancedSetting.groupemptyname') || _l('为空');
  const addRecordVisible =
    allowAdd &&
    lineEditable &&
    controlState(control).editable &&
    originControl.type !== WIDGETS_TO_API_TYPE_ENUM.SHEET_FIELD;
  return (
    <Con
      className={cx('groupByControl', className)}
      style={style}
      onClick={() => {
        onFold(!folded);
      }}
    >
      <Icon>
        <MingIcon icon="arrow-down" className={cx({ folded })} />
      </Icon>
      <ControlContent
        projectId={projectId}
        control={control}
        groupKey={groupKey}
        name={name}
        groupEmptyName={groupEmptyName}
        appId={appId}
      />
      <div className="count">{count}</div>
      <Trigger
        action={['click']}
        popupVisible={popupVisible}
        onPopupVisibleChange={setPopupVisible}
        popup={
          <Menu className="Relative" onClick={(e: import('react').MouseEvent) => e.stopPropagation()}>
            <MenuItem
              onClick={() => {
                setPopupVisible(false);
                onFold(!folded);
              }}
            >
              {folded ? _l('展开分组') : _l('收起分组')}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setPopupVisible(false);
                onAllFold(false);
              }}
            >
              {_l('展开全部')}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setPopupVisible(false);
                onAllFold(true);
              }}
            >
              {_l('收起全部')}
            </MenuItem>
          </Menu>
        }
        popupAlign={{
          offset: [0, 2],
          points: ['tl', 'bl'],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
      >
        <Icon className="hoverShow" onClick={(e: import('react').MouseEvent) => e.stopPropagation()}>
          <MingIcon icon="more_horiz" className="textTertiary" />
        </Icon>
      </Trigger>
      {addRecordVisible && (
        <Icon
          className="hoverShow"
          onClick={(e: import('react').MouseEvent) => {
            e.stopPropagation();
            addRecord({
              worksheetId,
              appId,
              viewId,
              defaultFormData: getDefaultValue({ control, groupKey, name }),
              defaultFormDataEditable: false,
              directAdd: false,
              onAdd: (record: GroupRow) => {
                onAdd!(record);
              },
            });
          }}
        >
          <MingIcon icon="add" className="textTertiary" />
        </Icon>
      )}
    </Con>
  );
}

GroupByControl.propTypes = {
  worksheetId: PropTypes.string,
  appId: PropTypes.string,
  viewId: PropTypes.string,
  key: PropTypes.string,
  name: PropTypes.string,
  folded: PropTypes.bool,
  allFolded: PropTypes.bool,
  className: PropTypes.string,
  style: PropTypes.shape({}),
  count: PropTypes.number,
  control: PropTypes.shape({}),
  onFold: PropTypes.func,
  onAllFold: PropTypes.func,
  onAdd: PropTypes.func,
};
