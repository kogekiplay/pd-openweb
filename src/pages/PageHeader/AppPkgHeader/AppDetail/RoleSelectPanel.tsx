import React, { useEffect, useState } from 'react';
import cx from 'classnames';
import localForage from 'localforage';
import styled from 'styled-components';
import { Button, Checkbox, Icon } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';
import SearchInput from 'src/pages/AppHomepage/AppCenter/components/SearchInput';
import { getTranslateInfo } from 'src/utils/app';
import { ICON_ROLE_TYPE } from '../config';
import type { RoleSelectProps } from './RoleSelect';

const OkButtonWrap = styled.div`
  width: 105px;
  > button {
    width: max-content !important;
  }
`;

const RoleSelectWrap = styled.div`
  position: fixed;
  top: 0;
  bottom: 0;
  right: 0;
  box-sizing: border-box;
  width: 400px;
  padding-bottom: 120px;
  background-color: var(--color-background-primary);
  box-shadow: var(--shadow-xl);
  z-index: 20;
  padding: var(--space-4) 0;
  .roleSelectHeader {
    padding: 0 var(--space-6);
    .changeTypeCon:hover {
      color: var(--color-link-hover) !important;
    }
  }
  .roleSelectSearch {
    padding: 0 15px 0 var(--space-6);
    .roleSearch {
      width: 100%;
      background: var(--color-background-primary) !important;
      border-radius: 0;
      border-bottom: 1px solid var(--color-border-secondary);
    }
  }
  .roleSelectList {
    padding: 0 var(--space-3);
    overflow: scroll;
    .item {
      padding: 14px var(--space-3);
      border-radius: var(--radius-sm);
      height: 42px;
      .icon {
        color: var(--color-text-tertiary);
      }
      &:hover {
        background: var(--color-background-hover);
      }
      &.active {
        background: var(--color-primary-transparent);
        font-weight: 600;
        color: var(--color-primary-text);
        .icon {
          color: var(--color-primary);
        }
      }
    }
  }
  .roleMultipleValues {
    padding: var(--space-4) var(--space-6);
    border-top: 1px solid var(--color-border-secondary);
    border-bottom: 1px solid var(--color-border-secondary);
    .clearAll:hover {
      color: var(--color-primary-text) !important;
    }
    .top {
      justify-content: space-between;
    }
    .values {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-3);
      li {
        padding: 6px;
        background: var(--color-border-secondary);
        border-radius: var(--radius-sm);
        max-width: 100px;
        .icon:hover {
          color: var(--color-text-secondary) !important;
        }
      }
    }
  }
`;

export default function RoleSelectPanel(props: RoleSelectProps) {
  const { id, handleClose, roleSelectValue = [], visible, appId } = props;

  const [roleList, setRoleList] = useState<
    HapApi.MD.Web.Ajax.ResultModel.App.AppRole.GetDebugRolesResult_RoleShortInfo[]
  >([]);
  const [search, setSearch] = useState<string | undefined>(undefined);
  const [value, setValue] = useState<Array<string | undefined>>([]);
  const [type, setType] = useState(0); // 0 单选 1 多选

  useEffect(() => {
    const _value = roleSelectValue.map(l => l.roleId);
    const _type = localStorage.getItem('mingRoleDebugType');

    setValue(_value);
    setType(_type ? Number(_type) : _value.length > 1 ? 1 : 0);
  }, []);

  useEffect(() => {
    if (!visible) return;

    appManagementApi.getDebugRoles({ appId }).then(({ roles }) => {
      setRoleList(
        roles!.map(item => {
          if (item.roleType === 0) {
            return {
              ...item,
              name: getTranslateInfo(appId, null, item.roleId).name || item.name,
            };
          } else {
            return item;
          }
        }),
      );
    });
  }, [visible]);

  const setDebugRoles = (ids?: Array<string | undefined>) => {
    localForage.clear();
    appManagementApi
      .setDebugRoles({
        appId: id,
        roleIds: ids || value,
      })
      .then(res => {
        if (res) {
          setValue(ids || value);
          window.location.reload();
        }
      });
  };

  const changeValue = (roleId: string | undefined, operate: boolean) => {
    if (type === 0) {
      setDebugRoles([roleId]);
    } else {
      if (operate && value.includes(roleId)) return;

      setValue(operate ? value.concat(roleId) : value.filter(l => l !== roleId));
    }
  };

  const changeType = () => {
    type === 1 && setValue([]);
    setType(type === 0 ? 1 : 0);
    safeLocalStorageSetItem('mingRoleDebugType', String(type === 0 ? 1 : 0));
  };

  return (
    <RoleSelectWrap className="flexColumn">
      <div className="roleSelectHeader valignWrapper mBottom12">
        <span className="flex overflow_ellipsis Font17 Bold">{_l('选择角色')}</span>
        <span className="colorPrimary Font12 Hand changeTypeCon" onClick={changeType}>
          {type === 0 ? _l('多选模式') : _l('退出多选')}
        </span>
        <Icon className="mLeft20 Font16 textTertiary pointer" icon="clear_bold" onClick={() => handleClose()} />
      </div>
      {type === 1 && (
        <div className="roleMultipleValues">
          <div className="valignWrapper top">
            <span className="Bold">
              {_l('已选择')}
              {value.length ? `（${value.length}）` : ''}
            </span>
            <span className="textDisabled Hand clearAll" onClick={() => setValue([])}>
              {_l('清空')}
            </span>
          </div>

          {!!value.length && (
            <ul className="values mTop11">
              {value.map((roleId, index) => (
                <li key={index} className="Font12 overflow_ellipsis">
                  {(roleList.find(l => l.roleId === roleId) || {}).name}
                  <Icon
                    icon="clear"
                    className="mLeft6 textTertiary Hand icon"
                    onClick={() => changeValue(roleId, false)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="roleSelectSearch mTop4 mBottom16">
        <SearchInput
          className="roleSearch"
          placeholder={_l('搜索')}
          value={search}
          onChange={(keywords: string) => setSearch(keywords.trim())}
        />
      </div>
      <ul className="roleSelectList flex">
        {roleList
          .filter(l => !search || l.name!.toLowerCase().includes(search.toLowerCase()))
          .map((item, index) => (
            <React.Fragment key={index}>
              {[0, 3].includes(index) && (
                <p className="Font12 pLeft12 mBottom4 mTop10 textTertiary">{index === 0 ? _l('系统') : _l('自定义')}</p>
              )}
              <li
                className={cx('item Hand valignWrapper', {
                  active: type === 0 && value.includes(item.roleId),
                })}
                key={item.roleId}
                onClick={() => {
                  changeValue(item.roleId, !value.includes(item.roleId));
                }}
              >
                {type === 1 && (
                  <Checkbox
                    checked={value.includes(item.roleId)}
                    onClick={(checked: boolean) => changeValue(item.roleId, !checked)}
                  />
                )}
                <span className="flex overflow_ellipsis valignWrapper">
                  {ICON_ROLE_TYPE[item.roleType] && (
                    <Icon icon={ICON_ROLE_TYPE[item.roleType]} className="icon mRight8 Font20" />
                  )}
                  {item.name}
                </span>
              </li>
            </React.Fragment>
          ))}
      </ul>
      {type === 1 && (
        <OkButtonWrap className="pLeft24">
          <Button size="medium" onClick={() => setDebugRoles()}>
            {_l('确定')}
          </Button>
        </OkButtonWrap>
      )}
    </RoleSelectWrap>
  );
}
