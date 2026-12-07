type BatchRole = { roleId: string; name?: string; description?: string; [key: string]: any };
interface BatchDialogProps {
  roleInfos: BatchRole[];
  title?: import('react').ReactNode;
  txt?: import('react').ReactNode;
  renderCon?: (() => import('react').ReactNode) | null | undefined;
  [key: string]: any;
}
import { useCallback, useEffect, useMemo } from 'react';
import { useSetState } from 'react-use';
import { Select } from 'antd';
import styled from 'styled-components';
import { Dialog, LoadDiv } from 'ming-ui';
import AjaxApi from 'src/api/appManagement.js';
import { getTranslateInfo } from 'src/utils/app';

const Wrap = styled.div`
  .iconBG {
    width: 40px;
    height: 40px;
    border-radius: 50%;
  }
  span.memberName {
    display: block;
  }
  .memberTag {
    background: var(--color-background-disabled);
    border-radius: var(--radius-lg);
    color: var(--color-text-secondary);
    display: inline-block;
    line-height: 18px;
    padding: 0 6px;
  }
  .ownerTag {
    color: var(--color-on-primary);
    background: var(--color-primary-solid);
    border-radius: var(--radius-lg);
    display: inline-block;
    line-height: 18px;
    padding: 0 6px;
  }
  .ant-select:not(.ant-select-customize-input) {
    --ant-select-border-radius: var(--radius-sm);
    --ant-select-border-size: 1px;
    --ant-select-border-color: var(--color-border-primary);
  }
  .ant-select:not(.ant-select-customize-input) .ant-select-content {
    min-height: 36px;
    height: auto;
  }
  .ant-select-focused:not(.ant-select-disabled) {
    &.ant-select,
    & .ant-select {
      box-shadow: none !important;
    }
  }
  .ant-select-multiple .ant-select-selection-item {
    background: var(--color-border-secondary) !important;
    border-radius: var(--radius-lg) !important;
  }
`;

export default function BatchDialog(props: BatchDialogProps) {
  const { show, roleInfos, okText, onOk, isMulti, onCancel, member = {}, appId, showRole } = props;
  const [{ roles, defaultRoles, loading }, setState] = useSetState<{ roles: string[]; defaultRoles: (string | undefined)[]; loading: boolean }>({
    roles: [],
    defaultRoles: [],
    loading: showRole,
  });
  const translatedRoleInfos = useMemo(() => {
    return roleInfos.map(item => {
      const roleTranslateInfo = getTranslateInfo(appId, null, item.roleId);

      return {
        ...item,
        name: roleTranslateInfo.name || item.name,
        description: roleTranslateInfo.description || item.description,
      };
    });
  }, [appId, roleInfos]);
  const memberId = member.accountId || member.id;
  const memberType = member.memberType;
  const getRole = useCallback(() => {
    AjaxApi.getRolesByMemberId({
      memberId,
      appId,
      memberType,
    }).then(res => {
      const { roles = [] } = res;
      setState({
        loading: false,
        defaultRoles:
          roles.length <= 0 ? [] : roles.map((o: { id?: string | undefined }) => o.id).filter((o: { id?: string | undefined }) => !!translatedRoleInfos.find(it => it.roleId === o)),
      });
    });
  }, [appId, memberId, memberType, setState, translatedRoleInfos]);

  useEffect(() => {
    showRole && getRole();
  }, [getRole, showRole]);

  return (
    <Dialog
      className="BatchDialog"
      width="580"
      visible={show}
      title={<span className="Font17 Bold">{props.title}</span>}
      okText={okText}
      onCancel={onCancel}
      onOk={() => {
        onOk(roles);
      }}
    >
      <Wrap>
        {props.txt && <p>{props.txt}</p>}
        {props.renderCon && props.renderCon()}
        <h3 className="Bold mTop20">{_l('选择角色')}</h3>
        {loading ? (
          <LoadDiv />
        ) : (
          <Select<string | string[]>
            mode={(isMulti ? '' : 'multiple') as 'multiple'}
            size={'middle'}
            placeholder={_l('选择角色')}
            onChange={value => {
              setState({
                roles: (isMulti ? [value] : value) as string[],
              });
            }}
            style={{
              width: '100%',
            }}
            defaultValue={defaultRoles as string[]}
            notFoundContent={_l('无相关角色')}
            showSearch={
              // antd 6 把搜索相关的 props 收进了 showSearch 对象。这里不能无条件传对象：
              // rc-select 的 useSearchConfig 里「showSearch 是对象」等价于开启搜索
              // （node_modules/@rc-component/select/es/hooks/useSearchConfig.js:24），
              // 而 undefined 时只有 multiple / tags / combobox 才默认开。
              // 本组件 mode={isMulti ? '' : 'multiple'}（命名反直觉：isMulti 为真反而是单选），
              // 单选态原本没有搜索框，无条件传对象会凭空多出来一个。
              (isMulti ? undefined : { filterOption: (input: string, option?: { label?: import('react').ReactNode }) => String(option!.label || '').includes(input) })!
            }
            options={translatedRoleInfos.map(o => {
              return { label: o.name, value: o.roleId };
            })}
          ></Select>
        )}
      </Wrap>
    </Dialog>
  );
}
