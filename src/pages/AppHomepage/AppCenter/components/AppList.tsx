import { useState } from 'react';
import styled from 'styled-components';
import SortableAppList from './SortableAppList';
import './AppList.less';

const Con = styled.div`
  display: flex;
  padding-bottom: var(--space-6);
  margin: 0 -30px;
`;

type AppItem = { id?: string; appId?: string; [key: string]: unknown };
type AppActions = {
  updateAppBelongGroups?: (...args: any[]) => void;
  updateApp?: (app: AppItem) => void;
  saveApp?: (app: AppItem, isUpdateExternalLink?: boolean) => void;
  copyApp?: (data: { id?: string; groupId?: string | undefined }, appId?: string) => void;
  createAppFromEmpty?: (app: AppItem, callback: (id: string) => void) => void;
  deleteApp?: (app: AppItem) => void;
  quitApp?: (app: AppItem) => void;
  markApp?: (app: AppItem) => void;
  updateAppSort?: (...args: any[]) => void;
};
type AppListProps = {
  type: string;
  projectId?: string | undefined;
  groupType?: number | undefined;
  groupId?: string | undefined;
  apps?: React.ComponentProps<typeof SortableAppList>['items'] | undefined;
  actions?: AppActions | undefined;
  [key: string]: any;
};

export default function AppList(props: AppListProps) {
  const { projectId, groupType, groupId, apps = [], actions = {} } = props;
  const [newAppItemId, setNewAppItemId] = useState<string>();
  return (
    <Con className="myAppGroupDetail">
      <SortableAppList
        {...(props as any)}
        disabled={projectId === 'external'}
        newAppItemId={newAppItemId}
        projectId={projectId}
        items={apps}
        clearNewAppItemId={() => setNewAppItemId(undefined)}
        onUpdateAppBelongGroups={actions.updateAppBelongGroups}
        handleModify={(app: AppItem) => {
          actions.updateApp!(app);
        }}
        onAppChange={(app: AppItem, isUpdateExternalLink?: boolean) => {
          actions.saveApp!(app, isUpdateExternalLink);
        }}
        onCopy={({ id, appId }: { appId?: string; [key: string]: any }) => {
          actions.copyApp!({ id, groupId }, appId);
        }}
        createAppFromEmpty={(app: AppItem, cb?: (id: string) => void) => {
          actions.createAppFromEmpty!({ ...app, groupId, groupType }, cb || setNewAppItemId);
        }}
        handleApp={({ mode, ...args }: AppItem & { mode: string }) => {
          if (mode === 'del') {
            actions.deleteApp!(args);
          } else if (mode === 'quit') {
            actions.quitApp!(args);
          } else if (mode === 'mark') {
            actions.markApp!(args);
          }
        }}
        onAppSorted={args => {
          actions.updateAppSort!(args);
        }}
      />
    </Con>
  );
}
