import { useState } from 'react';
import * as Sentry from '@sentry/react';
import PropTypes from 'prop-types';
import copy from 'src/utils/copyToClipboard';
import Icon from '../Icon';
import '../less/ErrorBoundary.less';

function getErrorStr(errorData) {
  try {
    return `error occurred:${errorData.componentStack}
${errorData.error.message}
${errorData.error.stack}`;
  } catch (err) {
    console.log(err);
    return 'parse error fail!';
  }
}

function ErrorPage({ isSeriousError, errorData = {} }) {
  const [errorVisible, setErrorVisible] = useState<boolean | undefined>();

  if (isSeriousError === false) {
    return (
      <div className="programErrorMinBox flexColumn bgPrimary flex">
        <Icon icon="error1" className="Font56" />
        <div className="Font14 mTop20">{_l('程序错误，请刷新页面重试')}</div>
        {errorVisible && (
          <div className="errorPageErrorLog">
            <span
              className="copy"
              onClick={() => {
                copy(getErrorStr(errorData));
                alert(_l('程序错误信息复制成功'));
              }}
            >
              {_l('复制')}
            </span>
            <br />
            {getErrorStr(errorData)}
          </div>
        )}
        <div className="errorPageShowError" onClick={() => setErrorVisible(true)}></div>
      </div>
    );
  }

  return (
    <div className="programErrorBox flex">
      <div className="programError flexColumn">
        <div className="programErrorImg" />
        <div className="Font20 mTop20">{_l('程序错误，请刷新页面重试')}</div>
        <div className="Font13 mTop10 textTertiary">{_l('如刷新后仍无法解决，请联系客服汇报错误')}</div>
        <div
          className="Font14 bgColorPrimary hoverBgColorPrimaryDark programRefresh mTop25 pointer"
          onClick={() => location.reload()}
        >
          {_l('刷新')}
        </div>
        {errorVisible && (
          <div className="errorPageErrorLog">
            <span
              className="copy"
              onClick={() => {
                copy(getErrorStr(errorData));
                alert(_l('程序错误信息复制成功'));
              }}
            >
              {_l('复制')}
            </span>
            <br />
            {getErrorStr(errorData)}
          </div>
        )}
        <div className="errorPageShowError" onClick={() => setErrorVisible(true)}></div>
      </div>
    </div>
  );
}

// fallback 必须显式写 `= undefined`，不能只靠下面的 propTypes 标它可选。
// @types/react 18 的 JSX.LibraryManagedAttributes 会读 propTypes
// （MergePropTypes<P, InferProps<typeof propTypes>>），PropTypes.func 不带
// .isRequired 于是推成可选；@types/react 19 把 propTypes 从类型系统里整个删掉了，
// 只剩解构推断 —— 没默认值就是必填，12 个 <ErrorBoundary> 调用点全报 TS2741。
// 运行时没有任何变化：不传时本来就是 undefined，函数体里走的是 fallback ? … : …。
function ErrorBoundary({ children, isSeriousError = false, fallback = undefined }) {
  return (
    <Sentry.ErrorBoundary
      fallback={errorData =>
        fallback ? fallback(errorData) : <ErrorPage isSeriousError={isSeriousError} errorData={errorData} />
      }
    >
      {children}
    </Sentry.ErrorBoundary>
  );
}

ErrorPage.propTypes = {
  isSeriousError: PropTypes.bool,
  errorData: PropTypes.shape({}),
};

ErrorBoundary.propTypes = {
  children: PropTypes.node,
  isSeriousError: PropTypes.bool,
  fallback: PropTypes.func,
};

ErrorBoundary.wrap = (Component, options?) => {
  const isSeriousError = typeof options === 'boolean' ? options : options && options.isSeriousError;

  function ErrorBoundaryWrapper(props) {
    return (
      <ErrorBoundary isSeriousError={!!isSeriousError}>
        <Component {...props} />
      </ErrorBoundary>
    );
  }

  ErrorBoundaryWrapper.displayName = `ErrorBoundary(${Component.displayName || Component.name || 'Component'})`;
  return ErrorBoundaryWrapper;
};

ErrorBoundary.ErrorPage = ErrorPage;

export default ErrorBoundary;
