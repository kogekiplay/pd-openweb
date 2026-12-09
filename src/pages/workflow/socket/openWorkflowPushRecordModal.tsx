import { lazy, Suspense, useContext } from 'react';
import ZIndexContext from 'antd/es/_util/zindexContext';
import functionWrap from 'ming-ui/components/FunctionWrap';
import type { RecordInfoProps } from 'worksheet/common/recordInfo/recordInfoTypes';

const loadNewRecord = () => import('worksheet/common/newRecord');
const loadRecordInfo = () => import('worksheet/common/recordInfo/RecordInfoWrapper');
const NewRecord = lazy(loadNewRecord);
const RecordInfoWrapper = lazy(loadRecordInfo);

type WorkflowPushRecordProps = { worksheetId: string } & (
  | { create: true; onAdd?: (record: unknown) => void }
  | (Pick<RecordInfoProps, 'appId' | 'viewId' | 'from' | 'worksheetInfo' | 'allowAdd' | 'addNewRecord'> & {
      create?: false;
      recordId: string;
    })
);

function getTopModalZIndex() {
  let topZIndex = 0;

  document.querySelectorAll('.ant-modal-wrap, .hap-modal-wrap').forEach(modal => {
    if (!Array.from(modal.getClientRects()).some(rect => rect.width > 0 && rect.height > 0)) return;

    const { zIndex, visibility, display } = window.getComputedStyle(modal);
    const layer = Number(zIndex);
    if (visibility === 'visible' && display !== 'none' && Number.isFinite(layer)) {
      topZIndex = Math.max(topZIndex, layer);
    }
  });

  return topZIndex;
}

function WorkflowPushRecordModal({ create, topModalZIndex, ...props }: WorkflowPushRecordProps & { topModalZIndex: number }) {
  const globalZIndex = useContext(ZIndexContext);
  const parentZIndex = topModalZIndex > (globalZIndex ?? 0) ? topModalZIndex : globalZIndex;

  return (
    <ZIndexContext.Provider value={parentZIndex}>
      <Suspense fallback={null}>{create ? <NewRecord {...props} /> : <RecordInfoWrapper {...props} />}</Suspense>
    </ZIndexContext.Provider>
  );
}

export async function openWorkflowPushRecordModal(props: WorkflowPushRecordProps) {
  // 先加载选中的弹窗，让 socket 的错误处理能捕获分包请求失败。
  await (props.create ? loadNewRecord() : loadRecordInfo());
  functionWrap(WorkflowPushRecordModal, {
    ...props,
    closeFnName: props.create ? 'hideNewRecord' : 'hideRecordInfo',
    topModalZIndex: getTopModalZIndex(),
  });
}
