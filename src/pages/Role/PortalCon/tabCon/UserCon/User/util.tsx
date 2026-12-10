import React from 'react';
import cx from 'classnames';
import { Dropdown } from 'ming-ui';
import { Dialog } from 'ming-ui';
import externalPortalAjax from 'src/api/externalPortal';
import DropOption from 'src/pages/Role/PortalCon/components/DropOption';
import { renderText } from 'src/pages/Role/PortalCon/tabCon/util';
import { getTranslateInfo } from 'src/utils/app';
import { userStatusList } from './config';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import type { setFastFilters as setFastFiltersAction } from '../../../redux/actions';

export type PortalRow = RecordRow & {
  rowid: string;
  portal_status?: string | undefined;
  portal_name?: string | undefined;
  portal_email?: string | undefined;
};
type PortalRole = { roleId?: string | undefined; name?: string | undefined };
type SetFastFilters = (filter: Parameters<typeof setFastFiltersAction>[0]) => unknown;
type FilterStatusRef = { current: string | undefined };
interface PortalColumn extends FormControl {
  id?: string | undefined;
  name?: string | undefined;
  className?: string | undefined;
  minW?: number;
  sorter?: boolean;
  renderHeader?: () => React.ReactNode;
  render?: (text: unknown, data: PortalRow) => React.ReactNode;
}
interface PortalColumnOptions {
  columns: PortalColumn[];
  showPortalControlIds: string[];
  updateActivationStatus: (ids: string[]) => unknown;
  setChangeRoleDialog: (visible: boolean) => void;
  setSelectedIds: (ids: string[]) => void;
  getList: () => unknown;
  delOne: (id: string) => void;
  updateListByStatus: (args: { newState: number; rowIds: string[]; cb: () => void }) => unknown;
  appId: string;
}

const renderHeader = (
  filterStatus: string,
  setFilterStatus: React.Dispatch<React.SetStateAction<string>>,
  setFastFilters: SetFastFilters,
  filterStatusNum: FilterStatusRef,
) => {
  return (
    <React.Fragment>
      <Dropdown
        isAppendToBody
        data={[{ value: '', text: _l('所有状态') }].concat(userStatusList)}
        value={filterStatus}
        renderValue={_l('状态')}
        menuClass="Width120"
        className={cx('InlineBlock topActDrop', { isCurmemberType: !!filterStatusNum.current })}
        onChange={newValue => {
          setFilterStatus(newValue!);
          setFastFilters({
            controlId: 'portal_status',
            value: newValue,
            DataType: 6,
            SpliceType: 1,
            FilterType: 2, //等于
            DateRange: 0,
            DateRangeType: 1,
          });
        }}
      />
    </React.Fragment>
  );
};

const renderControl = (_text: unknown, data: PortalRow) => {
  let portal_status = safeParse(data.portal_status, 'array')[0];

  //正常、未激活（添加用户后用户未注册）停用
  if (portal_status === '5') {
    return <span className="textTertiary">{_l('未激活')}</span>;
  }

  return (userStatusList.filter(o => o.value + '' !== '5').find(o => o.value === portal_status) || {}).text;
};

