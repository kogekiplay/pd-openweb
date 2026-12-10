import _ from 'lodash';
import { Dialog } from 'ming-ui';
import appManagementAjax from 'src/api/appManagement';
import homeAppAjax from 'src/api/homeApp';
import type { ControlValue } from 'src/utils/controlTypes';

interface ArgsFields {
  personalGroups?: ApiPayload | undefined;
  projectGroups?: ApiPayload | undefined;
}

interface IdGroupIdOptions {
  id?: string | undefined;
  groupId?: string | undefined;
}

export const initialState = {
  groupsLoading: true,
  appsLoading: true,
  keywords: '',
  groups: [],
  apps: [],
  externalApps: [],
  aloneApps: [],
  markedApps: [],
  markedGroup: [],
  recentApps: [],
  ownedApps: [],
  //工作台状态
  dashboardLoading: true,
  platformSettingLoading: true,
  recentAppItems: [],
  projectGroupsLang: [], // 组织分组多语言
  appLang: [], // 应用多语言
};

function updateAppOfState(state: { [x: string]: HapApi.MD.Web.Ajax.ResultModel.App.AppBaseDto[]; }, appId: string | undefined, update = (data: ApiPayload) => data) {
  ['apps', 'markedApps', 'externalApps', 'aloneApps', 'activeGroupApps', 'recentApps', 'ownedApps'].forEach(key => {
    if (state[key]) {
      state[key] = state[key].map((app: HapApi.MD.Web.Ajax.ResultModel.App.AppBaseDto) =>
        app.id === appId ? update(app) : app,
      );
    }
  });
  return state;
}

function deleteAppOfState(state: ApiPayload, appId: string | undefined) {
  [
    'apps',
    'markedApps',
    'externalApps',
    'aloneApps',
    'activeGroupApps',
    'recentApps',
    'recentAppItems',
    'ownedApps',
  ].forEach(key => {
    if (state[key]) {
      state[key] = state[key].filter((app: HapApi.MD.Web.Ajax.ResultModel.App.AppBaseDto) => app.id !== appId);
    }
  });
  ['groups', 'markedGroup'].forEach(key => {
    if (state[key]) {
      state[key].forEach((group: { appIds: ApiPayload[]; count: number }) => {
        const hasDeletedApp = _.includes(group.appIds, appId);

        if (hasDeletedApp) {
          group.appIds = group.appIds.filter((id: string) => id !== appId);
          group.count = group.appIds.length;
        }
      });
    }
  });
  return state;
}

function updateGroupOfState(state: { [x: string]: HapApi.MD.Web.Ajax.ResultModel.App.AppGroupDto[]; }, groupId: string | undefined, update = (data: ApiPayload) => data) {
  ['groups', 'markedGroup'].forEach(key => {
    if (state[key]) {
      state[key] = state[key].map((group: HapApi.MD.Web.Ajax.ResultModel.App.AppGroupDto) =>
        group.id === groupId ? update(group) : group,
      );
    }
  });
  return state;
}

/**
 * 应用主页 reducer 的 action。
 * 键取自 reducer 里各 case 实际读取的那些 —— 这个 reducer 用的是
 * 「type + 若干自由字段」的朴素写法，没有 payload 包装，所以字段直接铺在顶层。
 * 全部可选：每个 action 只用其中一两个。
 */
interface AppHomeAction {
  type?: string;
  /** 最常用的载荷位，含义随 type 变化（关键词、loading 布尔、列表…） */
  value?: ControlValue;
  values?: ControlValue;
  data?: ControlValue;
  id?: string;
  appId?: string | undefined;
  newAppId?: string;
  groupId?: string | undefined;
  groupType?: string;
  activeGroup?: ControlValue;
  app?: ControlValue;
  apps?: ControlValue[];
  itemData?: ControlValue;
  addedData?: ControlValue;
  delData?: ControlValue;
  isMark?: boolean;
  isMarked?: boolean;
  isRemove?: boolean;
}

