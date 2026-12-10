import { Fragment, memo, useCallback, useEffect, useRef, useState } from 'react';
import { Popup } from 'antd-mobile';
import axios from 'axios';
import type { MouseEvent } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import _ from 'lodash';
// signature_pad 5 的 exports 映射只有 '.'，深子路径 dist/signature_pad 已被封死。
import SignaturePad, { type BasicPoint } from 'signature_pad';
import styled from 'styled-components';
import { Button, Icon } from 'ming-ui';
import accountSettingAjax from 'src/api/accountSetting';
import { INK_LIGHT_HEX } from 'src/common/theme/palette';
import previewAttachments from 'src/components/previewAttachments/previewAttachments';
import { getToken } from 'src/utils/common';
import { requireBase64FileToken } from 'src/utils/commonRequestBoundary';
import { compatibleMDJS } from 'src/utils/project';
import { ensurePngSignatureUrl, stripFileUrlSignature } from 'src/utils/signature';
import 'rc-trigger/assets/index.css';

const Footer = styled.div`
  display: flex;
  justify-content: ${props => (props.canUseLast ? 'space-between;' : 'flex-end;')};
  align-items: center;
  padding: 11px var(--space-5);
  border-top: 1px solid var(--color-border-primary);

  .clearSignature {
    margin-right: var(--space-5);
    color: var(--color-text-tertiary);
    cursor: pointer;
  }
  .lastSignature {
    color: var(--color-primary-text);
  }
`;

const SignaturePopup = styled(Popup)`
  &.mobileSignatureModal {
    .adm-popup-body-position-bottom {
      width: 100vw;
      max-width: 100vw;
    }
    .signatureHeader {
      flex-shrink: 0;
      align-items: center;
      .signatureHeaderAction {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        flex-shrink: 0;
        cursor: pointer;
      }
    }
    .signatureCanvasWrap {
      width: calc(100% - var(--space-4) * 2);
      margin: 0 var(--space-4) var(--space-3);
      box-sizing: border-box;
      overflow: hidden;
      touch-action: none;
      background: var(--color-white);
      border: 1px solid var(--color-border-primary);
      border-radius: var(--radius-sm);
    }
    .signatureCanvas {
      display: block;
      width: 100%;
      height: 100%;
      background: var(--color-white);
      touch-action: none;
    }
    .lastSignatureImg {
      display: block;
      background: var(--color-white);
      object-fit: contain;
    }
    ${Footer} {
      flex-shrink: 0;
    }
  }
  &.mobileSignatureModal:not(.landscapeSignatureModal) {
    .signatureCanvasWrap {
      flex: 0 0 200px;
      height: 200px;
    }
  }
  &.landscapeSignatureModal {
    .adm-popup-body-position-left {
      width: 100dvw;
      height: 100dvh;
      max-width: 100dvw;
      max-height: 100dvh;
      overflow: hidden;
      background: var(--color-background-card);
    }
    .adm-popup-body-position-bottom {
      height: 100dvh;
      max-width: 100dvw;
      max-height: 100dvh;
      box-sizing: border-box;
      padding-top: env(safe-area-inset-top, 0px);
      padding-right: env(safe-area-inset-right, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px) !important;
      padding-left: env(safe-area-inset-left, 0px);
      border-radius: 0 !important;
    }
    .signaturePopupBody {
      width: 100%;
      height: 100%;
      min-height: 0;
      max-height: none;
      overflow: hidden;
    }
    .signatureHeader {
      position: relative;
      z-index: 1;
      flex-shrink: 0;
      background: var(--color-background-card);
    }
    .signatureCanvasWrap {
      flex: 1 1 auto;
      min-height: 0;
    }
    ${Footer} {
      position: relative;
      z-index: 1;
      flex-shrink: 0;
      background: var(--color-background-card);
    }
  }
`;

const HorizontalSignatureContent = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding-top: env(safe-area-inset-right, 0px);
  padding-right: env(safe-area-inset-bottom, 0px);
  padding-bottom: env(safe-area-inset-left, 0px);
  padding-left: env(safe-area-inset-top, 0px);
  transform: rotate(90deg);
  transform-origin: top left;
  height: ${props => `${props.height}px`};
  width: ${props => `${props.width}px`};
  left: ${props => `${props.height}px`};
  background: var(--color-background-card);
