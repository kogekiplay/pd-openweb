import React, { Fragment, Suspense } from 'react';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import ErrorBoundary from 'ming-ui/components/ErrorBoundary';
import { useRouteProps } from './routeProps';

/**
 * 路由组件的统一外壳：标题 + 错误边界 + Suspense + 【把 v4 时代的路由 props 注回去】。
 *
 * v4 里 <Route component={X}> 会自动给 X 注入 history / location / match，
 * v7 的 <Route element={<X/>}> 不再注入任何东西 —— 而本仓有 97 个文件在读
 * props.match / props.location / props.history。逐个改成 hooks 是一次波及面
 * 极大的重构（其中很多是类组件，根本用不了 hooks），所以在这一层统一补上，
 * 与 src/router/withRouter.tsx 的做法和字段口径保持一致。
 *
 * 注意本组件自己【不再渲染 <Route>】：它现在是被当作 element 传进 <Route> 的，
 * 再套一层 Route 会变成嵌套路由、path 语义完全不对。
 */
type WithTitleProps = {
  title?: React.ComponentProps<typeof DocumentTitle>['title'];
  component: React.ElementType;
  preCallback?: ((route: ReturnType<typeof useRouteProps> & Record<string, unknown>) => void) | undefined;
  [key: string]: unknown;
};

export default function WithTitle(props: WithTitleProps) {
  const { title, component: Comp, preCallback, ...rest } = props;
  const routeProps = useRouteProps();

  // genRouteComponent 按逻辑路由给 element 设置 key。切换逻辑路由会重新挂载，
  // 同一路由的 exact/splat 切换继续共用本次挂载，preCallback 只执行一次。
  const called = React.useRef(false);
  React.useEffect(() => {
    if (called.current) return;

    called.current = true;
    preCallback && preCallback({ ...routeProps, ...rest });
  }, []);

  return (
    <Fragment>
      {title && <DocumentTitle title={title} />}
      <ErrorBoundary>
        <Suspense fallback={null}>
          <Comp {...routeProps} {...rest} />
        </Suspense>
      </ErrorBoundary>
    </Fragment>
  );
}
