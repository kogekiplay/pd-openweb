import { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { Dialog, Icon, LoadDiv, UserHead } from 'ming-ui';
import { Checkbox, Input, Select } from 'ming-ui/antd-components';
import functionWrap from 'ming-ui/components/FunctionWrap';
import appManagementAjax from 'src/api/appManagement';
import externalPortalAjax from 'src/api/externalPortal';
import { normalizeExternalUser, type SelectedExternalUser } from './user';

const PAGE_SIZE = 50;
const Box = styled.div`
  display: flex;
  flex-direction: column;
  height: min(550px, calc(100vh - 240px));
  height: min(550px, calc(100dvh - 240px));
  gap: var(--space-3);
  .userList {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  .userRow {
    min-height: 40px;
    gap: var(--space-3);
    padding: 0 var(--space-2);
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .selection {
    gap: var(--space-2);
    max-height: 80px;
    overflow: auto;
  }
`;

type Abortable<T> = PromiseLike<T> & { abort(): void };

function usePages<T, R>(load: (page: number) => Abortable<R>, map: (result: R) => T[], enabled = true) {
  const pending = useRef<Abortable<R> | undefined>(undefined);
  const [state, setState] = useState({ items: [] as T[], next: 1, more: true, loading: false });

  const fetchPage = useCallback(
    (page: number) => {
      if (pending.current) return;
      const request = load(page);
      pending.current = request;
      setState(current => ({ ...current, loading: true }));
      void Promise.resolve(request)
        .then(result => {
          if (pending.current !== request) return;
          const items = map(result);
          setState(current => ({
            items: page === 1 ? items : [...current.items, ...items],
            next: page + 1,
            more: items.length === PAGE_SIZE,
            loading: false,
          }));
        })
        .catch(() => {
          if (pending.current === request) setState(current => ({ ...current, loading: false }));
        })
        .finally(() => {
          if (pending.current === request) pending.current = undefined;
        });
    },
    [load, map],
  );

  useEffect(() => {
    setState({ items: [], next: 1, more: true, loading: enabled });
    if (!enabled) return undefined;
    fetchPage(1);
    return () => {
      const request = pending.current;
      pending.current = undefined;
      request?.abort();
    };
  }, [enabled, fetchPage]);

  return { ...state, loadNext: () => state.more && !state.loading && fetchPage(state.next) };
}

const getAppOptions = ({ apps }: HapApi.MD.Web.Ajax.ResultModel.App.ProjectAppsModel) =>
  (apps || []).flatMap(app => (app.appId ? [{ value: app.appId, label: app.appName || app.appId }] : []));
const getUsers = ({ users }: HapApi.MD.Web.Ajax.ResultModel.ExternalPortal.GetUsersDto): SelectedExternalUser[] =>
  (users || []).flatMap(user =>
    user.accountId ? [{ ...normalizeExternalUser(user), accountId: user.accountId }] : [],
  );

interface Options {
  projectId: string;
  appId?: string | undefined;
  unique?: boolean | undefined;
  onOk(users: SelectedExternalUser[]): void;
  onClose?: () => void;
}

function ExternalUserDialog({ projectId, appId, unique, onOk, onClose }: Options) {
  const [selected, setSelected] = useState<SelectedExternalUser[]>([]);
  const [app, setApp] = useState<string>();
  const [searchApp, setSearchApp] = useState('');
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState('');
  const [appSearch, setAppSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(keyword.trim()), 300);
    return () => clearTimeout(timer);
  }, [keyword]);
  useEffect(() => {
    const timer = setTimeout(() => setAppSearch(searchApp.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchApp]);

  const loadApps = useCallback(
    (pageIndex: number) =>
      appManagementAjax.getAppsByProject({
        projectId,
        status: '',
        order: 3,
        pageIndex,
        pageSize: PAGE_SIZE,
        keyword: appSearch,
      }),
    [projectId, appSearch],
  );
  const loadUsers = useCallback(
    (pageIndex: number) =>
      externalPortalAjax.getUsers({
        projectId,
        appId: appId || app,
        keywords: search || undefined,
        pageIndex,
        pageSize: PAGE_SIZE,
        sortType: 0,
        isReturnTotal: false,
      }),
    [projectId, appId, app, search],
  );
  const apps = usePages(loadApps, getAppOptions, !appId);
  const users = usePages(loadUsers, getUsers);
  const toggle = (user: SelectedExternalUser) =>
    setSelected(items => {
      const others = items.filter(item => item.accountId !== user.accountId);
      return others.length !== items.length ? others : unique ? [user] : [...items, user];
    });

  return (
    <Dialog
      visible
      title={_l('外部门户用户')}
      width={640}
      onCancel={onClose}
      okDisabled={!selected.length}
      onOk={() => {
        onOk(selected);
        onClose?.();
      }}
    >
      <Box>
        <Input
          allowClear
          autoFocus
          placeholder={_l('搜索用户名/手机号/邮箱')}
          prefix={<Icon icon="search" />}
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
        />
        {!appId && (
          <Select
            className="w100"
            value={app}
            placeholder={_l('全部应用')}
            allowClear
            showSearch
            loading={apps.loading}
            options={apps.items}
            filterOption={false}
            onChange={(value: string | undefined) => setApp(value)}
            onSearch={setSearchApp}
            onPopupScroll={event => {
              const target = event.currentTarget;
              if (target.scrollTop + target.clientHeight >= target.scrollHeight - 24) apps.loadNext();
            }}
          />
        )}
        <div
          className="userList"
          onScroll={event => {
            const target = event.currentTarget;
            if (target.scrollTop + target.clientHeight >= target.scrollHeight - 24) users.loadNext();
          }}
        >
          {users.items.map(user => (
            <div key={user.accountId} className="userRow flexRow alignItemsCenter">
              <Checkbox
                checked={selected.some(item => item.accountId === user.accountId)}
                onChange={() => toggle(user)}
              />
              <UserHead
                size={28}
                user={{ userHead: user.avatar, accountId: user.accountId }}
                appId={user.appId || appId}
                projectId={projectId}
              />
              <button type="button" className="flex ellipsis TxtLeft" onClick={() => toggle(user)}>
                {user.fullname}
              </button>
              <span className="textSecondary ellipsis">
                {[user.phone || user.email, user.appName].filter(Boolean).join(' | ')}
              </span>
            </div>
          ))}
          {users.loading && <LoadDiv className="mTop10" />}
          {!users.loading && !users.items.length && (
            <div className="textSecondary TxtCenter pAll20">{_l('暂无外部门户用户')}</div>
          )}
        </div>
        {selected.length > 0 && (
          <div className="selection flexRow flexWrap">
            {selected.map(user => (
              <button key={user.accountId} type="button" className="bgDisabled pAll5" onClick={() => toggle(user)}>
                {user.fullname} <Icon icon="close" />
              </button>
            ))}
          </div>
        )}
      </Box>
    </Dialog>
  );
}

export default function dialogSelectExternalUser(options: Options) {
  return functionWrap(ExternalUserDialog, { ...options, closeFnName: 'onClose' });
}
