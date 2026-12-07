import React, { Fragment, lazy, Suspense } from 'react';
import { TinyColor } from '@ctrl/tinycolor';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Button } from 'ming-ui';
import CreateByMingDaoYun from 'src/components/CreateByMingDaoYun';
import CustomFields from 'src/components/Form';
import { updateRulesData } from 'src/components/Form/core/formUtils/updateRulesData';
import { checkMobileVerify, getControlsByTab } from 'src/components/Form/core/utils';
import { browserIsMobile, getRequest } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { TIME_TYPE } from '../FormExtend/enum';
import { getLimitWriteTimeDisplayText } from '../FormExtend/utils';
import { addWorksheetRow, canViewFilledRecords, loadPublicWorksheetCache } from './action';
import { FILL_STATUS } from './enum';
import { getPublicSubmitStorage } from './utils';
import retryableComponent from 'src/utils/retryableComponent';
import './index.less';

const FormSection = retryableComponent(() => import('src/pages/worksheet/common/recordInfo/RecordForm/FormSection'));
const CountDown = retryableComponent(() => import('../FormExtend/PublicWorksheetConfig/CountDown'));

const FilledRecord = lazy(() => import('./FilledRecord'));

const ImgCon = styled.div`
  position: relative;
  display: inline-block;
  height: 40px;
  img {
    height: 40px;
    max-width: 100%;
    object-fit: contain;
  }
  .icon {
    position: absolute;
    top: -8px;
    right: -8px;
    font-size: var(--font-xl);
    color: var(--color-text-disabled);
  }
`;

const LoadMask = styled.div`
  position: absolute;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--color-background-overlay-white);
  z-index: 2;
`;

export default class FillWorksheet extends React.Component<any, any> {
  declare issubmitting: boolean | undefined;
  declare hotkeySubmitTimer: ReturnType<typeof setTimeout> | undefined;
  private disposed = false;
  private submitReadyTimer?: ReturnType<typeof setTimeout>;
  readonly enableSubmitHotkey: boolean;

  static override propTypes = {
    loading: PropTypes.bool,
    rules: PropTypes.arrayOf(PropTypes.shape({})),
    publicWorksheetInfo: PropTypes.shape({}),
    formData: PropTypes.arrayOf(PropTypes.shape({})),
    onSubmit: PropTypes.func,
    status: PropTypes.string,
    langDropdown: PropTypes.node,
  };

  constructor(props) {
    super(props);
    this.enableSubmitHotkey = ['yes', 'true', '1'].includes(String(getRequest().hotkey || ''));
    this.state = {
      showError: false,
      formData: props.formData,
      submitBtnLoading: true,
    };
  }

  override componentDidMount() {
    const request = getRequest();
    if (this.enableSubmitHotkey) document.addEventListener('keydown', this.handleHotkeyDown);

    if (!this.props.isPreview && !request.isMDClient) {
      window.addEventListener('beforeunload', this.handleBeforeUnload);
    }

    if (!this.props.loading) {
      this.submitReadyTimer = setTimeout(() => {
        this.setState({ submitBtnLoading: false });
      }, 100);
    }
  }

  override componentWillUnmount() {
    this.disposed = true;
    document.removeEventListener('keydown', this.handleHotkeyDown);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    clearTimeout(this.submitReadyTimer);
    clearTimeout(this.hotkeySubmitTimer);
  }

  private handleBeforeUnload = (event: BeforeUnloadEvent) => {
    event.preventDefault();
    event.returnValue = '关闭提示';
  };

  con = React.createRef();
  customwidget = React.createRef();
  sectionTab = React.createRef();
  cellObjs = {};

  isSubmitDisabled = (): boolean => {
    const formData: FormControl[] = this.state['formData'] || [];
    return (
      !formData.some(control => controlState(control, 4).visible) ||
      this.props['status'] === FILL_STATUS.NOT_IN_FILL_TIME ||
      Boolean(this.props['isPreview'])
    );
  };

  handleHotkeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || event.isComposing) return;
    if (
      this.props['loading'] ||
      this.state['submitBtnLoading'] ||
      this.state['submitLoading'] ||
      this.isSubmitDisabled()
    )
      return;
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    clearTimeout(this.hotkeySubmitTimer);
    this.hotkeySubmitTimer = setTimeout(this.handleSubmit, 50);
  };

  handleSubmit = () => {
    if (this.state['submitLoading']) return;
    this.setState({ submitLoading: true });
    this.customwidget.current.submitFormData();
  };

  onSave = (error, { data, handleRuleError, handleServiceError, alertLockError }) => {
    if (this.issubmitting) {
      return undefined;
    }

    if (error) {
      this.setState({ submitLoading: false });
      return undefined;
    }

    if (!this.customwidget.current) return undefined;
    const { publicWorksheetInfo = {}, onSubmit } = this.props;
    const {
      shareId,
      worksheetId,
      needCaptcha,
      smsVerificationFiled,
      smsVerification,
      cacheFieldData = {},
      cacheDraft,
      writeScope,
      weChatSetting = {},
    } = publicWorksheetInfo;

    const submitSuccess = () => {
      const wxUserInfo = JSON.parse(localStorage.getItem('wxUserInfo') || '{}');

      if (writeScope === 1 && !(weChatSetting.isCollectWxInfo && wxUserInfo.openId)) {
        const submitStorage = getPublicSubmitStorage(shareId);
        safeLocalStorageSetItem(
          'publicWorksheetSubmit_' + shareId,
          JSON.stringify([...submitStorage, new Date().toISOString()]),
        );
      }

      if (cacheFieldData.isEnable) {
        const cacheData = (data || []).map(item => ({
          controlId: item.controlId,
          value:
            item.type === 34 ? (_.get(item, 'value.rows') ? JSON.stringify(item.value.rows) : undefined) : item.value,
        }));
        void loadPublicWorksheetCache().then(cache => cache.setItem(`cacheFieldData_${shareId}`, cacheData)).catch(() => {});
      }

      //提交成功，清除未提交缓存
      if (cacheDraft) {
        void loadPublicWorksheetCache().then(cache => cache.removeItem(`cacheDraft_${shareId}`)).catch(() => {});
      }
    };

    let hasError;

    const submit = (res?) => {
      if (this.disposed) return;
      if (res && !res.ticket) {
        this.setState({
          submitLoading: false,
        });
        return;
      }

      this.issubmitting = true;
      let params = res
        ? {
            ticket: res.ticket,
            randStr: res.randstr,
            captchaType: md.global.getCaptchaType(),
          }
        : {};

      if (smsVerification && checkMobileVerify(data, smsVerificationFiled)) {
        params.verifyCode = this.customwidget.current.state.verifyCode;
      }

      const formData = data.map(item =>
        smsVerification && item.controlId === smsVerificationFiled
          ? {
              ...item,
              value: item.value?.startsWith('+')
                ? item.value
                : `+${this.customwidget.current.state.dialCode}${item.value}`,
            }
          : item,
      );

      addWorksheetRow(
        {
          worksheetId,
          shareId,
          formData,
          publicWorksheetInfo,
          triggerUniqueError: badData => {
            if (this.customwidget.current && _.isFunction(this.customwidget.current.uniqueErrorUpdate)) {
              this.customwidget.current.uniqueErrorUpdate(badData);
            }
          },
          setSubListUniqueError: badData => {
            this.customwidget.current.dataFormat.callStore('setUniqueError', { badData });
          },
          setRuleError: badData => handleRuleError(badData),
          alertLockError: () => alertLockError(),
          setServiceError: badData => handleServiceError(badData),
          params,
        },
        (err, res) => {
          this.issubmitting = false;
          if (err) {
            this.setState({
              submitLoading: false,
            });
            return;
          }

          if (!res) {
            alert(_l('当前表单已过期'), 3);
            this.setState({
              submitLoading: false,
            });
            return;
          }

          // 添加成功
          (!res.isPaySuccessAddRecord || browserIsMobile()) && submitSuccess();

          window.removeEventListener('beforeunload', this.handleBeforeUnload);
          const payment: Promise<void> | undefined = onSubmit(res, data, submitSuccess);
          if (payment) {
            this.issubmitting = true;
            void payment
              .catch((error: unknown) => {
                console.error(error);
                alert(_l('加载失败，请稍后重试'), 2);
              })
              .finally(() => {
                this.issubmitting = false;
                if (this.customwidget.current) this.setState({ submitLoading: false });
              });
          } else {
            this.setState({ submitLoading: false });
          }
        },
      );
    };

    if (hasError) {
      alert(_l('请正确填写'), 3);
      this.setState({
        submitLoading: false,
      });
      return false;
    } else {
      if (needCaptcha) {
        void import('ming-ui/functions/captcha').then(({ default: captcha }) => {
          if (!this.disposed) captcha(submit, () => submit({}));
        }).catch(() => {
          if (this.disposed) return;
          this.setState({ submitLoading: false });
          alert(_l('加载失败，请重试'), 2);
        });
      } else {
        submit();
      }
    }
    return undefined;
  };

  renderFormSection = () => {
    const { publicWorksheetInfo = {}, rules = [] } = this.props;
    const { formData = [] } = this.state;
    const getRulesData = updateRulesData({
      from: 4,
      rules,
      data: formData,
    }).filter(control => controlState(control, 4).visible);

    const { tabData = [] } = getControlsByTab(getRulesData, publicWorksheetInfo.advancedSetting, 4);

    return (
      <FormSection
        from={4}
        ref={this.sectionTab}
        tabControls={tabData}
        widgetStyle={publicWorksheetInfo.advancedSetting}
        onClick={(controlId: string) => {
          if (this.customwidget.current) {
            this.customwidget.current.setActiveTabControlId(controlId);
          }
        }}
      />
    );
  };

  override render() {
    const {
      loading,
      publicWorksheetInfo = {},
      rules,
      status,
      isPreview,
      themeBgColor,
      langDropdown,
      RichText,
    } = this.props;
    const { submitLoading, formData, showError, submitBtnLoading } = this.state;
    const {
      name,
      desc,
      worksheetId,
      logoUrl,
      submitBtnName,
      isWorksheetQuery,
      smsVerificationFiled,
      smsVerification,
      appId,
      projectId,
      linkSwitchTime = {},
      limitWriteCount = {},
      limitWriteTime = {},
      completeNumber,
      cacheDraft,
      advancedSetting = {},
      shareId,
      projectName,
      extendDatas = {},
    } = publicWorksheetInfo;
    const request = getRequest();
    const { header, submit, submitbottom, logo, title, description, footer } = request;
    const submitBottomMargin = /^\d+(\.\d+)?$/.test(String(submitbottom || '')) ? Number(submitbottom) : undefined;
    const isFixedLeft = !browserIsMobile() && _.get(advancedSetting, 'tabposition') === '3';
    const isFixedRight = !browserIsMobile() && _.get(advancedSetting, 'tabposition') === '4';
    const visibleHeaders = _.isUndefined(extendDatas.visibleHeaders)
      ? ['logo', 'title', 'description']
      : safeParse(extendDatas.visibleHeaders);
    const showLogo = visibleHeaders.includes('logo') && logoUrl && logo !== 'no';
    const showTitle = visibleHeaders.includes('title') && name && title !== 'no';
    const showDescription = visibleHeaders.includes('description') && !!desc && description !== 'no';

    return (
      <React.Fragment>
        {submitLoading && <LoadMask />}
        <div className={cx('infoCon', { hasHeader: header !== 'no' && (showLogo || showTitle || showDescription) })}>
          {langDropdown}
          {header !== 'no' && (
            <React.Fragment>
              {showLogo && (
                <ImgCon className="publicWorksheetLogo">
                  <img className="logo" src={logoUrl} />
                </ImgCon>
              )}

              {showTitle && <div className="worksheetName">{name}</div>}

              {showDescription && (
                <div className="mdEditor">
                  <RichText
                    data={desc || ''}
                    className="worksheetDescription WordBreak mdEditorContent "
                    disabled={true}
                    minHeight={0}
                  />
                </div>
              )}
            </React.Fragment>
          )}

          {!isPreview && (
            <React.Fragment>
              {(linkSwitchTime.isEnable || limitWriteCount.isEnable || limitWriteTime.isEnable) && (
                <div className="worksheetLimitInfo" style={{ borderColor: 'var(--color-primary-border)' }}>
                  {linkSwitchTime.isEnable && (
                    <div className="itemInfo">
                      <React.Fragment>
                        {linkSwitchTime.isShowCountDown ? (
                          <CountDown
                            className="textPrimary"
                            endTime={linkSwitchTime.endTime}
                            beforeText={_l('链接将于')}
                            afterText={_l('后截止')}
                            arriveText={_l('链接已截止') + ';'}
                          />
                        ) : (
                          <React.Fragment>
                            <span>{_l('链接将于')}</span>
                            <span className="bold textPrimary mLeft5 mRight5">
                              {moment(linkSwitchTime.endTime).format('YYYY-MM-DD HH:mm')}
                            </span>
                            <span>{_l('截止')};</span>
                          </React.Fragment>
                        )}
                      </React.Fragment>
                    </div>
                  )}
                  {limitWriteCount.isEnable && (
                    <div className="itemInfo">
                      <span>{_l('已收集')}</span>
                      <span className="textPrimary mLeft5 mRight5">
                        {_l(`${completeNumber || 0}/${limitWriteCount.limitWriteCount}`)}
                      </span>
                      <span>{_l('份, 还剩')}</span>
                      <span className="textPrimary mLeft5 mRight5">
                        {limitWriteCount.limitWriteCount - (completeNumber || 0)}
                      </span>
                      <span>{_l('份结束收集')};</span>
                    </div>
                  )}
                  {limitWriteTime.isEnable && (
                    <div className="itemInfo">
                      <span className="textPrimary">
                        {getLimitWriteTimeDisplayText(TIME_TYPE.MONTH, limitWriteTime)}
                      </span>
                      <span className="mLeft5 mRight5">{_l('的')}</span>
                      <span className="textPrimary">{getLimitWriteTimeDisplayText(TIME_TYPE.DAY, limitWriteTime)}</span>
                      {!!getLimitWriteTimeDisplayText(TIME_TYPE.HOUR, limitWriteTime) && (
                        <span className="mLeft5 mRight5">{_l('的')}</span>
                      )}
                      <span className="textPrimary">
                        {getLimitWriteTimeDisplayText(TIME_TYPE.HOUR, limitWriteTime)}
                      </span>
                      <span className="mLeft5">{_l('可填写')}</span>
                    </div>
                  )}
                </div>
              )}

              {canViewFilledRecords(publicWorksheetInfo) && (
                <Suspense fallback={null}>
                  <FilledRecord
                    isFillPage={true}
                    publicWorksheetInfo={publicWorksheetInfo}
                    formData={formData}
                    rules={rules}
                    status={status}
                  />
                </Suspense>
              )}
            </React.Fragment>
          )}
        </div>

        <div
          className={cx('formMain', {
            fillWorksheetSection: isFixedLeft || isFixedRight,
            isFixedRight,
            flexColumn: browserIsMobile(),
          })}
          ref={this.con}
          style={{ padding: '0 var(--space-8)' }}
        >
          {!loading && (
            <Fragment>
              {(isFixedLeft || isFixedRight) && this.renderFormSection()}
              <CustomFields
                widgetStyle={advancedSetting}
                rules={rules}
                ref={this.customwidget}
                data={formData}
                appId={appId}
                projectId={projectId}
                from={4}
                worksheetId={worksheetId}
                isWorksheetQuery={isWorksheetQuery}
                smsVerificationFiled={smsVerificationFiled}
                smsVerification={smsVerification}
                showError={showError}
                registerCell={({ item, cell }) => (this.cellObjs[item.controlId] = { item, cell })}
                onChange={data => {
                  if (cacheDraft) {
                    const draftData = (data || []).map(item => ({
                      controlId: item.controlId,
                      value:
                        item.type === 34
                          ? _.get(item, 'value.rows')
                            ? JSON.stringify(
                                item.value.rows.map(r => ({ ...r, rowid: r.rowid.replace(/^temp-/, 'public-temp-') })),
                              )
                            : undefined
                          : item.value,
                    }));
                    void loadPublicWorksheetCache()
                      .then(cache => cache.setItem(`cacheDraft_${publicWorksheetInfo.shareId}`, draftData))
                      .catch(() => {});
                  }

                  this.setState({
                    formData: data,
                  });
                }}
                onSave={this.onSave}
                onError={() => {
                  this.setState({ submitLoading: false });
                }}
                tabControlProp={{
                  handleSectionClick: id => {
                    if (this.sectionTab && this.sectionTab.current) {
                      this.sectionTab.current.setActiveId(id);
                    }
                  },
                }}
              />
            </Fragment>
          )}
        </div>
        {!loading && !submitBtnLoading && (
          <div
            className={cx('submitCon', { TxtLeft: submit === 'left', TxtRight: submit === 'right' })}
            style={{ marginBottom: submitBottomMargin }}
          >
            <Button
              className="submitBtn"
              disabled={
                !formData.filter(c => controlState(c, 4).visible).length ||
                status === FILL_STATUS.NOT_IN_FILL_TIME ||
                isPreview
              }
              loading={submitLoading}
              style={{
                height: '40px',
                lineHeight: '40px',
                background: themeBgColor,
                padding: 0,
                color: !themeBgColor || new TinyColor(themeBgColor).isDark() ? 'var(--color-white)' : 'var(--color-black)',
              }}
              onClick={this.handleSubmit}
            >
              <span className="InlineBlock ellipsis w100">{submitBtnName}</span>
            </Button>
          </div>
        )}

        {!window.platformENV.isOverseas &&
          !window.platformENV.isLocal &&
          worksheetId &&
          footer !== 'no' &&
          window.top === window.self && (
            <div className="mingdaoCon">
              {_l('由 %0 创建的表单', projectName || '')}
              {/* a7f10198e9d84702b68ba35f73c94cac 是写死的举报表单的shareId  */}
              {shareId && shareId !== 'a7f10198e9d84702b68ba35f73c94cac' && (
                <a
                  className="mLeft16 nowrap"
                  target="_blank"
                  href={`/public/form/a7f10198e9d84702b68ba35f73c94cac?from=${encodeURIComponent(location.href)}`}
                >
                  {_l('举报')}
                </a>
              )}
              <div className="Right nowrap">
                <CreateByMingDaoYun mode={1} />
              </div>
            </div>
          )}
      </React.Fragment>
    );
  }
}
