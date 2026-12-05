import discussionAjax from 'src/api/discussion';
import worksheetAjax from 'src/api/worksheet';
import type { AppDispatch, GetState } from 'src/redux/types';

const discussionSessions = new WeakMap<AppDispatch, { record: string }>();

type DiscussionQuery = { worksheetId?: string; rowId?: string; pageIndex?: number; entityType?: number; [key: string]: any };
type DiscussionLoaded = (hasMore: boolean, succeeded: boolean) => void;

export const getSheetDiscussion =
  ({ worksheetId, rowId, pageIndex = 1, entityType }: DiscussionQuery, callback?: DiscussionLoaded) =>
  (dispatch: AppDispatch) => {
    const sourceType = rowId ? 8 : 7;
    const sourceId = rowId ? `${worksheetId}|${rowId}` : worksheetId;
    const record = JSON.stringify([sourceType, sourceId, entityType]);
    const prior = discussionSessions.get(dispatch);
    const session = pageIndex === 1 || prior?.record !== record ? { record } : prior;
    discussionSessions.set(dispatch, session);
    const isCurrent = () => discussionSessions.get(dispatch) === session;
    const fail = (code?: number) => {
      if (!isCurrent()) return;
      if (code === 2) alert(_l('参数错误'), 2);
      else if (code === 7) alert(_l('无权限查看讨论'), 2);
      else if (code !== undefined) alert(_l('获取讨论失败'), 2);
      callback?.(false, false);
    };
    return discussionAjax
      .getDiscussions({ sourceId, sourceType, pageIndex, pageSize: 10, isFocus: false, entityType })
      .then(result => {
        if (!isCurrent()) return;
        if (result?.code !== 1 || !Array.isArray(result.data)) {
          fail(result?.code);
          return;
        }
        dispatch({ type: pageIndex === 1 ? 'MOBILE_SET_SHEET_DISCUSSION' : 'MOBILE_ADD_SHEET_DISCUSSION', data: result.data });
        callback?.(result.data.length === 10, true);
      }, () => fail());
  };

export const unshiftSheetDiscussion = (data: unknown) => (dispatch: AppDispatch) => {
  dispatch({ type: 'MOBILE_UNSHIFT_SHEET_DISCUSSION', data });
};

export const removeSheetDiscussion = (discussionId: string, rowId: string) => (dispatch: AppDispatch, getState: GetState) => {
  const session = discussionSessions.get(dispatch);
  discussionAjax
    .removeDiscussion({
      discussionId,
      sourceType: rowId ? 8 : 7,
    })
    .then(() => {
      if (discussionSessions.get(dispatch) !== session) return;
      const { sheetDiscussions } = getState().mobile;
      const list = sheetDiscussions.filter(item => item.discussionId !== discussionId);
      dispatch({ type: 'MOBILE_SET_SHEET_DISCUSSION', data: list });
    });
};

export const getSheetLogs =
  ({ worksheetId, rowId, pageIndex }: { worksheetId?: string; rowId?: string; pageIndex?: number; [key: string]: any }, callback?: (hasMore: boolean) => void) =>
  (dispatch: AppDispatch) => {
    worksheetAjax
      .getLogs({
        worksheetId,
        rowId,
        pageIndex,
        pageSize: 10,
      })
      .then(result => {
        if (pageIndex === 1) {
          dispatch({ type: 'MOBILE_SET_SHEET_LOG', data: result });
        } else {
          dispatch({ type: 'MOBILE_ADD_SHEET_LOG', data: result });
        }

        if (callback && result) {
          callback(result.length === 10);
        }
      });
  };

export const getSheetAttachments =
  ({ worksheetId, rowId }: { worksheetId?: string; rowId?: string; [key: string]: any }, callback?: () => void) =>
  (dispatch: AppDispatch) => {
    const sourceId = rowId ? `${worksheetId}|${rowId}` : worksheetId;
    discussionAjax
      .getSourceAtts({
        sourceId,
        sourceType: 7,
      })
      .then(result => {
        dispatch({ type: 'MOBILE_SET_SHEET_ATTACHMENTS', data: result.data });
        if (callback) {
          callback();
        }
      });
  };

export const emptySheetDiscussion = () => (dispatch: AppDispatch) => {
  discussionSessions.delete(dispatch);
  dispatch({ type: 'MOBILE_SET_SHEET_DISCUSSION', data: [] });
};

export const emptySheetLogs = () => {
  return {
    type: 'MOBILE_SET_SHEET_LOG',
    data: [],
  };
};
