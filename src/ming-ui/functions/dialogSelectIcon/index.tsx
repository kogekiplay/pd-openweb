import { lazy, Suspense } from 'react';
import type { ComponentProps } from 'react';
import FunctionWrap from 'ming-ui/components/FunctionWrap';

const SelectIcon = lazy(() => import('./SelectIcon'));

function SelectIconBoundary(props: ComponentProps<typeof SelectIcon>) {
  return (
    <Suspense fallback={null}>
      <SelectIcon {...props} />
    </Suspense>
  );
}

export default (props: Record<string, any>) => FunctionWrap(SelectIconBoundary, { ...props });
