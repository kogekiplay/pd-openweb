import { forwardRef, Fragment, memo, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { compatibleMDJS } from 'src/utils/project';
import type { Uploader, UploaderFile } from 'src/utils/uploader/types';
import UploadFiles from '../UploadFiles';

type UploadEntry = Parameters<NonNullable<ComponentProps<typeof UploadFiles>['setFiles']>>[0][number];
interface PhotoRecognitionProps {
  children?: ReactNode;
  projectId?: string | undefined;
  worksheetInfo?: object | undefined;
  setAiToastVisible: (visible: boolean) => void;
  setAiToastType: (type: 'uploading') => void;
  onGenerateRecord?:
    { create(data: { filesList?: UploadEntry[] | undefined; text?: string | undefined }): void }['create'] | undefined;
  onAbort?: (() => void) | undefined;
  closeMingoCreationImmediate?: (() => void) | undefined;
}
interface PhotoRecognitionRef {
  handleAppUpload: () => void;
  openCamera: () => void;
}
interface UploadHandle {
  clearUploadFiles(): void;
  uploader?: { upload?: Element | null | undefined } | null | undefined;
}

const PhotoRecognition = forwardRef<PhotoRecognitionRef, PhotoRecognitionProps>((props, ref) => {
  const {
    children,
    setAiToastVisible,
    setAiToastType,
    onGenerateRecord = () => {},
    onAbort = () => {},
    closeMingoCreationImmediate = () => {},
  } = props;
  const propsRef = useRef(props);
  const uploadFilesRef = useRef<UploadHandle | null>(null);
  const [uploadSessionId, setUploadSessionId] = useState('');
  // 已文件列表
  const existingFilesRef = useRef<UploadEntry[]>([]);

  const setFiles = (files: UploadEntry[]) => {
    existingFilesRef.current = files;
  };

  const clearUploadFiles = () => {
    existingFilesRef.current = [];
    uploadFilesRef.current?.clearUploadFiles?.();
  };

  const handleAppUpload = () => {
    compatibleMDJS('chooseImage', {
      sessionId: uploadSessionId,
      count: 5,
      mediaType: 'image',
      format: ['jpg', 'jpeg', 'png', 'heic'],
      knowledge: false,
      success: (res: { sessionId: string; completed?: UploadEntry[]; error?: unknown; uploading?: boolean }) => {
        const { sessionId, completed, error, uploading } = res;
        setUploadSessionId(sessionId);
        if (completed?.length) {
          closeMingoCreationImmediate();
          onGenerateRecord({ filesList: completed });
        }

        if (!uploading && error) {
          alert(_l('上传失败'), 2);
        }
      },
      cancel: () => {},
    });
  };

  const handleUploaded = (up: Uploader, file: UploaderFile) => {
    up.disableBrowse(false);
    // 更新 ref 中的文件列表
    existingFilesRef.current = existingFilesRef.current.map(f =>
      f.id === file.id ? { ...f, status: 'uploaded', url: file.url, file: { id: file.id, url: file.url } } : f,
    );

    const allHaveUrl = existingFilesRef.current.every(f => !!f.url);

    if (existingFilesRef.current.length && allHaveUrl) {
      onGenerateRecord({ filesList: existingFilesRef.current });
      clearUploadFiles();
    }
  };

  const getFileInput = () => {
    const uploader = uploadFilesRef.current?.uploader;

    if (uploader) {
      return uploader.upload?.nextElementSibling?.firstElementChild as HTMLInputElement | null | undefined;
    }

    return null;
  };

  const openCamera = () => {
    const fileInput = getFileInput();
    if (!fileInput) return;

    if (!fileInput.hasAttribute('capture')) {
      fileInput.setAttribute('capture', 'environment');
    }

    fileInput.click();
  };

  useEffect(() => {
    return () => {
      clearUploadFiles();
      onAbort();
    };
  }, []);

  useEffect(() => {
    propsRef.current = props;
  }, [props]);

  useImperativeHandle(ref, () => ({
    handleAppUpload,
    openCamera,
  }));

  return (
    <Fragment>
      {window.isMingDaoApp ? (
        <div onClick={handleAppUpload}>{children}</div>
      ) : (
        <UploadFiles
          ref={uploadFilesRef}
          setFiles={setFiles}
          onAdd={up => {
            closeMingoCreationImmediate();
            setAiToastType('uploading');
            setAiToastVisible(true);
            up.disableBrowse();
          }}
          onUploaded={handleUploaded}
          onError={() => {
            clearUploadFiles();
            setAiToastVisible(false);
          }}
        >
          {children}
        </UploadFiles>
      )}
    </Fragment>
  );
});

export default memo(PhotoRecognition);
