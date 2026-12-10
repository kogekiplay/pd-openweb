import { Component } from 'react';
import type { CSSProperties } from 'react';
import axios from 'axios';
import { get, replace } from 'lodash';
import type SignaturePad from 'signature_pad';
import styled from 'styled-components';
import accountSettingAjax from 'src/api/accountSetting';
import { INK_LIGHT_HEX } from 'src/common/theme/palette';
import GenScanUploadQr from 'worksheet/components/GenScanUploadQr';
import type { ScanAttachment } from 'worksheet/components/GenScanUploadQr';
import { getToken } from 'src/utils/common';
import { requireBase64FileToken } from 'src/utils/commonRequestBoundary';
import { stripFileUrlSignature } from 'src/utils/signature';
import Icon from './Icon';

const SignatureBox = styled.div`
  width: 100%;
  .signatureCanvas {
    width: 100%;
    height: 200px;
    box-sizing: border-box;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    background: var(--color-white);
    vertical-align: top;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
  }
  .flexRow {
    align-items: center;
  }
  .signatureFromMobile {
    font-size: var(--font-xs);
    color: var(--color-text-secondary);
    cursor: pointer;
    display: flex;
    align-items: center;
    margin: 0 10px;
    .icon {
      font-size: var(--font-lg);
      margin-right: 6px;
    }
  }
`;

interface SignatureProps {
  showButton?: boolean | undefined;
  showUploadFromMobile?: boolean | undefined;
  worksheetId?: string | undefined;
  viewId?: string | undefined;
  canvasStyle?: CSSProperties | undefined;
  onBegin?: (() => void) | undefined;
}

interface SignatureState {
  isEdit: boolean;
  signature: string;
  key: string;
  showButton: boolean;
}

export default class Signature extends Component<SignatureProps, SignatureState> {
  declare signaturePad: SignaturePad | undefined;

  override state: SignatureState = {
    isEdit: false,
    signature: '',
    key: '',
    showButton: typeof this.props.showButton === 'undefined' ? true : this.props.showButton,
  };

  isComplete = true;

  private canvas: HTMLCanvasElement | null = null;
  private canvasLoad: Promise<void> | undefined;

  setCanvas = (canvas: HTMLCanvasElement | null) => {
    this.signaturePad?.off();
    this.signaturePad = undefined;
    this.canvasLoad = undefined;
    this.canvas = canvas;
    if (canvas) this.initCanvas();
  };

  initCanvas = () => {
    const canvas = this.canvas;
    if (!canvas || this.signaturePad || this.canvasLoad) return;

    const load = import('signature_pad').then(({ default: Pad }) => {
      if (this.canvasLoad !== load || this.canvas !== canvas) return;
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      this.signaturePad = new Pad(canvas, { penColor: INK_LIGHT_HEX });
      this.signaturePad.addEventListener('beginStroke', () => {
        this.setState({ isEdit: true });
        this.props.onBegin?.();
      });
    }).catch(() => {
      if (this.canvasLoad !== load) return;
      this.canvasLoad = undefined;
      alert(_l('加载失败，请重试'), 3);
    });
    this.canvasLoad = load;
  };

  clear = () => {
    this.signaturePad?.clear();
    this.setState({ isEdit: false, signature: '', key: '' });
  };

  checkContentIsEmpty() {
    const { isEdit, signature } = this.state;

    return !isEdit && !signature;
  }

  /** 保存签名：callback 收到七牛上的 { bucket, key }，新画的签名还带上传后的 url */
  saveSignature = (
    callback: (signature: { bucket: number; key: string; url?: string | undefined }) => void = () => {},
    { getTokenFn }: { getTokenFn?: typeof getToken | undefined } = {},
  ) => {
    const { signature, key } = this.state;

    if (signature) {
      callback({ bucket: 4, key: key });
      return;
    }

    if (!this.isComplete) return;

    this.isComplete = false;

    (getTokenFn || getToken)([{ bucket: 4, ext: '.png' }])
      .then(res => {
        if (!Array.isArray(res)) {
          this.isComplete = true;
          alert(res.error);
          return undefined;
        } else {
          const token = requireBase64FileToken(res);
          const url = `${md.global.FileStoreConfig.uploadHost}/putb64/-1/key/${btoa(token.key)}`;
          const signaturePad = this.signaturePad;
          if (!signaturePad) {
            this.isComplete = true;
            return undefined;
          }
          return axios
            .post(url, signaturePad.toDataURL('image/png').split(',')[1], {
              headers: {
                'Content-Type': 'application/octet-stream',
                Authorization: `UpToken ${token.uptoken}`,
              },
            })
            .then(({ data }) => {
              const { key = '' } = data || {};

              /* 【只剥 editSign 这一路，callback 不动】editSign 存的是「上次签名」，
               下次「使用上次签名」读的就是它 —— 带读时签名存进去，过期就打不开。
               callback 那一路是给调用方即时展示/继续上传用的（扫码签名用的是 key
               不是 url），不属于持久化，保持原样不冒险。 */
              if (get(window, 'md.global.Account.accountId')) {
                accountSettingAjax.editSign({ url: stripFileUrlSignature(token.url || '') });
              }

              callback({ bucket: 4, key, url: token.url });
              this.isComplete = true;
            });
        }
      })
      .catch((error: unknown) => {
        this.isComplete = true;
        alert(error instanceof Error ? error.message : typeof error === 'string' ? error : _l('保存失败!'), 2);
      });
  };

  getSignature = () => {
    accountSettingAjax.getSign().then(res => {
      if (!res.url) return alert(_l('暂无签名记录'), 3);
      this.setState({ isEdit: false, signature: res.url, key: res.key });
    });
  };

  override render() {
    const { showUploadFromMobile, worksheetId, viewId, canvasStyle = {} } = this.props;
    const { isEdit, signature, showButton } = this.state;

    return (
      <SignatureBox>
        {signature ? (
          <div className="signatureCanvas">
            <img src={signature} className="w100 h100" />
          </div>
        ) : (
          <canvas id="signatureCanvas" ref={this.setCanvas} className="signatureCanvas" style={canvasStyle} onPointerDown={this.initCanvas} />
        )}

        {showButton && (
          <div className="flexRow mTop10" style={{ minHeight: 20 }}>
            {!md.global.Account.isPortal && (
              <span className="colorPrimary hoverColorPrimaryDark pointer flexRow" onClick={this.getSignature}>
                {_l('使用上次签名')}
              </span>
            )}
            {showUploadFromMobile && (
              <GenScanUploadQr
                worksheetId={worksheetId}
                viewId={viewId}
                type={2}
                onScanResultUpdate={(files: ScanAttachment[]) => {
                  const url = files[0]?.url;
                  if (url) {
                    this.setState({
                      isEdit: false,
                      signature: url,
                      key: replace(url.replace(/\?.*$/, ''), `${md.global.FileStoreConfig.pictureHost}/`, ''),
                    });
                    if (get(window, 'md.global.Account.accountId')) {
                      accountSettingAjax.editSign({ url });
                    }
                  }
                }}
              >
                <div className="signatureFromMobile">
                  <Icon icon="zendeskHelp-qrcode" className="icon" />
                  {_l('扫码签名')}
                </div>
              </GenScanUploadQr>
            )}

            <div className="flex" />
            {(isEdit || !!signature) && (
              <span className="colorPrimary hoverColorPrimaryDark pointer flexRow" onClick={this.clear}>
                <Icon icon="e-signature" className="Font16 mRight5" />
                {_l('重新签名')}
              </span>
            )}
          </div>
        )}
      </SignatureBox>
    );
  }
}
