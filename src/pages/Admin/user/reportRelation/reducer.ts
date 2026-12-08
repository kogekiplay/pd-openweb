import _ from 'lodash';
import * as ACTIONS from './actions';
import type { ReduxAction } from 'src/redux/types';

export type ReportUser = {
  accountId?: string | undefined;
  collapsed?: boolean | undefined;
  subordinates?: (string | undefined)[] | undefined;
  subTotalCount?: number | undefined;
  sourceData?: ReportUser[] | undefined;
  pageIndex?: number | undefined;
  moreLoading?: boolean | undefined;
};

const updateSingleEntity = (user: ReportUser, action: ReduxAction): ReportUser | undefined => {
  const { type, payload } = action;
  let subordinates;

  switch (type) {
    case ACTIONS.SUBORDINATES_REQUEST:
      return { ...user };
    case ACTIONS.UPDATE_ENTITY_CHILDS:
      const { source, moreLoading, pageIndex, totalCount } = payload;
      const result = source.map(({ accountId }: { accountId?: string; [key: string]: any }) => accountId);

      return {
        ...user,
        subordinates: _.uniq((user.subordinates || []).concat(result)),
        moreLoading: moreLoading || false,
        pageIndex: pageIndex ? pageIndex : user.pageIndex,
        subTotalCount: totalCount || user.subTotalCount || 0,
        sourceData: (user.sourceData || []).concat(source),
      };
    case ACTIONS.OPEN_COLLAPSE:
    case ACTIONS.CLOSE_COLLAPSE:
      return {
        ...user,
        collapsed: type === ACTIONS.CLOSE_COLLAPSE,
      };
    case ACTIONS.REMOVE_PARENT_CHILDREN:
      const { removeId } = payload;
      subordinates = user.subordinates;
      return {
        ...user,
        subordinates: _.filter(subordinates, id => id !== removeId),
        subTotalCount: user.subTotalCount! - 1,
      };
    case ACTIONS.ADD_PARENT_CHILDREN:
      const { addId } = payload;
      subordinates = user.subordinates;
      return {
        ...user,
        subordinates: subordinates!.concat(addId),
        subTotalCount: !_.isUndefined(user.subTotalCount) ? user.subTotalCount + 1 : 0,
      };
  }
  return undefined;
};

const updateEntities = (payload: { source?: ReportUser[] }): Record<string, ReportUser> => {
  const { source = [] } = payload;

  return _.keyBy<ReportUser>(
    source.map(l => ({ ...l, collapsed: l.collapsed === undefined || l.collapsed })),
    v => v.accountId!,
  );
};

export type ReportState = {
  entities: { users: Record<string, ReportUser | undefined> };
  highLightId: string | null | undefined;
  highLightRootId: string | null | undefined;
  isLoading: boolean;
  firstLevelLoading?: boolean | undefined;
};

const initialState: ReportState = {
  entities: {
    users: {},
  },
  highLightId: null,
  isLoading: false,
  highLightRootId: null,
};

export default (state = initialState, action: ReduxAction): ReportState => {
  const { type, payload } = action;
  if (ACTIONS[type as keyof typeof ACTIONS] === undefined) return state;
  const users = state.entities.users;
  const highLightId = state.highLightId;
  let id, user;

  switch (type) {
    case ACTIONS.ADD_STRUCTURES:
      return {
        ...state,
        entities: {
          users: {
            ...state.entities.users,
            ...updateEntities(payload),
          },
        },
        highLightId,
      };
    case ACTIONS.REMOVE_STRUCTURE:
      id = payload.id;
      const _users = { ...users };
      delete _users[id];
      return {
        ...state,
        entities: {
          users: _users,
        },
      };
    case ACTIONS.SUBORDINATES_REQUEST:
    case ACTIONS.UPDATE_ENTITY_CHILDS:
    case ACTIONS.ADD_PARENT_CHILDREN:
    case ACTIONS.REMOVE_PARENT_CHILDREN:
    case ACTIONS.OPEN_COLLAPSE:
    case ACTIONS.CLOSE_COLLAPSE:
      id = payload.id;
      user = users[id];
      return {
        ...state,
        entities: {
          ...state.entities,
          users: user
            ? {
                ...users,
                [id]: updateSingleEntity(user, action),
              }
            : users,
        },
      };
    case ACTIONS.UPDATE_CURRENT_CHILDREN:
      id = payload.id;
      user = users[id];
      const { subordinates, subTotalCount = 0 } = users[payload.replacedAccountId] || {};

      return {
        ...state,
        entities: {
          users: {
            ...users,
            [id]: {
              ...user,
              subTotalCount: user!.subTotalCount ? user!.subTotalCount + subTotalCount : subTotalCount,
              subordinates: user!.subordinates ? user!.subordinates.concat(subordinates!) : subordinates,
            },
          },
        },
        highLightId,
      };
    case ACTIONS.CLEAR_HIGHLIGHT:
      return {
        ...state,
        highLightId: null,
        highLightRootId: null,
      };
    case ACTIONS.UPDATE_HIGHLIGHT:
      return {
        ...state,
        highLightId: payload.highLightId,
        highLightRootId: payload.highLightRootId,
      };
    case ACTIONS.UPDATE_IS_LOADING:
      return {
        ...state,
        isLoading: payload.data,
      };
    case ACTIONS.UPDATE_FIRST_LEVEL_LOADING:
      return {
        ...state,
        firstLevelLoading: payload.data,
      };
    default:
      return state;
  }
};
