import { getPostDetail } from '../../redux/postActions';

type PostRouteParam = string | Array<string | null> | null | undefined;

export function changePostDetailId(postId: PostRouteParam, knowledgeId: PostRouteParam, projectId: string | undefined) {
  return (dispatch: (action: ReturnType<typeof getPostDetail> | { type: string; postId: PostRouteParam }) => unknown) => {
    dispatch(getPostDetail(postId as string, knowledgeId as string | undefined, projectId));
    dispatch({ type: 'POST_DETAIL_CHANGE_ID', postId });
  };
}

export function clearPostDetail() {
  return { type: 'POST_DETAIL_CHANGE_ID', postId: '' };
}
