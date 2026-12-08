import { Fragment } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import appManagementApi from 'src/api/appManagement';

const Wrap = styled.div`
  width: 100%;
  min-height: calc(40px + env(safe-area-inset-bottom, 0px));
  box-sizing: border-box;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 0 max(var(--space-4), env(safe-area-inset-right, 0px)) env(safe-area-inset-bottom, 0px)
    max(var(--space-4), env(safe-area-inset-left, 0px));
  font-size: var(--font-xs);
  font-weight: 600;
  display: flex;
  align-items: center;
  color: var(--color-white);
  background-color: var(--color-background-inverse);
`;

export default function DebugInfo({ appId, debugRoles = [] }: { appId?: string; [key: string]: any }) {
  const setDebugRoles = () => {
    appManagementApi.setDebugRoles({ appId, roleIds: [] }).then(res => {
      if (res) {
        location.reload();
      }
    });
  };

  if (_.isEmpty(debugRoles)) return null;

  return (
    <Wrap>
      <div className="flex ellipsis">
        {_l('角色调试：')}
        {debugRoles.map((r: { roleId?: string; id?: string; name: string }, index: number) => (
          <Fragment key={r.roleId || r.id || r.name}>
            {r.name}
            {index < debugRoles.length - 1 ? '、' : ''}
          </Fragment>
        ))}
      </div>
      <Icon
        icon="exit"
        className="Hand Font16 mLeft5"
        style={{ minWidth: 36, minHeight: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
        onClick={setDebugRoles}
      />
    </Wrap>
  );
}
