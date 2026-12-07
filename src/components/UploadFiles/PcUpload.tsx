import { Fragment, useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Button, Icon, Modal } from 'ming-ui';
import Tooltip from 'ming-ui/antd-components/Tooltip';
import functionWrap from 'ming-ui/components/FunctionWrap';

const PcUploadModalWrap = styled(Modal)`
  .bgCloseIcon {
    font-size: var(--font-3xl);
    color: var(--color-white) !important;
  }
  .closeIcon {
    font-size: var(--font-3xl);
    margin-right: 10px;
    margin-top: 10px;
    display: inline-block;
  }

  .pcUploadDialogContent {
    min-height: 400px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    .previewHeader {
      position: absolute;
      top: 10px;
      left: 24px;
      font-size: var(--font-lg);
      font-weight: 500;
      color: var(--color-text-primary);
    }

    .emptyIcon {
      font-size: 80px;
      color: var(--color-text-secondary);
    }
    .emptyTitle {
      font-size: var(--font-lg);
      font-weight: 500;
      margin: 10px 0;
      color: var(--color-text-primary);
    }
    .emptyDesc {
      font-size: var(--font-md);
      color: var(--color-text-secondary);
    }

    video {
      position: absolute;
      top: 0;
      width: 100%;
      left: 0;
      right: 0;
      height: 360px;
      object-fit: contain;
    }

    .photoList {
      cursor: pointer;
      width: 66px;
      height: 43px;
      position: relative;
      .photoCount {
        position: absolute;
        right: -10px;
        top: -10px;
        color: var(--color-on-primary);
        line-height: 20px;
        text-align: center;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: var(--color-primary-solid);
      }
    }

    .cameraFooter {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      position: absolute;
      bottom: 0;
      left: 0;
      height: 90px;
      right: 0;
      padding: 0 25px;
      box-sizing: border-box;
      .cameraButton {
        grid-column: 2;
        justify-self: center;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 56px;
        height: 56px;
        border: 1px solid var(--color-primary);
        border-radius: 50%;
        color: var(--color-primary-text);
        background: transparent;
        cursor: pointer;
        i {
          font-size: 28px;
        }
      }
      .uploadButton {
        grid-column: 3;
        justify-self: end;
        min-width: 114px;
      }
    }

    .imagePreviewWrap {
      position: relative;
      width: 100%;
      margin-top: 30px;
      box-sizing: border-box;
      display: flex;
      justify-content: center;
      .previewImage {
        display: flex;
        flex-direction: column;
        img {
          max-height: 300px;
          object-fit: contain;
        }
      }
      .previewArrow {
        height: inherit;
        display: flex;
        align-items: center;
        cursor: pointer;
        color: var(--color-text-secondary);
        &.disabled {
          cursor: not-allowed;
          color: var(--color-text-disabled);
        }
        &:hover:not(.disabled) {
          opacity: 0.8;
        }
        i {
          font-size: 26px;
          &:first-child {
            margin-right: var(--space-3);
          }
          &:last-child {
            margin-left: var(--space-3);
          }
        }
      }
    }
    .previewInfo {
      width: 100%;
      margin-top: var(--space-3);
      display: flex;
      align-items: center;
      justify-content: space-between;
      span:first-child {
        color: var(--color-text-primary);

        & > span {
          color: var(--color-text-secondary);
        }
      }
      .icon {
        font-size: var(--font-xl);
        color: var(--color-error);
        cursor: pointer;
        &:hover {
          color: var(--color-error-hover);
        }
      }
    }

    .previewFooter {
      width: 100%;
      margin-top: var(--space-6);
      display: flex;
      align-items: center;
      justify-content: flex-end;
      button:first-child {
        margin-right: var(--space-4);
      }
    }
  }
`;

const CAMERA_STATUS = {
  CAMERA_PERMISSION: 0,
  CAMERA_OPENED: 1,
  CAMERA_PREVIEW: 2,
};

const MAX_PHOTO_COUNT = 10;

interface CameraProps {
  onOk: (files: File[]) => void;
  onClose?: (() => void) | undefined;
}

