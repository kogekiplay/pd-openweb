import { useEffect, useRef } from 'react';
import type { ComponentType, MouseEvent, ReactNode } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import type { DepartmentChoice } from 'ming-ui/functions/dialogSelectDept/types';
import type { SelectUsers } from 'ming-ui/functions/quickSelectUser/types';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, UserHead } from 'ming-ui';
import { quickSelectDept, quickSelectRole, quickSelectUser } from 'ming-ui/functions';
import { isSameType } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { getTabTypeBySelectUser } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import DropCon from './DropCon';
import Option from './Options';
import './index.less';

export interface NavChoice {
  [metadata: string]: unknown;
  accountId?: string | undefined;
  departmentId?: string | undefined;
  organizeId?: string | undefined;
  rowid?: string | undefined;
  name?: string | undefined;
  departmentName?: string | undefined;
  organizeName?: string | undefined;
  fullname?: string | undefined;
  avatar?: string | undefined;
}
export type NavSetting = string | NavChoice;
interface ItemProps {
  setting: NavSetting[];
  onAdd: (index: number) => void;
  onDelete: (item: NavChoice) => void;
  item: { num: number; info: NavSetting };
  onUpdate: (items: NavSetting[], index?: number) => void;
  controlInfo: FormControl;
  projectId?: string | undefined;
  appId?: string | undefined;
  DragHandle: ComponentType<{ className: string; children?: ReactNode }>;
  maxCount?: number | undefined;
}

export default function (props: ItemProps) {
  const { setting } = props;
  const $ref = useRef<HTMLDivElement | null>(null);
  const valueRef = useRef<NavChoice[] | undefined>(undefined);

  useEffect(() => {
    valueRef.current = setting as NavChoice[];
  }, [setting]);

  const { onAdd, onDelete, item, onUpdate, projectId, appId, DragHandle, maxCount } = props;
  const { num, info } = item;

  const addUser = (isMultiple = true, tabType: number, cb: SelectUsers) => {
    quickSelectUser($ref.current, {
      showMoreInvite: false,
      isTask: false,
      tabType,
      appId,
      includeUndefinedAndMySelf: false,
      includeSystemField: false,
      offset: {
        top: 4,
        left: 68,
      },
      zIndex: 10001,
      isDynamic: true,
      filterAccountIds: ['user-self'],
      selectedAccountIds: valueRef.current!.map(l => l.accountId),
      SelectUserSettings: {
        projectId,
        unique: !isMultiple,
        filterResigned: false,
        callback(users) {
          cb(users);
        },
      },
      selectCb(users) {
        cb(users);
      },
    });
  };

  const onSaveAddDep = (data: DepartmentChoice[], isCancel = false) => {
    const lastIds = _.sortedUniq(valueRef.current!.map(l => l.departmentId));
    const newIds = _.sortedUniq(data.map(l => l.departmentId));
    if ((data.length === 0 || _.isEqual(lastIds, newIds)) && !isCancel) return;
    const newData = isCancel
      ? valueRef.current!.filter(l => l.departmentId !== data[0]!.departmentId)
      : _.uniqBy(valueRef.current!.concat(data), 'departmentId');
    onUpdate(maxCount ? newData.slice(0, maxCount) : newData, num);
  };

  const addDep = (e: MouseEvent, isMultiple = true) => {
    quickSelectDept(e.target, {
      projectId,
      isIncludeRoot: false,
      unique: !isMultiple,
      showCreateBtn: false,
      selectedDepartment: valueRef.current as DepartmentChoice[] | undefined,
      selectFn: (data, isCancel) => onSaveAddDep(data, Boolean(isCancel)),
    });
  };

  //添加角色
  const addRole = (e: MouseEvent) => {
    quickSelectRole(e.target as HTMLElement, {
      projectId,
      unique: false,
      offset: {
        left: -167,
      },
      value: setting,
      onSave: (data: NavChoice[], isCancel = false) => {
        if (!data.length) return;
        const newData = isCancel
          ? valueRef.current!.filter(l => l.organizeId !== data[0]!.organizeId)
          : _.uniqBy(valueRef.current!.concat(data), 'organizeId');
        onUpdate(maxCount ? newData.slice(0, maxCount) : newData, num);
      },
    });
  };

  if (info === 'add') {
    return <DropCon {...props} currentList={setting} onChange={item => onUpdate(item)} />;
  }

  return (
    <div className="flexRow customsortItem alignItemsCenter" ref={$ref}>
      <span className={cx('con flexRow flex alignItemsCenter pLeft6 pRight6')}>
        <DragHandle className="alignItemsCenter flexRow">
          <Icon className="mRight10 Font16 textTertiary hoverColorPrimary Hand dragHandle" icon="drag" />
        </DragHandle>
        {isSameType([9, 10, 11], props.controlInfo) && (
          <span className="flex WordBreak overflow_ellipsis">
            <Option controlInfo={props.controlInfo as React.ComponentProps<typeof Option>['controlInfo']} item={info as string} />
          </span>
        )}
        {isSameType([28], props.controlInfo) && <span className="flex">{_l('%0 级', parseInt(info as string, 10))}</span>}
        {isSameType([29], props.controlInfo) && (
          <span className="overflow_ellipsis Font13 WordBreak flex">{(info as NavChoice || {}).name || _l('未命名')}</span>
        )}
        {isSameType([27, 48], props.controlInfo) && (
          <span className="overflow_ellipsis Font13 WordBreak flex">
            {(info as NavChoice || {})[isSameType([27], props.controlInfo) ? 'departmentName' : 'organizeName'] || _l('未命名')}
          </span>
        )}
        {isSameType([26], props.controlInfo) && (
          <span className="flexRow flex">
            <UserHead
              user={{
                userHead: (info as NavChoice).avatar,
                accountId: (info as NavChoice).accountId,
              }}
              appId={appId}
              projectId={projectId}
              size={28}
            />
            <span className="overflow_ellipsis Font13 WordBreak flex mLeft10">
              {(info as NavChoice || {}).fullname || _l('未命名')}
            </span>
          </span>
        )}
        <Icon
          className="Font16 Hand delete mLeft15 deleteLine"
          icon="trash"
          onClick={() => {
            onDelete(info as NavChoice);
          }}
        />
      </span>
      <Icon
        className={cx(
          'Font16 addNext mLeft15 textTertiary TxtCenter',
          setting.length >= 50 ? 'disabled' : 'Hand hoverColorPrimary',
        )}
        icon="add"
        onClick={e => {
          if (setting.length >= 50) {
            return;
          }

          if (isSameType([26], props.controlInfo)) {
            addUser(true, getTabTypeBySelectUser(props.controlInfo), users => {
              onUpdate(users, num);
            });
          } else if (isSameType([27], props.controlInfo)) {
            addDep(e, true);
          } else if (isSameType([48], props.controlInfo)) {
            addRole(e);
          } else {
            onAdd(num);
          }
        }}
      />
    </div>
  );
}