export const getColumns = (
  controls: FormControl[],
  roleList: PortalRole[],
  filterStatus: string,
  setFilterStatus: React.Dispatch<React.SetStateAction<string>>,
  setFastFilters: SetFastFilters,
  filterStatusNum: FilterStatusRef,
  appId: string,
) => {
  let columns: PortalColumn[] = [];
  let controlsFormat = controls
    .filter(o => !['portal_avatar', 'partal_id'].includes(o.controlId!))
    .map(o => {
      return { ...o, row: o.controlId === 'portal_email' ? 1 : o.controlId === 'portal_logintime' ? 5 : o.row };
    })
    .sort((a, b) => {
      return a.row! - b.row!;
    });

  controlsFormat.map(o => {
    if (o.controlId === 'portal_name') {
      columns.push({
        ...o,
        id: o.controlId,
        className: 'nameWrapTr',
        name: _l('用户'),
        minW: 240,
        render: (_text, data) => {
          return (
            <div className="userImgBox Hand flex overflowHidden">
              <span className="name overflow_ellipsis Block TxtLeft breakAll">{data['portal_name']}</span>
            </div>
          );
        },
      });
    } else if (o.controlId === 'portal_mobile') {
      columns.push({
        ...o,
        id: o.controlId,
        name: _l('手机号'),
      });
    } else if (o.controlId === 'portal_email') {
      columns.push({
        ...o,
        id: o.controlId,
        name: _l('邮箱'),
        render: (_text, data) => {
          return (
            <div className="flex overflowHidden">
              <div className="overflow_ellipsis Block breakAll" title={data['portal_email']}>
                {data['portal_email']}
              </div>
            </div>
          );
        },
      });
    } else if (o.controlId === 'portal_role') {
      columns.push({
        ...o,
        id: o.controlId,
        name: _l('角色'),
        render: (_text, data) => {
          let role = '';

          try {
            let d = safeParse(data['portal_role'], 'array');
            role = d[0] || '';
          } catch (error) {
            console.log(error);
            role = '';
          }

          const roleInfo = roleList.find(o => o.roleId === role) || {};
          const roleName = getTranslateInfo(appId, null, roleInfo.roleId).name || roleInfo.name;
          return (
            <span className="overflow_ellipsis WordBreak" title={roleName}>
              {roleName}
            </span>
          );
        },
      });
    } else if (o.controlId === 'portal_status') {
      columns.push({
        ...o,
        id: o.controlId,
        name: _l('状态'),
        renderHeader: () => renderHeader(filterStatus, setFilterStatus, setFastFilters, filterStatusNum),
        render: renderControl,
      });
    } else {
      let pram = [15, 16].includes(o.type!) ? { minW: 130 } : {};
      columns.push({
        ...o,
        ...pram,
        id: o.controlId,
        name: o.controlName,
        className: [15, 16].includes(o.type!) ? 'timeTr' : '',
        sorter: [15, 16].includes(o.type!),
        render: (_text, data) => {
          return <div className="ellipsis TxtMiddle">{renderText({ ...o, value: data[o.controlId!] })}</div>;
        },
      });
    }
  });
  return columns;
};

export const getColumnsShowControls = ({
  columns,
  showPortalControlIds,
  updateActivationStatus,
  setChangeRoleDialog,
  setSelectedIds,
  getList,
  delOne,
  updateListByStatus,
  appId,
}: PortalColumnOptions) => {
  return columns
    .filter(o => showPortalControlIds.includes(o.id!))
    .concat({
      id: 'option',
      className: 'optionWrapTr',
      name: '',
      render: (_text, data) => {
        let dataList = [];
        let portal_status = safeParse(data.portal_status, 'array')[0];

        //正常、未激活（添加用户后用户未注册）停用
        if (portal_status === '5') {
          dataList = [
            {
              value: '6',
              text: _l('重新邀请'),
            },
            {
              value: '7',
              text: _l('取消邀请并移除'),
            },
          ];
          if (window.platformENV.isOverseas || window.platformENV.isLocal) {
            dataList = [{ value: '1', text: _l('激活') }, ...dataList];
          }
        } else {
          dataList = [
            {
              value: '8',
              text: _l('修改角色'),
            },
            ...userStatusList,
            {
              value: '9',
              text: <span className="Red">{_l('注销')}</span>,
            },
          ]
            .filter(o => o.value + '' !== '5')
            .map(it => {
              if (it.value === '1') {
                return { ...it, text: _l('启用%15005') };
              } else {
                return it;
              }
            })
            .filter(it => it.value + '' !== portal_status);
        }

        const onAction = (o: { value: string }) => {
          if (!data.rowid) return;
          if (portal_status === '5') {
            if (o.value === '7') {
              Dialog.confirm({
                title: <span className="Red">{_l('确认取消邀请该用户吗')}</span>,
                buttonType: 'danger',
                okText: _l('确定'),
                onOk: () => {
                  externalPortalAjax.removeUsers({ appId, rowIds: [data.rowid] }).then(() => {
                    setSelectedIds([]); //清除选择
                    getList(); //重新获取当前页面数据
                  });
                },
              });
            } else if (o.value === '1') {
              updateActivationStatus([data.rowid]);
            } else {
              externalPortalAjax.reinviteExAccount({ appId, rowIds: [data.rowid] }).then(res => {
                res ? alert(_l('重新邀请成功')) : alert(_l('重新邀请失败，请稍后再试'), 2);
              });
            }
          } else {
            if (o.value === '8') {
              setSelectedIds([data.rowid]);
              setChangeRoleDialog(true);
            } else if (o.value === '9') {
              delOne(data.rowid);
            } else {
              updateListByStatus({
                newState: o.value as unknown as number,
                rowIds: [data.rowid],
                cb: () => {
                  setSelectedIds([]); //清除选择
                },
              });
            }
          }
        };

        return (
          <DropOption
            dataList={dataList}
            onAction={onAction}
            popupAlign={{
              points: ['tr', 'br'],
              offset: [-180, 0],
            }}
          />
        );
      },
    });
};
