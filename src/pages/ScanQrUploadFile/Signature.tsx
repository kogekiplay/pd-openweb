import { useEffect, useRef, useState } from 'react';
import { omit } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Button, Signature } from 'ming-ui';
import attachmentAjax from 'src/api/attachment';
import { browserIsMobile } from 'src/utils/common';

const SignatureWrap = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: var(--space-3) max(15px, env(safe-area-inset-right, 0px))
    calc(var(--space-3) + env(safe-area-inset-bottom, 0px)) max(15px, env(safe-area-inset-left, 0px));
  box-sizing: border-box;
  .tip {
    font-size: var(--font-md);
    color: var(--color-text-title);
    font-weight: bold;
    margin-bottom: 10px;
  }
`;

const Content = styled.div`
  flex: 1;
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  .Button {
    flex: 1;
    border-radius: var(--radius-pill);
    height: 44px;
  }
`;

const SignatureComp = ({
  disabled,
  scanId,
  scanInfo,
  onComplete = () => {},
}: {
  disabled?: boolean;
  [key: string]: any;
}) => {
  const signatureRef = useRef<any>(undefined);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [started, setStarted] = useState(false);
  const [hideCanvas, setHideCanvas] = useState(false);
  const [isLandscape, setIsLandscape] = useState(window.innerWidth > window.innerHeight);

  // 阻止整个签名区域（含 padding）左滑触发 iOS 浏览器返回手势（仅 H5 环境）
  useEffect(() => {
    if (!browserIsMobile()) return undefined;

    const el = wrapRef.current;
    if (!el) return undefined;

    const blockSwipeBack = (e: Event) => {
      if ((e.target as Element).closest('button, a, [role="button"]')) return;
      e.stopPropagation();
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    ['touchstart', 'touchmove', 'touchend'].forEach(eventName => {
      el.addEventListener(eventName, blockSwipeBack, { passive: false });
    });

    return () => {
      ['touchstart', 'touchmove', 'touchend'].forEach(eventName => {
        el.removeEventListener(eventName, blockSwipeBack);
      });
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
      setHideCanvas(true);
      setTimeout(() => {
        setHideCanvas(false);
      }, 0);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <SignatureWrap ref={wrapRef}>
      <div className="tip">{_l('请在下方空白区域横向书写签名')}</div>
      <Content>
        {!hideCanvas && (
          <Signature
            ref={signatureRef}
            showButton={false}
            canvasStyle={
              isLandscape
                ? {
                    height: window.innerHeight - 32 - 24 - 36 - 31 - 10,
                  }
                : {}
            }
            onBegin={() => {
              setStarted(true);
            }}
          />
        )}
      </Content>
      <Footer>
        <Button
          type="ghostgray"
          disabled={disabled || !started || isUploading}
          onClick={() => {
            signatureRef.current.clear();
            setStarted(false);
          }}
        >
          {_l('重写')}
        </Button>
        <Button
          type="primary"
          disabled={disabled || !started || isUploading}
          onClick={() => {
            signatureRef.current.saveSignature(
              ({ url }: { url: string }) => {
                setIsUploading(true);
                attachmentAjax
                  .addScanAttachments({
                    attachmentScanSimpleDetail: [
                      {
                        fileUrl: url,
                        fileName: 'Sign',
                      },
                    ],
                    scanId,
                    ...omit(scanInfo, ['control']),
                  })
                  .then(res => {
                    if (res.excuteResult) {
                      onComplete();
                      alert(_l('上传成功'));
                    }
                  });
              },
              {
                getTokenFn: (files: { name: string; size?: number }[]) => {
                  return attachmentAjax.getScanUploadToken({
                    files,
                    scanId,
                    ...omit(scanInfo, ['control']),
                  });
                },
              },
            );
          }}
        >
          {_l('确定')}
        </Button>
      </Footer>
    </SignatureWrap>
  );
};

export default SignatureComp;

SignatureComp.propTypes = {
  disabled: PropTypes.bool,
  scanId: PropTypes.string.isRequired,
  scanInfo: PropTypes.shape({}),
  onComplete: PropTypes.func,
};
