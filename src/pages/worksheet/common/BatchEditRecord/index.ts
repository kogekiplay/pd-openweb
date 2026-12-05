import functionWrap from 'ming-ui/components/FunctionWrap';

export const batchEditRecord = (props: Record<string, unknown>) => {
  import('./BatchEditRecord').then(({ default: BatchEditRecord }) => {
    functionWrap(BatchEditRecord, { ...props });
  });
};
