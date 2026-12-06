import { forwardRef, Fragment, useEffect, useImperativeHandle, useRef } from 'react';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { browserIsMobile } from 'src/utils/common';
import useRecorder from './useRecorder';
import VolumeBar from './VolumeBar';

const isMobile = browserIsMobile();

function secondToMMSS(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

const AUTO_STOP_TIME = 60 * 1000;

interface RecorderCoreProps {
  authConfig: Parameters<typeof useRecorder>[0]['authConfig'];
  updateStatus?: ((status: string) => void) | undefined;
  onStop?: (() => void) | undefined;
  updateRecognizedText?: ((text: string) => void) | undefined;
}
type RecorderControls = Pick<ReturnType<typeof useRecorder>, 'start' | 'stop'>;

const Core = forwardRef<RecorderControls, RecorderCoreProps>(
  ({ authConfig, updateStatus = () => {}, onStop = () => {}, updateRecognizedText = () => {} }, ref) => {
    const { status, recognizedText, volume, recordTime, start, stop } = useRecorder({
      onStop,
      authConfig,
      onError: () => {
        alert(_l('暂不支持当前设备'), 3);
        onStop();
      },
    });
    const cache = useRef<{ didMount?: boolean | undefined; autoStopTimer?: NodeJS.Timeout | undefined }>({});
    useEffect(() => {
      updateStatus(status);
    }, [status, updateStatus]);
    useEffect(() => {
      if (cache.current.autoStopTimer) {
        clearTimeout(cache.current.autoStopTimer);
      }

      if (cache.current.didMount) {
        return;
      }

      cache.current.didMount = true;
      start();
      cache.current.autoStopTimer = setTimeout(() => {
        stop();
      }, AUTO_STOP_TIME);
    }, []);
    useEffect(() => {
      updateRecognizedText(recognizedText);
    }, [recognizedText, updateRecognizedText]);
    useImperativeHandle(ref, () => ({
      start,
      stop,
    }));
    return (
      <Fragment>
        {isMobile ? (
          <div className="recorderIcon t-flex t-content-center t-items-center" onClick={stop}>
            <Icon icon="close" />
          </div>
        ) : (
          <Tooltip title={_l('结束语音输入')} placement="top" align={{ offset: [0, -3] }}>
            <div className="recorderIcon t-flex t-content-center t-items-center" onClick={stop}>
              <Icon icon="close" />
            </div>
          </Tooltip>
        )}
        <div className="recorderStatus t-flex-1">
          <VolumeBar progress={status === 'recording' ? volume : 0} />
        </div>
        <div
          className={cx('recordTime', {
            warning: recordTime >= 30 && recordTime < 60,
            danger: recordTime >= 60,
          })}
        >
          {secondToMMSS(recordTime)}
        </div>
      </Fragment>
    );
  },
);

Core.displayName = 'RecorderCore';

export default Core;
