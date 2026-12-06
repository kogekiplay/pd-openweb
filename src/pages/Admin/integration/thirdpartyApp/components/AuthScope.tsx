import styled from 'styled-components';
import ApiScopeList from 'src/pages/Admin/components/ApiScopeList';

const AuthScopeWrap = styled.div`
  flex: 1;
  min-height: 0;
  padding: 18px 0 18px var(--space-4);
  overflow: hidden;
`;

export default function AuthScope(props: {
  projectId?: string | undefined;
  oAuthAppId?: string | undefined;
  scopes?:
    | {
        code: number;
        key?: string;
        checked?: boolean;
        children?: { code: number; key?: string; checked?: boolean; children?: unknown[] }[];
      }[]
    | undefined;
  scopeCodes?: (string | number)[] | undefined;
}) {
  const { scopes = [], scopeCodes = [] } = props;

  return (
    <AuthScopeWrap className="h100 flexColumn">
      <div>{_l('权限')}</div>
      <ApiScopeList scopes={scopes} codes={scopeCodes} className="pRight16" />
    </AuthScopeWrap>
  );
}