function PcUpload(props: CameraProps) {
  const [cameraStatus, setCameraStatus] = useState<number | null>(null);
  const [photoList, setPhotoList] = useState<File[]>([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasContextRef = useRef<CanvasRenderingContext2D | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const initCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraStatus(CAMERA_STATUS.CAMERA_PERMISSION);
          return;
        }

        // 请求摄像头权限
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        // 权限获取成功，设置状态和视频流
        streamRef.current = mediaStream;
        setCameraStatus(CAMERA_STATUS.CAMERA_OPENED);
      } catch (error) {
        console.log('获取摄像头权限失败:', error);
        setCameraStatus(CAMERA_STATUS.CAMERA_PERMISSION);
      }
    };

    initCamera();

    // 清理函数：组件卸载时停止视频流
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!(cameraStatus === CAMERA_STATUS.CAMERA_OPENED && streamRef.current && videoRef.current)) {
      return undefined;
    }

    const video = videoRef.current;

    video.srcObject = streamRef.current;
    // setAttribute 的第二参是 string；传 true 时 DOM 本来就会 ToString 成 'true'，
    // 写成 'true' 运行时一字不差，只是满足类型
    video.setAttribute('playsinline', 'true');
    video.disablePictureInPicture = true;
    video.play().catch(error => {
      console.log('播放视频失败:', error);
    });

    const handleLoadedMetadata = () => {
      if (!canvasRef.current || canvasContextRef.current) {
        return;
      }

      const canvas = canvasRef.current;
      const w = video.videoWidth || 1280;
      const h = video.videoHeight || 720;
      canvas.width = w;
      canvas.height = h;
      canvasContextRef.current = canvas.getContext('2d');
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [cameraStatus]);

  // 拍照功能
  const handleTakePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      return;
    }

    if (photoList.length >= MAX_PHOTO_COUNT) {
      alert(_l('拍照数量超出限制，一次最多拍摄%0张照片', MAX_PHOTO_COUNT), 3);
      return;
    }

    const ctx = canvasContextRef.current || canvas.getContext('2d');
    ctx!.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(blob => {
      const fileName = `Cam_${moment().format('yyyyMMDDHHmmss')}.jpg`;
      var file = new File([blob!], fileName, { type: 'image/jpeg', lastModified: Date.now() });
      setPhotoList([...photoList, file]);
    });
  };

  const handleComplete = () => {
    if (photoList.length) {
      props.onOk(photoList);
    }

    props.onClose && props.onClose();
  };

  const handleDelete = () => {
    const newPhotoList = photoList.filter((_i, index) => index !== previewIndex);
    setPhotoList(newPhotoList);

    if (_.isEmpty(newPhotoList)) {
      setCameraStatus(CAMERA_STATUS.CAMERA_OPENED);
    }
  };

  const renderContent = () => {
    if (cameraStatus === CAMERA_STATUS.CAMERA_PERMISSION) {
      return (
        <Fragment>
          <Icon icon="switch_camera" className="emptyIcon" />
          <span className="emptyTitle">{_l('请允许使用摄像头')}</span>
          <span className="emptyDesc">{_l('为了使用摄像头拍照，请允许本网站获取摄像头权限。')}</span>
        </Fragment>
      );
    }

    if (cameraStatus === CAMERA_STATUS.CAMERA_OPENED) {
      return (
        <Fragment>
          <video ref={videoRef} autoPlay playsInline />
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          <div className="cameraFooter">
            {photoList.length > 0 && (
              <div
                className="photoList"
                onClick={() => {
                  canvasContextRef.current = null;
                  setCameraStatus(CAMERA_STATUS.CAMERA_PREVIEW);
                  setPreviewIndex(0);
                }}
              >
                <Fragment>
                  <img src={URL.createObjectURL(_.last(photoList)!)} alt="photo" width="100%" height="100%" />
                  <div className="photoCount">{photoList.length}</div>
                </Fragment>
              </div>
            )}
            <button type="button" className="cameraButton" onClick={handleTakePhoto}>
              <Icon icon="camera_alt" />
            </button>
            {photoList.length > 0 && (
              <Button className="primary uploadButton" onClick={handleComplete} size="large">
                {_l('上传')}
              </Button>
            )}
          </div>
        </Fragment>
      );
    }

    if (cameraStatus === CAMERA_STATUS.CAMERA_PREVIEW) {
      const currentFile = photoList[previewIndex];
      const hasPrev = previewIndex > 0;
      const hasNext = previewIndex < photoList.length - 1;
      const goPrev = () => setPreviewIndex(i => (i > 0 ? i - 1 : i));
      const goNext = () => setPreviewIndex(i => (i < photoList.length - 1 ? i + 1 : i));

      return (
        <Fragment>
          <div className="previewHeader">{_l('预览')}</div>
          <div className="imagePreviewWrap">
            <div className={cx('previewArrow', { disabled: !hasPrev })} onClick={goPrev}>
              <Icon icon="arrow-left-border" />
            </div>
            {currentFile && (
              <div className="previewImage">
                <img src={URL.createObjectURL(currentFile)} alt={currentFile.name} />
                <div className="previewInfo">
                  <span>
                    {currentFile.name} <span>{(currentFile.size / 1024).toFixed(0)}KB</span>
                  </span>
                  <Icon icon="delete1" onClick={handleDelete} />
                </div>
              </div>
            )}
            <div className={cx('previewArrow', { disabled: !hasNext })} onClick={goNext}>
              <Icon icon="arrow-right-border" />
            </div>
          </div>

          <div className="previewFooter">
            <Button
              className="ghost"
              onClick={() => setCameraStatus(CAMERA_STATUS.CAMERA_OPENED)}
              disabled={photoList.length >= MAX_PHOTO_COUNT}
            >
              {_l('继续拍照')}
            </Button>
            <Button className="primary" onClick={handleComplete}>
              {_l('上传')}
            </Button>
          </div>
        </Fragment>
      );
    }

    return null;
  };

  return (
    <PcUploadModalWrap
      visible
      width={640}
      title={null}
      footer={null}
      centered={true}
      destroyOnClose={true}
      className="pcUploadModal"
      onCancel={() => {
        props.onClose && props.onClose();
      }}
      closeIcon={
        <Tooltip title={_l('关闭Esc')} placement="bottom">
          {cameraStatus === CAMERA_STATUS.CAMERA_OPENED ? (
            <Icon icon="delete_out" className="bgCloseIcon" />
          ) : (
            <Icon icon="close" className="closeIcon" />
          )}
        </Tooltip>
      }
    >
      <div className="pcUploadDialogContent">{renderContent()}</div>
    </PcUploadModalWrap>
  );
}

export default function openPcCamera(props: CameraProps) {
  return functionWrap(PcUpload, props);
}
