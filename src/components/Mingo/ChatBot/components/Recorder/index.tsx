import { forwardRef, Fragment, useEffect, useImperativeHandle, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import mingoAjax from 'src/api/mingo';
import Core from './Core';
import type { ComponentRef } from 'react';

type CoreControls = ComponentRef<typeof Core>;
type RecorderControls = { start(...args: Parameters<CoreControls['start']>): void; stop(...args: Parameters<CoreControls['stop']>): void };
type RecorderError = { disableVoice?: boolean; silentVoice?: boolean; message?: string };
interface RecorderProps {
  getAuthConfig?: () => Promise<object>;
  onRecognize?: (text: string) => void;
  onStart?: () => void;
  onStop?: () => void;
  onUnavailable?: (error: RecorderError) => void;
}

const Con = styled.div`
  width: 100%;
`;

const RecorderContent = styled.div`
  height: 36px;
  border-radius: var(--radius-pill);
  .recorderIcon {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-circle);
    color: var(--color-text-secondary);
    font-size: 22px;
    cursor: pointer;
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .recorderStatus {
    position: relative;
    overflow: hidden;
    width: 100%;
    padding: 0 10px;
  }
  .recordTime {
    font-size: var(--font-sm);
    color: var(--color-text-title);
    margin: 0 15px 0 var(--space-2);
    font-weight: 500;
    transition: color 0.2s ease;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.7;
    }
  }
  .recorderClose {
    width: 28px;
    height: 28px;
    border-radius: var(--radius-circle);
    font-size: var(--font-2xl);
    color: var(--color-text-tertiary);
    cursor: pointer;
    margin-right: 6px;
    &:hover {
      background: var(--color-background-primary);
    }
  }
  .error {
    font-size: var(--font-sm);
    color: var(--color-text-title);
    padding: 0 var(--space-3);
    .icon {
      font-size: var(--font-lg);
      color: var(--color-error);
      margin-right: 6px;
    }
  }
  &.error-status {
    background: var(--color-error-bg);
  }
`;

export function getRecorderAuthConfig() {
  const authConfig = localStorage.getItem('RECORDER_AUTH_CONFIG');

  if (authConfig) {
    const authConfigObj = safeParse(authConfig);

    if (authConfigObj.expiredTime > Date.now()) {
      return Promise.resolve(authConfigObj);
    } else {
      localStorage.removeItem('RECORDER_AUTH_CONFIG');
    }
  }

  return mingoAjax
    .getFederationToken()
    .then(data => {
      if (data.token) {
        const authConfig = {
          secretId: data.tmpSecretId,
          secretKey: data.tmpSecretKey,
          token: data.token,
          appId: data.appId,
          expiredTime: data.expiredTime * 1000,
        };
        safeLocalStorageSetItem('RECORDER_AUTH_CONFIG', JSON.stringify(authConfig));
        return authConfig;
      } else {
        if (data.code === 10004) {
          throw new Error(_l('服务调用失败'));
        }

        throw new Error(_l('发生错误，请稍后重试'));
      }
    })
    .catch(() => {
      throw new Error(_l('发生错误，请稍后重试'));
    });
}

const Recorder = forwardRef<RecorderControls, RecorderProps>(
  (
    {
      getAuthConfig = getRecorderAuthConfig,
      onRecognize = () => {},
      onStart = () => {},
      onStop = () => {},
      onUnavailable = () => {},
    },
    ref,
  ) => {
    const [loading, setLoading] = useState(true);
    const [authConfig, setAuthConfig] = useState({});
    const [status, setStatus] = useState('');
    const [error, setError] = useState<string | undefined>();
    const [recognizedText, setRecognizedText] = useState('');
    const coreRef = useRef<CoreControls>(null);
    const callbacksRef = useRef({ onStop, onUnavailable });

    useEffect(() => {
      callbacksRef.current = { onStop, onUnavailable };
    }, [onStop, onUnavailable]);

    useEffect(() => {
      onRecognize(recognizedText);
    }, [recognizedText, onRecognize]);
    useEffect(() => {
      if (status === 'recording') {
        onStart();
      } else if (status === 'error') {
        setError(_l('录音失败，请重试'));
      }
    }, [status, onStart]);
    useEffect(() => {
      if (!_.isEmpty(authConfig)) {
        return;
      }

      getAuthConfig()
        .then(data => {
          setAuthConfig(data);
          setLoading(false);
        })
        .catch((err: RecorderError | undefined) => {
          if (err && err.disableVoice) callbacksRef.current.onUnavailable(err);

          if (err && err.silentVoice) {
            callbacksRef.current.onStop();
            return;
          }

          if (err && err.message === 'captcha_cancelled') {
            callbacksRef.current.onStop();
            return;
          }

          setError((err && err.message) || _l('发生错误，请稍后重试'));
          setLoading(false);
        });
    }, [authConfig, getAuthConfig]);
    useImperativeHandle(ref, () => ({
      start: (...args) => {
        coreRef.current?.start(...args);
      },
      stop: (...args) => {
        coreRef.current?.stop(...args);
      },
    }));
    return (
      <Con>
        <RecorderContent className={cx('t-flex t-flex-row t-items-center', { 'error-status': error })}>
          {!error && !loading && (
            <Core
              ref={coreRef}
              authConfig={authConfig}
              onStop={onStop}
              updateStatus={setStatus}
              updateRecognizedText={setRecognizedText}
            />
          )}
          {!error && loading && (
            <div className="recorderIcon t-flex t-content-center t-items-center">
              <Icon icon="microphone" />
            </div>
          )}
          {!!error && (
            <Fragment>
              <div className="error t-flex t-flex-row t-items-center t-flex-1">
                <Icon icon="error1" />
                {error}
              </div>
              <div className="recorderClose t-flex t-content-center t-items-center">
                <Icon icon="close" onClick={onStop} />
              </div>
            </Fragment>
          )}
        </RecorderContent>
      </Con>
    );
  },
);

Recorder.displayName = 'Recorder';

export default Recorder;
