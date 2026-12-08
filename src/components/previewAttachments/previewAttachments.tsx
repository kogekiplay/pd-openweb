import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';

type PreviewProps = React.ComponentProps<typeof import('src/pages/kc/common/AttachmentsPreview').default>;
type PreviewOptions = PreviewProps['options'] & { closeCallback?: (() => void) | undefined };

const previewAttachments = async function (options: PreviewOptions, extra?: PreviewProps['extra']) {
  let container: HTMLDivElement | undefined;
  let root: ReturnType<typeof createRootWithAntdConfig> | undefined;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try {
      root?.unmount();
    } catch (error) {
      console.error(error);
    } finally {
      container?.remove();
    }
    try {
      if (typeof options.closeCallback === 'function') options.closeCallback();
    } catch (error) {
      console.error(error);
    }
  };

  try {
    const { default: AttachmentsPreview } = await import('src/pages/kc/common/AttachmentsPreview');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRootWithAntdConfig(container);
    root.render(<AttachmentsPreview extra={extra || {}} options={options} onClose={close} />);
  } catch (error) {
    close();
    console.error(error);
    alert(_l('附件预览加载失败，请重新打开预览'), 2);
  }
};

export default previewAttachments;

/**
 * 把裸 URL（或 URL 数组）包成预览组件要的 attachments 形状。
 * 【会就地改 options】下面直接往 options.attachments 上写，再整个交给预览组件，
 * 所以字段既有入参也有出参。
 */
export const transformQiniuUrl = (
  file: string | string[],
  options: {
    index?: number;
    attachments?: unknown[];
    showThumbnail?: boolean;
    hideFunctions?: string[];
    disableDownload?: boolean;
    name?: string;
    ext?: string;
    closeCallback?: () => void;
    [key: string]: unknown;
  } = {},
) => {
  options = {
    index: 0,
    attachments: [],
    showThumbnail: true,
    hideFunctions: options.disableDownload ? ['editFileName', 'download', 'share', 'saveToKnowlege'] : ['editFileName'],
    ...options,
  };

  if (typeof file === 'string') {
    options.attachments = [
      {
        previewAttachmentType: 'QINIU',
        name: options.name || _l('图片预览'),
        path: file,
        privateDownloadUrl: file,
        ext: options.ext || (file.match(/\.(\w+)$/) || '')[1],
      },
    ];
  } else if (typeof file === 'object' && file.length) {
    options.attachments = file.map(f => ({
      previewAttachmentType: 'QINIU',
      name: _l('图片预览') + ((f.match(/\.(\w+)$/) || '')[1] || ''),
      path: f,
      ext: options.ext || (f.match(/\.(\w+)$/) || '')[1],
    }));
  }

  return options;
};
