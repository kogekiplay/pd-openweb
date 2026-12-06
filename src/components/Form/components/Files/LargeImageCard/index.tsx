import { Fragment, useEffect, useState } from 'react';
import { Icon, LoadDiv } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import RegExpValidator from 'src/utils/expression';
import { loadImage } from '../utils';
import './index.less';

type PreviewEvent = import('react').MouseEvent<HTMLElement>;

const LargeImageCard = (props: { isMobile?: boolean | undefined; previewUrl: string; onPreview: (event: PreviewEvent) => void }) => {
  const { isMobile, previewUrl, onPreview } = props;
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    loadImage(previewUrl)
      .then(() => {
        setLoading(false);
      })
      .catch(() => {
        setIsError(true);
        setLoading(false);
      });
  }, [previewUrl]);

  return (
    <div className="attachmentLargeImageCard">
      {loading ? (
        <LoadDiv />
      ) : (
        <Fragment>
          {isError ? (
            <div className="flexRow alignItemsCenter pAll10">
              <div style={{ width: 21, height: 24 }} className="fileIcon fileIcon-img" />
              <div className="mLeft10 textSecondary">{_l('图片过大，加载失败')}</div>
            </div>
          ) : (
            <img
              className="w100"
              src={previewUrl}
              onClick={() => {
                if (isMobile) {
                  (onPreview as (event?: PreviewEvent) => void)();
                }
              }}
            />
          )}
          {!isMobile && (
            <div className="mask">
              <div className="preview flexRow alignItemsCenter justifyContentCenter" onClick={onPreview}>
                <Tooltip title={_l('展开')} placement="bottom">
                  <Icon className="Font17 pointer" icon="worksheet_enlarge" />
                </Tooltip>
              </div>
            </div>
          )}
        </Fragment>
      )}
    </div>
  );
};

interface ImageCardProps<File> {
  data: File;
  isMobile?: boolean | undefined;
  isMdFile?: boolean | undefined;
  isKc?: boolean | undefined;
  isUrlPreview?: boolean | undefined;
  url?: string | undefined;
  browse?: boolean | undefined;
  onMDPreview?: (file: File) => void;
  onKCPreview?: (file: File) => void;
  onPreview?: (file: File) => void;
}

export default <File extends { fileExt?: string | undefined; ext?: string | undefined; previewUrl?: string | undefined; viewUrl?: string | undefined }>(props: ImageCardProps<File>) => {
  const { data, ...otherProps } = props;
  const { isMdFile, isKc, isUrlPreview } = props;
  const isPicture = isMdFile
    ? RegExpValidator.fileIsPicture(data.fileExt || data.ext)
    : RegExpValidator.fileIsPicture(data.fileExt);

  if (!isPicture) {
    return <div />;
  }

  if (isMdFile) {
    const { browse, onMDPreview } = props;
    const previewUrl = isUrlPreview
      ? data.previewUrl
      : data.previewUrl!.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, `imageView2/0`);
    return (
      <LargeImageCard
        {...otherProps}
        previewUrl={previewUrl!}
        onPreview={e => {
          e.stopPropagation();
          browse ? onMDPreview!(data) : alert(_l('您权限不足，无法预览，请联系管理员或文件上传者'), 3);
        }}
      />
    );
  } else {
    const { url, onKCPreview, onPreview } = props;
    const previewImageUrl = isKc
      ? data.viewUrl
      : isUrlPreview
        ? url
        : url!.indexOf('imageView2') > -1
          ? url!.replace(/imageView2\/\d\/w\/\d+\/h\/\d+(\/q\/\d+)?/, 'imageView2/0')
          : url + `${url!.includes('?') ? '&' : '?'}imageView2/0`;
    return (
      <LargeImageCard
        {...otherProps}
        previewUrl={previewImageUrl!}
        onPreview={() => {
          isKc ? onKCPreview!(data) : onPreview!(data);
        }}
      />
    );
  }
};
