import functionWrap from 'ming-ui/components/FunctionWrap';

export const batchEditRecord = (props: Record<string, unknown>) => {
  void import('./BatchEditRecord').then(
    ({ default: BatchEditRecord }) => functionWrap(BatchEditRecord, { ...props }),
    () => alert(_l('加载失败，请重试'), 3),
  );
};
