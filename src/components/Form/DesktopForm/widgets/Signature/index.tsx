import { useCallback, useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import axios from 'axios';
import type { MouseEvent, ReactElement } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import cx from 'classnames';
import _, { get } from 'lodash';
// signature_pad 5 的 exports 映射只有 '.'，深子路径 dist/signature_pad 已被封死。
import SignaturePad from 'signature_pad';
import styled from 'styled-components';
import { Button, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import ClickAway from 'ming-ui/components/ClickAway';
import accountSettingAjax from 'src/api/accountSetting';
import { INK_LIGHT_HEX } from 'src/common/theme/palette';
import GenScanUploadQr from 'worksheet/components/GenScanUploadQr';
import previewAttachments from 'src/components/previewAttachments/previewAttachments';
import { CardButton } from 'src/pages/worksheet/components/Basics.jsx';
import { getToken } from 'src/utils/common';
import { requireBase64FileToken } from 'src/utils/commonRequestBoundary';
import { compatibleMDJS } from 'src/utils/project';
import { ensurePngSignatureUrl, stripFileUrlSignature } from 'src/utils/signature';
import { useWidgetEvent } from '../../../core/useFormEventManager';
import { persistSignatureUrl, runWithSavingLock } from './saveGuard';
import 'rc-trigger/assets/index.css';

const ClickAwayable = ClickAway;
const SignatureBox = styled.div`
  cursor: pointer;
  height: ${props => props.autoHeight && 'auto !important'};
  .addSignature {
    color: var(--color-text-primary);
    line-height: 36px;
    &:hover {
      color: var(--color-primary-text);
    }
  }
`;

const SignaturePopup = styled.div`
  width: 480px;
  min-width: 200px;
  background-color: var(--color-background-card);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-xl);
  touch-action: none;
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--space-5);
    span {
      font-size: 15px;
    }
    i {
      cursor: pointer;
      color: var(--color-text-secondary);
      &:hover {
        color: var(--color-primary-text);
      }
    }
  }
  .signatureCanvas {
    width: calc(100% - var(--space-5) * 2);
    height: 200px;
    margin: 0 var(--space-5) var(--space-4);
    box-sizing: border-box;
    display: block;
    background-color: var(--color-white);
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-sm);
    overflow: hidden;
    img {
      object-fit: contain;
    }
  }
`;
const SignatureWrap = styled.div`
  position: relative;
  height: 130px;
  background-color: var(--color-white);
  background-repeat: no-repeat;
  background-size: contain;
  background-position: center;
  border: 1px solid var(--color-border-secondary);
  border-radius: var(--radius-sm);
  &:hover {
    box-shadow: var(--shadow-md);
    .remove {
      visibility: visible;
    }
  }
  .remove {
    position: absolute;
    right: -12px;
    top: -12px;
    visibility: hidden;
  }
`;
const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  border-top: 1px solid var(--color-border-primary);
  padding: 11px var(--space-5);
  .clearSignature {
    margin-right: var(--space-5);
    color: var(--color-text-tertiary);
    cursor: pointer;
  }
  .signatureFromMobile {
    font-size: var(--font-xs);
    color: var(--color-text-tertiary);
    cursor: pointer;
    display: flex;
    align-items: center;
    margin-right: 10px;
    cursor: pointer;
    &.showLast {
      margin-left: 10px;
    }
    &:hover {
      color: var(--color-text-secondary);
    }
    .icon {
      font-size: var(--font-lg);
      margin-right: 6px;
    }
  }
`;

const ButtonsCon = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const GrayButton = styled.div`
  height: 36px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  font-weight: bold;
  &:hover {
    background-color: var(--color-background-hover);
  }
  &.iconButton {
    width: 36px;
    height: 36px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

type SignatureProps = Omit<FormControl, 'children'> & {
  value?: string | undefined;
  onChange: (url: string) => void;
  onClose?: (() => void) | undefined;
  onlySignature?: boolean | undefined;
  disabled?: boolean | undefined;
  worksheetId?: string | undefined;
  projectId?: string | undefined;
  flag?: unknown;
  visible?: boolean | undefined;
  children?: ReactElement | undefined;
  recordId?: string | undefined;
  viewIdForPermit?: string | undefined;
  popupContainer?: HTMLElement | null | undefined;
  autoDestroy?: boolean | undefined;
  popupAlign?: React.ComponentProps<typeof Trigger>['popupAlign'];
  formItemId?: string | undefined;
  ref?: React.Ref<unknown> | undefined;
  isEdit?: boolean | undefined;
  destroyPopupOnHide?: boolean | undefined;
};
type PreviousSignature = { url: string };

const Signature = (props: SignatureProps) => {
  const {
    flag,
    value,
    onChange,
    onClose,
    onlySignature,
    visible,
    disabled,
    children,
    projectId,
    appId,
    worksheetId,
    controlId,
    recordId,
    viewIdForPermit,
    advancedSetting = {},
    popupContainer,
    autoDestroy,
    popupAlign,
    formItemId,
  } = props;

  const [isEdit, setIsEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [popupVisible, setPopupVisible] = useState(false);
  const [lastInfo, setLastInfo] = useState<PreviousSignature | ''>('');
  const [popupDirection, setPopupDirection] = useState('bottom');
  const allowappupload = (advancedSetting['allowappupload'] || '1') === '1';

  const $ref = useRef<HTMLDivElement | null>(null);
  const signatureRef = useRef<HTMLCanvasElement | null>(null);
  const signaturePadRef = useRef<SignaturePad | null>(null);
  const savingRef = useRef(false);
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    return () => {
      signaturePadRef.current?.off();
      signaturePadRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!value) {
      setIsEdit(false);
      setLastInfo('');
    }
  }, [flag, value]);

  useEffect(() => {
    if (onlySignature && visible) {
      setTimeout(initCanvas, 100);
    }
  }, [visible]);

  useWidgetEvent(
    formItemId,
    useCallback(data => {
      const { triggerType } = data;

      switch (triggerType) {
        case 'Enter':
          if (valueRef.current) return;
          setPopupVisible(true);
          setTimeout(initCanvas, 100);
          break;
        case 'trigger_tab_leave':
          setPopupVisible(false);
          break;
        default:
          break;
      }
    }, []),
  );

  const getPopupDirection = useCallback(() => {
    const { current } = $ref;
    if (!current) return;
    const $newRecordWrap = document.querySelector('.workSheetNewRecord .mui-dialog-body');
    if (!$newRecordWrap) return;
    const { bottom, top } = current.getBoundingClientRect();
    const { bottom: wrapBottom, top: wrapTop } = $newRecordWrap.getBoundingClientRect();

    if (wrapBottom - bottom < 360 && top - wrapTop > 360) {
      setPopupDirection('top');
    } else {
      setPopupDirection('bottom');
    }
  }, []);

  const clickEvent = () => {
    setPopupVisible(false);
    setIsEdit(false);
    if (onClose) {
      onClose();
    }
  };

  const showPopup = (visible: boolean) => {
    getPopupDirection();
    if (visible) {
      setTimeout(initCanvas, 100);
    }
  };

  const closePopup = () => {
    setPopupVisible(false);
    setIsEdit(false);
    if (onClose) {
      onClose();
    }
  };

  const initCanvas = useCallback(() => {
    const canvas = signatureRef.current;

    if (!canvas) return;

    if (signaturePadRef.current) {
      signaturePadRef.current.off();
      signaturePadRef.current = null;
    }

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    canvas.getContext('2d');
    // signature_pad 4 起把 onBegin/onEnd 从构造选项改成了事件（类继承 SignatureEventTarget）。
    // v5 的 Options 里已经没有这两个键，留着会被静默忽略——签名后「已编辑」状态永远不置位。
    // 事件名实测为 beginStroke / endStroke（另有 beforeUpdateStroke / afterUpdateStroke）。
    signaturePadRef.current = new SignaturePad(canvas, {
      penColor: INK_LIGHT_HEX,
      minWidth: 3,
      maxWidth: 3,
      throttle: 8,
      minDistance: 3,
    });
    signaturePadRef.current.addEventListener('beginStroke', () => {
      requestAnimationFrame(() => setIsEdit(true));
    });
  }, []);

  const saveSignature = async (event?: MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }

    if (lastInfo) {
      await runWithSavingLock(savingRef, setSaving, async () => {
        try {
          /* 【「使用上次签名」是坏 URL 的繁殖路径】lastInfo.url 来自 accountSettingAjax.getSign()，
             即该账号上一次签名。如果那次是在安卓 App 上签的（后缀 .JPEG，字节却是 PNG），
             原样透传就会把它复制进每一条新记录 —— 一个坏签名无限繁殖。
             这里把它归一成 .png 再写字段：字节本来就是 PNG，只换名字重传，不转码。 */
          const normalizedUrl = await ensurePngSignatureUrl(lastInfo.url, { projectId, appId, worksheetId } as Parameters<typeof ensurePngSignatureUrl>[1]);
          setPopupVisible(false);
          onChange(normalizedUrl);
        } catch (error) {
          console.error(error);
          alert(_l('保存失败!'), 2);
        }
      });
      return;
    }

    if (!signaturePadRef.current) return;

    await runWithSavingLock(savingRef, setSaving, async () => {
      try {
        const data = signaturePadRef.current!.toDataURL('image/png');
        const res = await getToken([{ bucket: 4, ext: '.png' }], 10, {
          projectId,
          appId,
          worksheetId,
        });

        if (!Array.isArray(res)) {
          alert(res.error);
          return;
        }

        const token = requireBase64FileToken(res);
        const url = `${md.global.FileStoreConfig.uploadHost}/putb64/-1/key/${btoa(token.key)}`;
        await axios.post(url, data.split(',')[1], {
          headers: {
            'Content-Type': 'application/octet-stream',
            Authorization: `UpToken ${token.uptoken}`,
          },
        });

        /* getToken 回包的 url 带读时签名（?e=…&token=…），而库里存的是裸 URL ——
         带签名存下去，签名一过期图就打不开。editSign 那一路尤其要剥：
         它存的就是下次「使用上次签名」读到的东西。 */
        const signUrl = stripFileUrlSignature(token.url || '');

        await persistSignatureUrl({
          signUrl,
          isPublic: Boolean(window.isPublicWorksheet || _.get(window, 'shareState.isPublicWorkflowRecord')),
          hasAccount: Boolean(get(window, 'md.global.Account.accountId')),
          editSign: args => accountSettingAjax.editSign(args),
          onChange,
          onSuccess: () => setPopupVisible(false),
        });
      } catch (error) {
        console.error(error);
        alert(_l('保存失败!'), 2);
      }
    });
  };

  const useLastSignature = () => {
    accountSettingAjax.getSign().then(res => {
      if (!res.url) return alert(_l('暂无签名记录'), 3);
      setIsEdit(true);
      setLastInfo(res);
    });
  };

  const clear = () => {
    signaturePadRef.current?.clear();
    setIsEdit(false);
    setLastInfo('');
  };

  const removeSignature = (e: MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setIsEdit(false);
    setLastInfo('');
  };

  const getAlign = useCallback(() => {
    if (popupDirection === 'bottom') {
      return {
        points: ['tl', 'bl'],
        offset: [-12, 3],
        overflow: { adjustX: true, adjustY: true },
      };
    }

    return {
      points: ['bl', 'tl'],
      offset: [-12, -3],
      overflow: { adjustX: true, adjustY: true },
    };
  }, [popupDirection]);

  const preview = useCallback(
    (e: MouseEvent) => {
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
    },
    [value],
  );

  const renderFooter = () => {
    const { uselast } = advancedSetting;
    const showLast =
      uselast === '1' && !(window.isPublicWorksheet || _.get(window, 'shareState.isPublicWorkflowRecord'));
    return (
      <Footer>
        {showLast && (
          <div className="colorPrimary hoverColorPrimaryDark pointer lastSignature" onClick={useLastSignature}>
            {_l('使用上次签名')}
          </div>
        )}
        <GenScanUploadQr
          worksheetId={worksheetId}
          viewId={viewIdForPermit}
          controlId={controlId}
          rowId={recordId}
          type={2}
          onScanResultUpdate={files => {
            if (get(files, '0.url')) {
              onChange(get(files, '0.url')!);
              if (get(window, 'md.global.Account.accountId')) {
                accountSettingAjax.editSign({ url: get(files, '0.url') });
              }
            }
          }}
        >
          <div className={cx('signatureFromMobile', { showLast })}>
            <Icon icon="zendeskHelp-qrcode" className="Font18" />
            {_l('扫码签名')}
          </div>
        </GenScanUploadQr>
        <div className="flex"></div>
        {isEdit && (
          <div className="clearSignature" onClick={clear}>
            {_l('清除')}
          </div>
        )}
        <Button disabled={!isEdit} loading={saving} onClick={saveSignature} size="small">
          {_l('确认')}
        </Button>
      </Footer>
    );
  };

  const renderSignature = () => {
    return (
      <Trigger
        popupVisible={onlySignature ? visible! : popupVisible}
        action={['click']}
        popupAlign={popupAlign || getAlign()}
        onPopupVisibleChange={showPopup}
        getPopupContainer={() => (popupContainer || $ref.current)!}
        autoDestroy={autoDestroy!}
        popup={
          <ClickAwayable onClickAway={clickEvent}>
            <SignaturePopup onClick={(e: MouseEvent) => e.nativeEvent.stopImmediatePropagation()} className="noSelect">
              <div className="header">
                <span className="textPrimary">{_l('请在下方空白区域横向书写签名')}</span>
                <Icon onClick={closePopup} icon="close" className="Font18" />
              </div>
              {lastInfo ? (
                <div className="signatureCanvas">
                  <img src={lastInfo.url} className="w100 h100" />
                </div>
              ) : (
                <canvas id="signatureCanvas" ref={signatureRef} className="signatureCanvas"></canvas>
              )}
              {renderFooter()}
            </SignaturePopup>
          </ClickAwayable>
        }
      >
        {!onlySignature ? (
          <ButtonsCon>
            <GrayButton
              className="addSignature"
              type="ghostgray"
              onClick={(e: MouseEvent) => {
                setPopupVisible(true);
                e.nativeEvent.stopImmediatePropagation();
              }}
            >
              <Icon icon="e-signature" className="Font17 textTertiary" />
              <span className="mLeft5 text overflow_ellipsis">{_l('添加签名')}</span>
            </GrayButton>
            {allowappupload && (
              <GenScanUploadQr
                worksheetId={worksheetId}
                viewId={viewIdForPermit}
                controlId={controlId}
                rowId={recordId}
                type={2}
                onScanResultUpdate={files => {
                  if (get(files, '0.url')) {
                    onChange(get(files, '0.url')!);
                    if (get(window, 'md.global.Account.accountId')) {
                      accountSettingAjax.editSign({ url: get(files, '0.url') });
                    }
                  }
                }}
              >
                <div>
                  <Tooltip title={_l('从移动设备输入')} placement="bottom" mouseEnterDelay={0}>
                    <GrayButton type="ghostgray" className="iconButton">
                      <Icon icon="mobile" className="Font20 textTertiary" />
                    </GrayButton>
                  </Tooltip>
                </div>
              </GenScanUploadQr>
            )}
          </ButtonsCon>
        ) : (
          children!
        )}
      </Trigger>
    );
  };

  // 只读
  if (disabled) {
    return <SignatureWrap onClick={preview} style={{ backgroundImage: `url(${value})` }} />;
  }

  if (onlySignature) {
    return renderSignature();
  }

  return (
    <SignatureBox ref={$ref} autoHeight={!!value} className={cx('signature')}>
      {value ? (
        <SignatureWrap
          className="signatureDisplay"
          onClick={(e: MouseEvent) => {
            value && preview(e);
            e.nativeEvent.stopImmediatePropagation();
          }}
          style={{ backgroundImage: `url(${value})` }}
        >
          <div className="remove" onClick={removeSignature}>
            <CardButton>
              <Icon icon="close" />
            </CardButton>
          </div>
        </SignatureWrap>
      ) : (
        renderSignature()
      )}
    </SignatureBox>
  );
};

export default Signature;
