import { forwardRef, Fragment, useImperativeHandle, useRef, useState } from 'react';
import { useCallback } from 'react';
import styled from 'styled-components';
import { Icon, QiniuUpload } from 'ming-ui';
import { humanFileSize } from 'src/pages/kc/utils';

const Con = styled.div`
  position: relative;
  font-size: var(--font-md);
  cursor: pointer;
  display: flex;
  align-items: center;
  .icon {
    color: var(--color-text-secondary);
    font-size: var(--font-lg);
  }
  .hint {
    font-size: var(--font-xs);
    color: var(--color-text-tertiary);
    margin-left: 6px;
  }
  .delete {
    margin-left: 10px;
    visibility: hidden;
  }
  &.init {
    .hint {
      visibility: hidden;
    }
  }
  &.uploaded {
    .hint {
      color: var(--color-text-primary);
    }
  }
  &.uploading {
    .loading {
      animation: rotate 0.6s linear infinite;
    }
  }
  &:hover {
    .imagePreview,
    .delete,
    .hint {
      visibility: visible;
    }
  }
`;

const ImagePreview = styled.div`
  position: absolute;
  left: 22px;
  bottom: 22px;
  background: var(--color-background-primary);
  border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
  border: 2px solid var(--color-border-secondary);
  display: flex;
  justify-content: center;
  align-items: center;
  visibility: hidden;
  img {
    max-width: 240px;
    max-height: 90px;
    object-fit: contain;
  }
`;

function UploadImage(
  { dropElementId, dropElement, onUploaded = () => {}, onBegin = () => {}, onError = () => {} }: any,
  ref: any,
) {
  const uploaderRef = useRef<QiniuUpload | null>(null);
  const [status, setStatus] = useState('init'); // init, uploading, uploaded
  const [file, setFile] = useState<import('src/utils/uploader/types').UploaderFile | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const handleClear = useCallback(() => {
    setFile(null);
    setStatus('init');
    setImagePreviewUrl('');
    try {
      uploaderRef.current!.uploader!.disableBrowse(false);
    } catch (err) {
      console.error(err);
    }
  }, []);
  useImperativeHandle(ref, () => ({
    clear: handleClear,
  }));
  return (
    dropElement && (
      <QiniuUpload
        ref={uploaderRef}
        options={{
          type: 32,
          multi_selection: false,
          drop_element: dropElementId,
          paste_element: dropElementId,
          filters: {
            mime_types: [{ title: 'image', extensions: 'jpg,jpeg,png' }],
          },
          max_file_size: '5m',
          error_callback: () => {
            handleClear();
            alert(_l('有不合法的文件格式，请重新选择图片上传'), 3);
            return;
          },
        }}
        bucket={4}
        onUploaded={(_up, file) => {
          setStatus('uploaded');
          onUploaded({
            url: file.url,
            name: file.name,
            size: file.size,
          });
        }}
        onAdd={(up, files) => {
          setStatus('uploading');
          setFile(files[0]!);
          setImagePreviewUrl(window.URL.createObjectURL(files[0]!.getNative()));
          up.disableBrowse();
          onBegin();
        }}
        onError={(up, err) => {
          if (!err.uploadErrorHandled) {
            alert(_l('上传失败'), 2);
          }

          handleClear();
          up.disableBrowse(false);
          onError();
        }}
      >
        <Con className={status}>
          {status === 'init' && (
            <Fragment>
              <Icon icon="upload_pictures" />
              <span className="hint">{_l('上传图片，不超过3MB')}</span>
            </Fragment>
          )}
          {status === 'uploading' && file && (
            <Fragment>
              <Icon icon="loading_button" className="loading" />
              <span className="hint">{_l('正在上传 %0', `${file.name} (${humanFileSize(file.size)})`)}</span>
            </Fragment>
          )}
          {status === 'uploaded' && file && (
            <Fragment>
              {imagePreviewUrl && (
                <ImagePreview className="imagePreview">
                  <img src={imagePreviewUrl} alt={file.name} />
                </ImagePreview>
              )}
              <Icon icon="custom_insert_photo" />
              <span className="hint">{`${file.name} (${humanFileSize(file.size)})`}</span>
              <Icon icon="trash" className="delete" onClick={handleClear} />
            </Fragment>
          )}
        </Con>
      </QiniuUpload>
    )
  );
}

export default forwardRef(UploadImage);