export function reducer(state: ApiPayload, action: AppHomeAction = {}) {
  let newState = { ...state };
  let newApp;

  switch (action.type) {
    case 'PROJECT_GROUPS_NAME_LANG':
      return { ...state, projectGroupsLang: action.data };
    case 'PROJECT_APP_LANG':
      return { ...state, appLang: action.data };
    case 'UPDATE_SETTING':
      return { ...state, origin: { ...state.origin, homeSetting: action.value } };
    case 'UPDATE_GROUPS_LOADING':
      return { ...state, groupsLoading: action.value, appsLoading: action.value === false ? false : state.appsLoading };
    case 'UPDATE_APPS_LOADING':
      return { ...state, appsLoading: action.value };
    case 'UPDATE_DASHBOARD_LOADING':
      return { ...state, dashboardLoading: action.value };
    case 'UPDATE_KEYWORDS':
      return { ...state, keywords: action.value };
    case 'UPDATE_GROUP_APPS':
      return {
        ...state,
        activeGroup: action.activeGroup,
        activeGroupApps: action.apps,
        apps: state.apps.length
          ? state.apps.map((app: { id: string }) => ({
              ...app,
              ...(_.find(action.apps, { id: app.id }) || {}),
            }))
          : action.apps,
      };
    case 'UPDATE_MARK_APPS':
      const addedMarkedApps = action.addedData.map((item: { appId: string; isMark: boolean }) => ({
        ...(_.find(state.apps, { id: item.appId }) || {}),
        isMarked: item.isMark,
        ..._.pick(item, ['type', 'itemId', 'itemName', 'itemUrl']),
      }));
      const markedApps = state.markedApps
        .filter(
          (item: { itemId: string; id: string }) =>
            !_.find(action.delData, del =>
              del.type ? del.itemId === item.itemId : del.appId === item.id && del.itemId === item.itemId,
            ),
        )
        .concat(addedMarkedApps);

      const markedAppIds = markedApps.filter((item: ApiPayload) => !item.type).map((item: { id: string }) => item.id);
      const markedItemIds = markedApps.filter((item: ApiPayload) => !!item.type).map((item: { itemId: string }) => item.itemId);

      return {
        ...state,
        markedApps,
        apps: state.apps.map((app: { id: string }) => ({ ...app, isMarked: _.includes(markedAppIds, app.id) })),
        recentApps: state.recentApps.map((app: { id: string }) => ({ ...app, isMarked: _.includes(markedAppIds, app.id) })),
        recentAppItems: state.recentAppItems.map((item: { itemId: string }) => ({
          ...item,
          isMarked: _.includes(markedItemIds, item.itemId),
        })),
      };
    case 'UPDATE_APP':
      return updateAppOfState({ ...state }, action.appId, app => ({
        ...app,
        ...action.value,
      }));
    case 'DELETE_APP':
      return deleteAppOfState({ ...state }, action.appId);
    case 'MARK_APP':
      const getSourceApps = () => {
        switch (action.groupType) {
          case 'external':
            return state.externalApps;
          case 'personal':
            return state.aloneApps;
          default:
            return state.apps;
        }
      };

      const markedData = action.isMark
        ? state.markedApps.concat({
            ..._.find(getSourceApps(), { id: action.appId }),
            ...action.itemData,
            isMarked: true,
          })
        : state.markedApps.filter((app: { type: ApiPayload; id: string; itemId: string }) =>
            !action.itemData.type ? !!app.type || app.id !== action.appId : app.itemId !== action.itemData.itemId,
          );
      const appIds = markedData.filter((item: ApiPayload) => !item.type).map((item: { id: string }) => item.id);
      const itemIds = markedData.filter((item: ApiPayload) => !!item.type).map((item: { itemId: string }) => item.itemId);

      const getUpdatedMarkedApps = (originApps: ApiPayload[]) => {
        return originApps.map((app: { id: string }) => ({ ...app, isMarked: _.includes(appIds, app.id) }));
      };

      return {
        ...state,
        markedApps: markedData,
        apps: getUpdatedMarkedApps(state.apps),
        recentApps: getUpdatedMarkedApps(state.recentApps),
        recentAppItems: state.recentAppItems.map((item: { itemId: string }) => ({
          ...item,
          isMarked: _.includes(itemIds, item.itemId),
        })),
        activeGroupApps: getUpdatedMarkedApps(state.activeGroupApps || []),
        externalApps: getUpdatedMarkedApps(state.externalApps || []),
        aloneApps: getUpdatedMarkedApps(state.aloneApps || []),
        ownedApps: getUpdatedMarkedApps(state.ownedApps || []),
      };
    case 'COPY_APP':
      newApp = _.find(state.apps, { id: action.appId });
      if (!newApp) {
        return state;
      }

      newApp = { ...newApp, id: action.newAppId, name: _l('%0-复制', newApp.name), isNew: true, isMarked: false };
      // 原来外面套了一层 updateAppOfState(...)，但只传了 state 一个参数：
      // appId === undefined 永远匹配不到任何 app，update 取默认的恒等函数，
      // 整个调用等价于原样返回，只是白白把 7 个列表 map 出新数组引用。
      return {
        ...state,
        ...(state.activeGroup && action.groupId === state.activeGroup.id
          ? { activeGroupApps: state.activeGroupApps.concat(newApp) }
          : {}),
        ...(location.pathname.includes('/app/my/owned') ? { ownedApps: state.ownedApps.concat(newApp) } : {}),
        apps: state.apps.concat(newApp),
      };
    case 'ADD_APP':
      return {
        ...state,
        ...(state.activeGroup && action.groupId === state.activeGroup.id
          ? { activeGroupApps: state.activeGroupApps.concat(action.app) }
          : {}),
        ...(location.pathname.includes('/app/my/owned') ? { ownedApps: state.ownedApps.concat(action.app) } : {}),
        apps: state.apps.concat(action.app),
      };
    case 'UPDATE_GROUP_OF_APP':
      newState = updateAppOfState(newState, action.appId, app => ({
        ...app,
        groupIds: action.isRemove
          ? _.uniq((app.groupIds || []).filter((gId: string|undefined) => gId !== action.groupId))
          : _.uniq((app.groupIds || []).concat(action.groupId)),
      }));
      newState = updateGroupOfState(newState, action.groupId, group => ({
        ...group,
        appIds: action.isRemove
          ? _.uniq((group.appIds || []).filter((aId: string|undefined) => aId !== action.appId))
          : _.uniq((group.appIds || []).concat(action.appId)),
        count: (group.count || 0) + (action.isRemove ? -1 : 1),
      }));
      return newState;
    case 'ADD_GROUP':
      return { ...state, groups: state.groups.concat(action.value) };
    case 'UPDATE_GROUP':
      newState = updateGroupOfState(
        {
          ...state,
          ...(state.activeGroup && action.groupId === state.activeGroup.id
            ? {
                activeGroup: {
                  ...state.activeGroup,
                  ...action.value,
                },
              }
            : {}),
        },
        action.groupId,
        group => ({
          ...group,
          ...action.value,
        }),
      );
      return newState;
    case 'MARK_GROUP':
      return updateGroupOfState(
        {
          ...state,
          markedGroup: _.uniqBy(
            action.isMarked
              ? state.markedGroup.concat(_.find(state.groups, { id: action.groupId })).filter(_.identity)
              : state.markedGroup.filter((g: { id: string|undefined; }) => g.id !== action.groupId),
            'id',
          ),
        },
        action.groupId,
        group => ({
          ...group,
          isMarked: action.isMarked,
        }),
      );
    case 'DELETE_GROUP':
      // 同 COPY_APP / ADD_APP：原来的 updateGroupOfState(...) 只传了 state，
      // groupId === undefined 匹配不到任何分组，是个空转的包装调用。
      return {
        ...state,
        markedGroup: state.markedGroup.filter((g: { id: string|undefined; }) => g.id !== action.groupId),
        groups: state.groups.filter((g: { id: string|undefined; }) => g.id !== action.groupId),
      };
    case 'UPDATE_VALUES':
      return { ...state, ...action.values };
    case 'RESET_STATE':
      return action.value;
    case 'UPDATE_GROUPS':
      return { ...state, groups: action.value };
    case 'UPDATE_OWNED_APPS':
      return { ...state, ownedApps: action.value };
    default:
      console.error('no action type!');
      return { ...state };
  }
}

