import type { ReduxAction } from 'src/redux/types';
import * as ACTIONS from '../actions/search';

type SearchAction = ReduxAction<{
  projectId?: string;
  requestId?: number;
  keywords?: string;
  result?: ApiPayload;
  data?: string;
}>;

const initialState = {
  projectId: '' as string | undefined,
  requestId: 0,
  keywords: '',
  isSearching: false,
  result: {},
  searchValue: '',
};

export default (state = initialState, action: SearchAction) => {
  const { type, projectId, requestId } = action;
  const isCurrent = state.requestId === requestId && state.projectId === projectId;

  switch (type) {
    case 'PROJECT_ID_CHANGED':
      return { ...initialState, requestId: state.requestId + 1 };
    case 'UPDATE_PROJECT_ID':
      return state.projectId === projectId ? state : { ...initialState, projectId, requestId: state.requestId + 1 };
    case 'SEARCH_STARTED':
      return requestId === state.requestId + 1
        ? { ...state, projectId, requestId, keywords: action.keywords ?? '', isSearching: true }
        : state;
    case 'SEARCH_SUCCESS':
      return isCurrent ? { ...state, result: action.result ?? {}, isSearching: false } : state;
    case 'SEARCH_FAILURE':
      return isCurrent ? { ...state, result: {}, isSearching: false } : state;
    case ACTIONS.CLEAR_KEYWORDS:
      return {
        ...state,
        requestId: state.requestId + 1,
        keywords: '',
        result: {},
        isSearching: false,
      };
    case 'UPDATE_SEARCH_VALUYE':
      return {
        ...state,
        searchValue: action.data,
      };
    default:
      return state;
  }
};