`;

const getViewportSize = () => {
  const viewport = window.visualViewport;

  return {
    width: Math.round((viewport && viewport.width) || window.innerWidth || document.documentElement.clientWidth),
    height: Math.round((viewport && viewport.height) || window.innerHeight || document.documentElement.clientHeight),
    offsetTop: Math.round((viewport && viewport.offsetTop) || 0),
    offsetLeft: Math.round((viewport && viewport.offsetLeft) || 0),
  };
};

const getIsViewportLandscape = () => {
  const { width, height } = getViewportSize();

  return width > height;
};

const getOffsetToParent = (element: HTMLElement, parent: HTMLElement) => {
  let left = 0;
  let top = 0;
  let current: HTMLElement | null = element;

  while (current && current !== parent) {
    left += current.offsetLeft || 0;
    top += current.offsetTop || 0;
    current = current.offsetParent as HTMLElement | null;
  }

  return { left, top };
};

type SignatureProps = FormControl & {
  value?: string | undefined;
  onChange: (url: string) => void;
  onClose?: (() => void) | undefined;
  onlySignature?: boolean | undefined;
  disabled?: boolean | undefined;
  worksheetId?: string | undefined;
  projectId?: string | undefined;
  flag?: unknown;
  formData?: FormControl[] | undefined;
};
type PreviousSignature = { url: string };

const Signature = (props: SignatureProps) => {
  const {
    flag,
    value,
    advancedSetting: { uselast } = {},
    onlySignature,
    controlId,
    formData,
    projectId,
    appId,
    worksheetId,
    disabled,
  } = props;
  const signatureRef = useRef<HTMLCanvasElement | null>(null);
  const signatureContentRef = useRef<HTMLDivElement | null>(null);
  const signaturePad = useRef<SignaturePad | null>(null);
  const removeCanvasTouchBlockRef = useRef<(() => void) | null>(null);
  const resizeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const keepSignatureOnInitRef = useRef(false);
  const signatureDataUrlRef = useRef('');
  const restoringSignatureRef = useRef(false);
  const initCanvasRef = useRef<(() => void) | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [popupVisible, setPopupVisible] = useState(false);
  const [isLandscape, setIsLandscape] = useState(
    typeof window === 'undefined' ? false : window.innerWidth > window.innerHeight,
  );
  const [lastInfo, setLastInfo] = useState<PreviousSignature | null>(null);
  const [viewportSize, setViewportSize] = useState(getViewportSize);
  const isAutoLandscape = isLandscape && viewportSize.width > viewportSize.height;
  const isRotateLandscape = isLandscape && !isAutoLandscape;
  const signaturePopupBodyStyle = isLandscape
    ? {
        width: viewportSize.width,
        height: viewportSize.height,
        top: viewportSize.offsetTop,
        left: viewportSize.offsetLeft,
        bottom: isAutoLandscape ? 'auto' : undefined,
      }
    : undefined;

  const resetSignaturePopupState = () => {
    setIsEdit(false);
    setIsLandscape(false);
    setLastInfo(null);
    signaturePad.current && signaturePad.current.clear();
    keepSignatureOnInitRef.current = false;
    signatureDataUrlRef.current = '';
    restoringSignatureRef.current = false;
  };

  const closePopup = () => {
    setPopupVisible(false);
    resetSignaturePopupState();
    props.onClose && props.onClose();
  };

  const cacheCurrentSignature = useCallback(() => {
    if (restoringSignatureRef.current) {
      return signatureDataUrlRef.current;
    }

    if (signaturePad.current && !signaturePad.current.isEmpty()) {
      signatureDataUrlRef.current = signaturePad.current.toDataURL('image/png');
    }

    return signatureDataUrlRef.current;
  }, []);

  const initCanvas = useCallback(() => {
    const canvas = signatureRef.current;

    if (!canvas) return;

    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;

    if (!width || !height) {
      clearTimeout(resizeTimerRef.current!);
      resizeTimerRef.current = setTimeout(() => {
        initCanvasRef.current && initCanvasRef.current();
      }, 100);
      return;
    }

    const previousSignature = keepSignatureOnInitRef.current ? cacheCurrentSignature() : '';
    keepSignatureOnInitRef.current = false;
    restoringSignatureRef.current = false;

    removeCanvasTouchBlockRef.current && removeCanvasTouchBlockRef.current();
    if (signaturePad.current) {
      signaturePad.current.off();
      signaturePad.current = null;
    }

    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.getContext('2d')!.scale(ratio, ratio);

    // signature_pad 4 起把 onBegin/onEnd 从构造选项改成了事件（类继承 SignatureEventTarget）。
    // v5 的 Options 里已经没有这两个键，留着会被静默忽略——「已编辑」状态不置位、
    // 且落笔结束后不再缓存签名。事件名实测为 beginStroke / endStroke。
    signaturePad.current = new SignaturePad(canvas, {
      penColor: INK_LIGHT_HEX,
      throttle: 8,
      minDistance: 3,
    });
    signaturePad.current.addEventListener('beginStroke', () => {
      requestAnimationFrame(() => setIsEdit(true));
    });
    signaturePad.current.addEventListener('endStroke', () => {
      requestAnimationFrame(cacheCurrentSignature);
    });

    if (previousSignature) {
      restoringSignatureRef.current = true;
      // v5 的 fromDataURL 改成返回 Promise、不再接受第三个回调参数——旧写法那个回调
      // 会被静默忽略，导致 restoringSignatureRef 一直为 true、横屏恢复后交出过期签名。
      signaturePad.current.fromDataURL(previousSignature, { width, height, ratio: 1 }).then(() => {
        restoringSignatureRef.current = false;
        signatureDataUrlRef.current = previousSignature;
      });
    }

    if (isRotateLandscape) {
      // _createPoint 在 signature_pad 5 里是 private（.d.ts 里只剩一个没有类型的名字），横屏要改写它的坐标换算
      // 只能覆盖这个私有方法。签名照 v5 源码写：_createPoint(x, y, pressure): Point，Point 实现了导出的 BasicPoint。
      const pad = signaturePad.current as unknown as {
        _createPoint: (x: number, y: number, pressure: number) => BasicPoint;
      };
      const createPoint = pad._createPoint.bind(pad);

      // v5 的内部调用是 _createPoint(event.x, event.y, event.pressure)，比早先多了第三个
      // 压感参数。原来的两参覆盖会把 pressure 丢成 undefined，笔画粗细就不再随压感变化，
      // 所以这里把它原样透传下去。
      pad._createPoint = (clientX, clientY, pressure) => {
        const content = signatureContentRef.current;

        if (!content) {
          return createPoint(clientX, clientY, pressure);
        }

        const contentRect = content.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        const canvasOffset = getOffsetToParent(canvas, content);
        const canvasX = clientY - contentRect.top - canvasOffset.left;
        const canvasY = contentRect.right - clientX - canvasOffset.top;

        return createPoint(
          canvasRect.left + Math.max(0, Math.min(width, canvasX)),
          canvasRect.top + Math.max(0, Math.min(height, canvasY)),
          pressure,
        );
      };
    }

    // 阻止签名时点到手机左侧触发浏览器返回
    const blockSwipeBack = (e: Event) => {
      e.stopPropagation();
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    ['touchstart', 'touchmove', 'touchend'].forEach(eventName => {
      canvas.addEventListener(eventName, blockSwipeBack, { passive: false });
    });

    removeCanvasTouchBlockRef.current = () => {
      ['touchstart', 'touchmove', 'touchend'].forEach(eventName => {
        canvas.removeEventListener(eventName, blockSwipeBack);
      });
    };
  }, [cacheCurrentSignature, isRotateLandscape]);

  initCanvasRef.current = initCanvas;

  const resizeCanvas = useCallback(() => {
    clearTimeout(resizeTimerRef.current!);
    resizeTimerRef.current = setTimeout(() => {
      const nextIsLandscape = getIsViewportLandscape();

      setViewportSize(getViewportSize());

      if (!lastInfo) {
        cacheCurrentSignature();
      }

      if (nextIsLandscape !== isLandscape) {
        setIsLandscape(nextIsLandscape);
        if (!lastInfo) {
          keepSignatureOnInitRef.current = true;
        }

        return;
      }

      if (lastInfo) return;
      keepSignatureOnInitRef.current = true;

      requestAnimationFrame(() => {
        requestAnimationFrame(initCanvas);
      });
    }, 100);
  }, [initCanvas, isLandscape, lastInfo]);

  const switchSignatureDirection = (event: MouseEvent) => {
    event.stopPropagation();
    if (getIsViewportLandscape()) return;
    if (!lastInfo) {
      cacheCurrentSignature();
    }

    keepSignatureOnInitRef.current = true;
    setIsLandscape(!isLandscape);
    setViewportSize(getViewportSize());
  };

  const saveSignature = (event?: MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }

    if (lastInfo) {
      setPopupVisible(false);
      resetSignaturePopupState();
      // 同 Desktop：不要原样透传上次签名，先归一成 .png。见 utils/signature.ts 的说明。
      ensurePngSignatureUrl(lastInfo.url, { projectId, appId, worksheetId } as Parameters<typeof ensurePngSignatureUrl>[1]).then(props.onChange);
      return;
    }

    if ((!signaturePad.current || signaturePad.current.isEmpty()) && !signatureDataUrlRef.current) {
      return alert(_l('请先完成签名'), 2);
    }

    const data = cacheCurrentSignature();

    if (!data) {
      return alert(_l('请先完成签名'), 2);
    }

    getToken([{ bucket: 4, ext: '.png' }], 10, {
      projectId,
      appId,
      worksheetId,
    })
      .then(res => {
        if (!Array.isArray(res)) {
          alert(res.error);
        } else {
          const token = requireBase64FileToken(res);
          const url = `${md.global.FileStoreConfig.uploadHost}/putb64/-1/key/${btoa(token.key)}`;
          axios
            .post(url, data.split(',')[1], {
              headers: {
                'Content-Type': 'application/octet-stream',
                Authorization: `UpToken ${token.uptoken}`,
              },
            })
            .then(() => {
              setPopupVisible(false);
              resetSignaturePopupState();

              // 同 Desktop：存进字段和 editSign 的都必须是裸 URL，不能带读时签名。
              const signUrl = stripFileUrlSignature(token.url || '');

              if (window.isPublicWorksheet || _.get(window, 'shareState.isPublicWorkflowRecord')) {
                props.onChange(signUrl);
              } else {
                accountSettingAjax.editSign({ url: signUrl }).then(result => {
                  if (result) {
                    props.onChange(signUrl);
                  }
                });
              }
            })
            .catch(error => {
              console.log(error);
              alert(_l('保存失败!'), 2);
            });
        }
      })
      .catch((error: unknown) => {
        console.error(error);
        alert(_l('保存失败!'), 2);
      });
  };

  const useLastSignature = () => {
    accountSettingAjax.getSign().then(res => {
      if (!res.url) return alert(_l('暂无签名记录'), 3);
      setIsEdit(true);
      signatureDataUrlRef.current = '';
      restoringSignatureRef.current = false;
      setLastInfo(res);
    });
  };

  const clear = () => {
    const hadLastInfo = !!lastInfo;

    signaturePad.current && signaturePad.current.clear();
    signatureDataUrlRef.current = '';
    restoringSignatureRef.current = false;
    setIsEdit(false);
    setLastInfo(null);

    if (hadLastInfo) {
      setTimeout(initCanvas, 100);
    }
  };

  const removeSignature = (e: MouseEvent) => {
    e.stopPropagation();
    props.onChange('');
    signatureDataUrlRef.current = '';
    restoringSignatureRef.current = false;
    setIsEdit(false);
    setLastInfo(null);
  };

  const preview = (e: MouseEvent) => {
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();

    compatibleMDJS('previewSignature', { url: value }, () => {
      previewAttachments({
        attachments: [
          {
            previewType: 1,
            ext: 'png',
            name: 'signature.png',
            previewAttachmentType: 'QINIU',
            path: value,
          },
        ],
        index: 0,
        callFrom: 'player',
        hideFunctions: location.href.indexOf('/public/') > -1 ? ['editFileName', 'download'] : ['editFileName'],
      });
    });
  };

  const openSignature = () => {
    const control = _.find(formData, { controlId }) || {};
    if (!window['MDJS'] || !window['MDJS'].signature) return;
    window['MDJS'].signature({
      control,
      success: (res: { signature: { url: string } }) => {
        var { url } = res.signature;
        props.onChange(url);
      },
      cancel: (res: { errMsg: string }) => {
        const { errMsg } = res;

        if (!(errMsg.includes('cancel') || errMsg.includes('canceled'))) {
          window.nativeAlert(JSON.stringify(res));
        }
      },
    });
  };

  const renderFooter = () => {
    const canUseLast =
      uselast === '1' && !(window.isPublicWorksheet || _.get(window, 'shareState.isPublicWorkflowRecord'));

    return (
      <Footer canUseLast={canUseLast}>
        {canUseLast && (
          <div className="lastSignature" onClick={useLastSignature}>
            {_l('使用上次签名')}
          </div>
        )}
        <div className="flexCenter">
          {isEdit && (
            <div className="clearSignature" onClick={clear}>
              {_l('清除')}
            </div>
          )}
          <Button disabled={!isEdit} onClick={saveSignature} size="small">
            {_l('确认')}
          </Button>
        </div>
      </Footer>
    );
  };

  const renderSignature = () => {
    const signatureContent = (
      <div className="signaturePopupBody flexColumn leftAlign">
        <div className="signatureHeader flexRow pTop15 pLeft20 pRight12 pBottom8">
          <div className="Font18 textPrimary flex bold ellipsis">{_l('请在下方空白区域横向书写签名')}</div>
          {!isAutoLandscape && (
            <span className="signatureHeaderAction mRight4" onClick={switchSignatureDirection}>
              <Icon className="Font20 textTertiary" icon={isLandscape ? 'close_fullscreen' : 'task-new-fullscreen'} />
            </span>
          )}
          <span className="signatureHeaderAction" onClick={closePopup}>
            <Icon icon="close" className="textTertiary Font20" />
          </span>
        </div>
        {lastInfo ? (
          <div className="signatureCanvasWrap flex">
            <img src={lastInfo.url} className="lastSignatureImg w100 h100" />
          </div>
        ) : (
          <div className="signatureCanvasWrap flex">
            <canvas ref={signatureRef} id="signatureCanvas" className="signatureCanvas"></canvas>
          </div>
        )}
        {renderFooter()}
      </div>
    );

    return (
      <Fragment>
        <div
          className="customFormControlBox customFormButton"
          onClick={e => {
            if (window.isMingDaoApp) {
              openSignature();
            } else {
              resetSignaturePopupState();

              setPopupVisible(true);
              setViewportSize(getViewportSize());
              setIsLandscape(getIsViewportLandscape());
              e.nativeEvent.stopImmediatePropagation();
            }
          }}
        >
          <Icon icon="e-signature" />
          <span>{_l('添加签名')}</span>
        </div>

        <SignaturePopup
          visible={popupVisible}
          position={isRotateLandscape ? 'left' : 'bottom'}
          bodyStyle={signaturePopupBodyStyle}
          className={`mobileModal topRadius mobileSignatureModal ${isLandscape ? 'landscapeSignatureModal' : ''}`}
        >
          {isRotateLandscape ? (
            <HorizontalSignatureContent
              ref={signatureContentRef}
              height={viewportSize.width}
              width={viewportSize.height}
            >
              {signatureContent}
            </HorizontalSignatureContent>
          ) : (
            signatureContent
          )}
        </SignaturePopup>
      </Fragment>
    );
  };

  useEffect(() => {
    if (!value) {
      setIsEdit(false);
      setLastInfo(null);
      signatureDataUrlRef.current = '';
      restoringSignatureRef.current = false;
    }
  }, [flag, value]);

  useEffect(() => {
    return () => {
      removeCanvasTouchBlockRef.current && removeCanvasTouchBlockRef.current();
      signaturePad.current && signaturePad.current.off();
      clearTimeout(resizeTimerRef.current!);
    };
  }, []);

  useEffect(() => {
    if (!popupVisible) return undefined;

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', resizeCanvas);
    window.visualViewport && window.visualViewport.addEventListener('resize', resizeCanvas);
    window.visualViewport && window.visualViewport.addEventListener('scroll', resizeCanvas);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('orientationchange', resizeCanvas);
      window.visualViewport && window.visualViewport.removeEventListener('resize', resizeCanvas);
      window.visualViewport && window.visualViewport.removeEventListener('scroll', resizeCanvas);
      clearTimeout(resizeTimerRef.current!);
    };
  }, [lastInfo, popupVisible, resizeCanvas]);

  useEffect(() => {
    if (!popupVisible || lastInfo) return undefined;

    const timer = setTimeout(initCanvas, 300);

    return () => clearTimeout(timer);
  }, [initCanvas, isLandscape, lastInfo, popupVisible]);

  // 只读
  if (disabled) {
    return (
      <div
        className="cardWrap signatureCard"
        onClick={preview}
        style={{ height: '130px', backgroundImage: `url(${value})` }}
      />
    );
  }

  if (onlySignature) {
    return renderSignature();
  }

  return (
    <Fragment>
      {value ? (
        <div
          className="cardWrap signatureCard"
          onClick={e => {
            value && preview(e);
            e.nativeEvent.stopImmediatePropagation();
          }}
          style={{ height: '130px', backgroundImage: `url(${value})` }}
        >
          <Icon icon="cancel" className="removeBtn" onClick={removeSignature} />
        </div>
      ) : (
        renderSignature()
      )}
    </Fragment>
  );
};

export default memo(Signature);