function handleDashboardOrAppResponse(
  dispatch: (action: AppHomeAction) => void,
  data: HapApi.MD.Web.Ajax.ResultModel.App.MyAppDto,
  isDashboard?: boolean | undefined,
  preserveSelection = false,
) {
  if (
    _.every(
      [
        'markedApps',
        'externalApps',
        'aloneApps',
        'markedGroupIds',
        'apps',
        'personalGroups',
        'projectGroups',
        'recentAppIds',
        'recentAppItems',
        'markedAppItems',
      ].map(key => _.isEmpty((data || {})[key as keyof typeof data])),
    )
  ) {
    dispatch({
      type: 'UPDATE_DASHBOARD_LOADING',
      value: false,
    });
    dispatch({
      type: 'UPDATE_VALUES',
      values: {
        origin: data,
        keywords: '',
        apps: [],
        externalApps: [],
        aloneApps: [],
        markedApps: [],
        markedGroup: [],
        ...(!preserveSelection ? { activeGroup: undefined, activeGroupApps: [] } : {}),
        groups: [],
        noApps: true,
        recentApps: [],
        recentAppItems: [],
        markedAppItems: [],
      },
    });
    if (!isDashboard) {
      if (!preserveSelection) dispatch({ type: 'UPDATE_APPS_LOADING', value: false });
      dispatch({
        type: 'UPDATE_GROUPS_LOADING',
        value: false,
      });
    }

    return;
  }

  let groups = [...(data.projectGroups || []), ...(data.personalGroups || [])];
  const markedGroup = (data.markedGroupIds || [])
    .map((id: string) => _.find(groups, { id }))
    .filter(_.identity);
  groups = groups.map((g: HapApi.MD.Web.Ajax.ResultModel.App.AppGroupDto) => ({
    ...g,
    isMarked: !!_.find(markedGroup, { id: g.id }),
  }));
  const recentApps = (data.recentAppIds || [])
    .map((item: string | null) => {
      return (data.apps || []).filter((app: HapApi.MD.Web.Ajax.ResultModel.App.AppBaseDto) => app.id === item)[0];
    })
    .filter((item: HapApi.MD.Web.Ajax.ResultModel.App.AppBaseDto | undefined) => !!item);
  dispatch({
    type: 'UPDATE_VALUES',
    values: {
      origin: data,
      apps: data.apps || [],
      externalApps: data.externalApps || [],
      aloneApps: data.aloneApps || [],
      markedGroup,
      groups,
      noApps: false,
      recentApps,
      ...(isDashboard
        ? {
            markedApps: (data as typeof data & { markedAppItems?: unknown[] }).markedAppItems || [],
            recentAppItems: (data as typeof data & { recentAppItems?: unknown[] }).recentAppItems || [],
          }
        : {
            markedApps: data.markedApps || [],
            ...(!preserveSelection ? { activeGroup: undefined, activeGroupApps: [] } : {}),
          }),
    },
  });
  dispatch({
    type: 'UPDATE_DASHBOARD_LOADING',
    value: false,
  });
}

// 分组名称多语言
function getGroupsLangs(dispatch: (action: AppHomeAction) => void, projectId: string) {
  return appManagementAjax.getProjectLangs({ projectId, type: 20 }).then(res => {
    dispatch({
      type: 'PROJECT_GROUPS_NAME_LANG',
      data: _.keyBy(
        res.filter((o: { langType: number|undefined; }) => o.langType === getCurrentLangCode()),
        'correlationId',
      ),
    });
  });
}

// 应用名称多语言
function getAppLangs(dispatch: (action: AppHomeAction) => void, projectId: string, noCache = false) {
  if (md.global.Account.lang === '') {
    return undefined;
  }

  return homeAppAjax
    .myPlatformLang({
      projectId,
      noCache,
    })
    .then(data => {
      dispatch({
        type: 'PROJECT_APP_LANG',
        data: data,
      });
    });
}

type HomeRequests = {
  version: number;
  selectionVersion: number;
  request?: { abort?: () => void } | undefined;
};

// useReducer dispatch stays stable even as callers rebuild CreateActions with new state.
const requestsByDispatch = new WeakMap<CreateActions['dispatch'], HomeRequests>();

export class CreateActions {
  // dispatch / state 只在构造函数里赋值，TS 不当作字段声明，
  // 不写这两行每次 this.dispatch(...) / this.state.x 都报 TS2339（本文件 46 条）。
  declare dispatch: (action: AppHomeAction) => void;
  declare state: ControlValue;
  private readonly requests: HomeRequests;

  constructor(props: ApiPayload) {
    this.dispatch = props.dispatch;
    this.state = props.state;
    this.requests = requestsByDispatch.get(this.dispatch) ?? { version: 0, selectionVersion: 0 };
    requestsByDispatch.set(this.dispatch, this.requests);
    this.updateAppBelongGroups = this.updateAppBelongGroups.bind(this);
  }
  updateKeywords(keywords: string) {
    this.dispatch({
      type: 'UPDATE_KEYWORDS',
      value: keywords,
    });
  }
  private startHomeLoad(projectId: string | undefined, noCache?: boolean) {
    const version = ++this.requests.version;
    this.requests.selectionVersion += 1;
    this.requests.request?.abort?.();
    this.requests.request = undefined;
    const isCurrent = () => this.requests.version === version;
    if (projectId) {
      const dispatchIfCurrent = (action: AppHomeAction) => {
        if (isCurrent()) this.dispatch(action);
      };
      getAppLangs(dispatchIfCurrent, projectId, noCache)?.catch(() => {});
      getGroupsLangs(dispatchIfCurrent, projectId).catch(() => {});
    }
    return isCurrent;
  }

  async loadDashboardInfo({ projectId, noCache }: { projectId?: string | undefined; [key: string]: any }) {
    const isCurrent = this.startHomeLoad(projectId, noCache);
    this.dispatch({
      type: 'UPDATE_DASHBOARD_LOADING',
      value: true,
    });
    try {
      const request = homeAppAjax.myPlatform({ projectId, containsLinks: true } as Parameters<typeof homeAppAjax.myPlatform>[0] & { containsLinks: boolean });
      this.requests.request = request;
      const data = await request;
      if (isCurrent()) handleDashboardOrAppResponse(this.dispatch, data, true);
    } catch {
      if (isCurrent()) this.dispatch({ type: 'UPDATE_DASHBOARD_LOADING', value: false });
    } finally {
      if (isCurrent()) this.requests.request = undefined;
    }
  }
  async loadAppAndGroups({
    projectId,
    activeGroupType,
    activeGroupId,
    noGroupsLoading,
    noCache,
    isOwnedApp = false,
  }: {
    projectId?: string;
    [key: string]: any;
  }) {
    if (projectId === 'external') projectId = undefined;
    const isCurrent = this.startHomeLoad(projectId, noCache);
    const selectionVersion = this.requests.selectionVersion;
    const ownsSelection = () => this.requests.selectionVersion === selectionVersion;

    if (!activeGroupId) {
      localStorage.removeItem(`latest_group_${md.global.Account.accountId}`);
    }

    if (!noGroupsLoading) {
      this.dispatch({
        type: 'UPDATE_GROUPS_LOADING',
        value: true,
      });
    }

    this.dispatch({
      type: 'UPDATE_APPS_LOADING',
      value: true,
    });
    this.dispatch({
      type: 'UPDATE_DASHBOARD_LOADING',
      value: true,
    });
    try {
      const request = homeAppAjax.getMyApp({ projectId, containsLinks: true });
      this.requests.request = request;
      const data = await request;
      if (!isCurrent()) return;

      handleDashboardOrAppResponse(this.dispatch, data, false, !ownsSelection());
      this.dispatch({
        type: 'UPDATE_GROUPS_LOADING',
        value: false,
      });
      if (!ownsSelection()) return;
      if (!activeGroupId) {
        this.dispatch({
          type: 'UPDATE_GROUP_APPS',
          apps: [],
          activeGroup: undefined,
        });
        isOwnedApp
          ? this.loadOwnedApps({ projectId })
          : this.dispatch({
              type: 'UPDATE_APPS_LOADING',
              value: false,
            });
      } else {
        this.loadGroup({ activeGroupId, activeGroupType, projectId });
      }
    } catch {
      if (!isCurrent()) return;
      this.dispatch({ type: 'UPDATE_GROUPS_LOADING', value: false });
      this.dispatch({ type: 'UPDATE_DASHBOARD_LOADING', value: false });
      if (ownsSelection()) this.dispatch({ type: 'UPDATE_APPS_LOADING', value: false });
    } finally {
      if (isCurrent()) this.requests.request = undefined;
    }
  }
  async loadOwnedApps({ projectId }: { projectId?: string | undefined; [key: string]: any }) {
    const version = ++this.requests.selectionVersion;
    this.dispatch({
      type: 'UPDATE_APPS_LOADING',
      value: true,
    });
    try {
      const data = await homeAppAjax.getOwnedApp({ projectId, containsLinks: true } as Parameters<typeof homeAppAjax.getOwnedApp>[0] & { containsLinks: boolean });
      if (version === this.requests.selectionVersion) this.dispatch({ type: 'UPDATE_OWNED_APPS', value: data });
    } catch {
      // Keep the last successful list available.
    } finally {
      if (version === this.requests.selectionVersion) this.dispatch({ type: 'UPDATE_APPS_LOADING', value: false });
    }
  }
  async loadGroup({ activeGroupId, activeGroupType, projectId }: { projectId?: string | undefined; [key: string]: any }) {
    const version = ++this.requests.selectionVersion;
    safeLocalStorageSetItem(
      `latest_group_${md.global.Account.accountId}`,
      JSON.stringify({
        groupId: activeGroupId,
        groupType: activeGroupType,
        projectId,
      }),
    );

    this.dispatch({
      type: 'UPDATE_APPS_LOADING',
      value: true,
    });

    this.dispatch({
      type: 'UPDATE_GROUP_APPS',
      apps: [],
      activeGroup: {},
    });

    try {
      const data = await homeAppAjax.getGroup({ id: activeGroupId, groupType: activeGroupType, projectId });
      if (version !== this.requests.selectionVersion) return;
      this.dispatch({
        type: 'UPDATE_GROUP_APPS',
        apps: data.apps,
        activeGroup: data,
      });
    } catch {
      // The empty group state remains available after a failed request.
    } finally {
      if (version === this.requests.selectionVersion) this.dispatch({ type: 'UPDATE_APPS_LOADING', value: false });
    }
  }
  addGroup({
    projectId,
    name,
    icon,
    groupType,
    cb = () => {},
  }: {
    projectId?: string;
    name?: string;
    icon?: string;
    [key: string]: any;
  }) {
    homeAppAjax
      .addGroup({ projectId, name, icon, groupType })
      .then(({ id, status }) => {
        if (status === 1) {
          cb(status, id);
          this.dispatch({
            type: 'ADD_GROUP',
            value: {
              id,
              projectId,
              name,
              icon,
              groupType,
            },
          });
        } else {
          cb(status);
        }
      })
      .catch(cb);
  }
  editGroup({
    id,
    projectId,
    name,
    icon,
    groupType,
    cb = () => {},
  }: {
    projectId?: string;
    name?: string;
    icon?: string;
    [key: string]: any;
  }) {
    homeAppAjax
      .editGroup({ id, projectId, name, icon, groupType })
      .then(status => {
        cb(status);
        if (status === 1) {
          this.dispatch({
            type: 'UPDATE_GROUP',
            groupId: id,
            value: {
              name,
              icon,
              iconUrl: `${md.global.FileStoreConfig.pubHost}/customIcon/${icon}.svg`,
              groupType,
            },
          });
        }
      })
      .catch(cb);
  }
  deleteGroup({ id, projectId, groupType, cb = () => {} }: { projectId?: string; [key: string]: any }) {
    homeAppAjax
      .deleteGroup({ id, projectId, groupType })
      .then(() => {
        cb();
        this.dispatch({
          type: 'DELETE_GROUP',
          groupId: id,
        });
      })
      .catch(cb);
  }
  markGroup({ id, isMarked, groupType, projectId, cb = () => {} }: { projectId?: string; [key: string]: any }) {
    homeAppAjax
      .markedGroup({
        id,
        isMarked,
        groupType,
        projectId,
      })
      .then(() => {
        cb();
        this.dispatch({
          type: 'MARK_GROUP',
          groupId: id,
          isMarked,
        });
      })
      .catch(cb);
  }
  updateAppBelongGroups({ appId, editingGroup, isRemove }: { appId?: string; [key: string]: any }) {
    const args = {
      appId,
    } as ArgsFields;

    if (editingGroup.groupType === 0) {
      args.personalGroups = [editingGroup.id];
    } else {
      args.projectGroups = [editingGroup.id];
    }

    (isRemove ? homeAppAjax.removeToGroup : homeAppAjax.addToGroup)(args)
      .then(() => {
        this.dispatch({
          type: 'UPDATE_GROUP_OF_APP',
          isRemove,
          appId,
          groupId: editingGroup.id,
        });
      })
      .catch(() => {
        alert(_l('更新分组失败'), 2);
      });
  }
  updateApp({ appId, ...rest }: { appId?: string; [key: string]: any }) {
    this.dispatch({
      type: 'UPDATE_APP',
      appId,
      value: rest,
    });
  }
  saveApp(app: ApiPayload, isUpdateExternalLink: boolean) {
    homeAppAjax
      .editAppInfo(app)
      .then(res => {
        if (isUpdateExternalLink) {
          res.data && this.updateApp(_.omit(app, 'projectId'));
          res.data ? alert(_l('设置链接成功')) : alert(_l('设置链接失败!'), 2);
        }
      })
      .catch(() => {
        alert(isUpdateExternalLink ? _l('设置链接失败！') : _l('更新应用失败！'), 2);
      });
  }
  deleteApp(para: { appId: string }) {
    const oldState = _.cloneDeep(this.state);
    this.dispatch({
      type: 'DELETE_APP',
      appId: para.appId,
    });
    homeAppAjax
      .deleteApp({
        ...para,
        isHomePage: true,
      })
      .then(res => {
        if (!res.data) {
          throw new Error();
        }
      })
      .catch(() => {
        this.dispatch({
          type: 'RESET_STATE',
          value: oldState,
        });
        alert(_l('删除应用失败！'), 2);
      });
  }
  quitApp(para: ApiArgs) {
    appManagementAjax.quitRole(para).then(res => {
      if (res.isRoleForUser) {
        if (res.isRoleDepartment) {
          this.dispatch({
            type: 'DELETE_APP',
            appId: (para as typeof para & { appId?: string }).appId,
          });
        } else {
          Dialog.confirm({
            title: <span style={{ color: 'var(--color-error-text)' }}>{_l('无法退出通过部门加入的应用')}</span>,
            description: _l('您所在的部门被加入了此应用，只能由应用管理员进行操作'),
            closable: false,
            removeCancelBtn: true,
            okText: _l('关闭'),
          });
        }
      } else {
        alert(_l('退出失败'), 2);
      }
    });
  }
  markApp(para: { appId: string; isMark: boolean; groupType: ApiPayload }) {
    homeAppAjax
      .markApp(_.omit(para, ['itemName', 'itemUrl', 'groupType']))
      .then(() => {
        this.dispatch({
          type: 'MARK_APP',
          appId: para.appId,
          isMark: para.isMark,
          groupType: para.groupType,
          itemData: { ..._.pick(para, ['type', 'itemId', 'itemName', 'itemUrl']) },
        });
        alert(para.isMark ? _l('收藏成功') : _l('已取消收藏'));
      })
      .catch(() => {
        alert(para.isMark ? _l('收藏失败！') : _l('取消收藏失败！'), 2);
      });
  }
  markApps(para: { projectId: string; items: ApiPayload[] }) {
    homeAppAjax
      .markApps({ projectId: para.projectId, items: para.items.map((item: ApiPayload) => _.omit(item, 'itemName', 'itemUrl')) })
      .then(() => {
        this.dispatch({
          type: 'UPDATE_MARK_APPS',
          addedData: para.items.filter((item: { isMark: boolean }) => item.isMark),
          delData: para.items.filter((item: { isMark: boolean }) => !item.isMark),
        });
        alert(_l('设置成功'));
      })
      .catch(() => {
        alert(_l('设置失败！'), 2);
      });
  }
  copyApp({ id, groupId }: IdGroupIdOptions = {}, newAppId: string) {
    this.dispatch({
      type: 'COPY_APP',
      appId: id,
      newAppId,
      groupId,
    });
  }
  createAppFromEmpty(para: { groupId?: string | undefined; createType?: number }, cb = _.noop) {
    homeAppAjax
      .createApp(para)
      .then(res => {
        switch (res.state) {
          case 1:
            const data = res.data || {};
            this.dispatch({
              type: 'ADD_APP',
              app: data,
              groupId: para.groupId,
            });
            this.dispatch({
              type: 'UPDATE_GROUP_OF_APP',
              appId: data.id,
              groupId: para.groupId,
            });
            cb(data.id);
            break;
          case 3:
            alert(_l('目标分组不存在！'), 2);
            break;
          case 4:
            alert(_l('没有创建权限！'), 2);
            break;
          default:
            alert(_l('新建应用失败！'), 2);
            break;
        }
      })
      .catch(() => {
        !window.platformENV.isOverseas && !window.platformENV.isLocal && alert(_l('新建应用失败！'), 2);
      });
  }
  updateAppSort({
    sortType,
    appIds,
    projectId,
    groupId,
  }: {
    projectId?: string;
    groupId?: string | undefined;
    [key: string]: any;
  }) {
    const markedAppDisplay = _.get(this.state, 'origin.homeSetting.markedAppDisplay');

    if (!_.isUndefined(markedAppDisplay) && sortType === 1) {
      if (markedAppDisplay === 1) {
        projectId = undefined;
      } else if (markedAppDisplay === 0) {
        sortType = 7;
      }
    }

    homeAppAjax
      .updateAppSort({ sortType, appIds, projectId, groupId })
      .then(res => {
        if (res.data) {
          if (sortType === 6) {
            const newGroups = this.state.groups.map((g: { id: string|undefined; }) => (g.id === groupId ? { ...g, appIds } : g));
            this.dispatch({
              type: 'UPDATE_GROUPS',
              value: newGroups,
            });
          }
        } else {
          throw new Error();
        }
      })
      .catch(() => {
        alert(_l('更新应用排序失败！'), 2);
      });
  }
  editHomeSetting({ projectId, setting = {}, editingKey }: { projectId?: string; [key: string]: any }) {
    const oldValue = _.get(this.state, 'origin.homeSetting');
    this.dispatch({ type: 'UPDATE_SETTING', value: setting });
    homeAppAjax
      .editHomeSetting({ projectId, ...setting })
      .then(data => {
        if (data) {
          if (editingKey === 'markedAppDisplay') {
            this.loadDashboardInfo({ projectId });
          }
        } else {
          throw new Error();
        }
      })
      .catch(() => {
        this.dispatch({ type: 'UPDATE_SETTING', value: oldValue });
        alert(_l('更新首页配置失败！'), 2);
      });
  }
  updateGroupSorts(sortedGroups: ApiPayload, type: ApiPayload) {
    this.dispatch({
      type: 'UPDATE_VALUES',
      values:
        type === 'star'
          ? {
              markedGroup: sortedGroups,
            }
          : { groups: this.state.groups.filter((g: { groupType: number; }) => g.groupType === 0).concat(sortedGroups) },
    });
  }
}
window.time = new Date().getTime();
