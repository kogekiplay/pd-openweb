import React, { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { generate } from '@ant-design/colors';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Button, ScrollView, Skeleton } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import { Absolute, FormTopImgCon } from 'worksheet/components/Basics';
import RestrictAccessStatus from 'src/components/restrictAccessStatus';
import { SHARECARDTYPS } from 'src/components/ShareCardConfig/config';
import { applyAppTheme } from 'src/common/theme/applyThemeVars';
import { buildThemeVars, DARK_PAGE_BG, PLATFORM_PRIMARY } from 'src/common/theme/palette';
import type { ThemeMode, ThemeVars } from 'src/common/theme/palette';
import { getPageThemeColor, readPageConfig } from 'src/pages/FormExtend/pageConfig';
import type { PublicPageConfig } from 'src/pages/FormExtend/pageConfig';
import BgContainer from 'src/pages/FormExtend/PublicWorksheetConfig/components/BgContainer';
import { getPageConfig } from 'src/pages/FormExtend/utils';
import type { FormControl } from 'src/utils/controlTypes';
import { getRequest } from 'src/utils/common';
import { getFormData, getPublicWorksheet, getPublicWorksheetInfo } from './action';
import { FILL_STATUS } from './enum';
import { openPublicWorksheetPayment } from './payment';
import { getAfterSubmitJumpUrl } from './utils';
import './index.less';

const Qr = lazy(() => import('src/pages/FormExtend/PublicWorksheetConfig/components/Qr'));
const NotFillStatus = lazy(() => import('./NotFillStatus'));
const PublicAppLangDropdown = lazy(() => import('src/components/PublicAppLangDropdown'));

function hasCachedAppLanguages(appId: string) {
  const languages: unknown = Reflect.get(window, `appLangs-${appId}`);
  return Array.isArray(languages) && languages.some(item => typeof item?.langCode === 'string' && item.langCode);
}

function createFormSection<Props extends object>(
  importSection: () => Promise<{ default: React.ComponentType<Props> }>,
  Loading: React.ComponentType,
) {
  // All mounts of a section share the same import and retry result.
  type Section = React.ComponentType<Props> | 'error' | undefined;
  let section: Section;
  let pending = false;
  const listeners = new Set<() => void>();
  const getSection = () => section;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const publish = (next: Section) => {
    section = next;
    listeners.forEach(listener => listener());
  };
  const load = async () => {
    if (pending || (section && section !== 'error')) return;
    pending = true;
    publish(undefined);
    let next: Section;
    try {
      ({ default: next } = await importSection());
    } catch {
      next = 'error';
    }
    pending = false;
    publish(next);
  };
  return function FormSection(props: Props) {
    const Section = useSyncExternalStore(subscribe, getSection);
    useEffect(() => {
      if (getSection() === undefined) void load();
    }, []);
    if (Section === 'error') {
      return (
        <div className="flexColumn alignItemsCenter pAll20" role="alert">
          <p>{_l('加载失败，请重试')}</p>
          <Button onClick={load}>{_l('重试')}</Button>
        </div>
      );
    }
    return Section ? <Section {...props} /> : <Loading />;
  };
}

function FormSkeleton() {
  return (
    <div style={{ padding: 10 }} aria-busy="true">
      <Skeleton
        style={{ flex: 1 }}
        direction="column"
        widths={['30%', '40%', '90%', '60%']}
        active
        itemStyle={{ marginBottom: '10px' }}
      />
      <Skeleton
        style={{ flex: 1 }}
        direction="column"
        widths={['40%', '55%', '100%', '80%']}
        active
        itemStyle={{ marginBottom: '10px' }}
      />
      <Skeleton
        style={{ flex: 2 }}
        direction="column"
        widths={['45%', '100%', '100%', '100%']}
        active
        itemStyle={{ marginBottom: '10px' }}
      />
    </div>
  );
}

const VerificationPass = createFormSection<{
  validatorPassPromise: (value: string, captchaResult: object) => Promise<unknown>;
}>(
  () => import('worksheet/components/ShareState').then(({ VerificationPass }) => ({ default: VerificationPass })),
  () => (
    <div className="w100 h100 flexColumn alignItemsCenter justifyContentCenter bgPrimary" aria-busy="true">
      <Skeleton style={{ width: 240 }} direction="column" widths={['70%', '100%', '100%']} active />
    </div>
  ),
);
const FillWorksheetSection = createFormSection(() => import('./FillWorksheet'), FormSkeleton);

function FillWorksheet(props: React.ComponentProps<typeof FillWorksheetSection>) {
  const { formData } = props;
  useEffect(() => {
    if (!formData?.some((control: FormControl) => control.type === 29 || control.type === 31 || control.type === 34)) return;
    // Keep the fields renderer and its capability chunks on parallel loading paths.
    void import('src/components/Form/core/DataFormatBase')
      .then(({ prepareDataFormat }) => prepareDataFormat(formData))
      .catch(() => {});
  }, [formData]);
  return <FillWorksheetSection {...props} />;
}
const Dialog = createFormSection(() => import('ming-ui/components/Dialog'), () => null);
const RichText = createFormSection(
  () => import('ming-ui/components/RichText'),
  () => <Skeleton direction="column" widths={['80%', '60%']} active />,
);

const TopBar = styled.div(({ color }) => `height: 4px; background: ${color}; opacity: 1; border-radius: 0;`);

const PreFillWrap = styled.div``;

export interface PublicWorksheetLayoutInput {
  coverPic?: string | null;
  coverParam?: string | readonly string[] | null;
  layout?: string | number | boolean | null;
  bgParam?: string | readonly string[] | null;
  loading?: boolean;
}

export interface PublicWorksheetLayoutState {
  hideBg: boolean;
  hasEffectiveCover: boolean;
  layoutMode: 1 | 2;
  showInlineCover: boolean;
  compactNoCover: boolean;
  showTopBar: boolean;
}

export function resolvePublicWorksheetLayoutState({
  coverPic,
  coverParam,
  layout,
  bgParam,
  loading = false,
}: PublicWorksheetLayoutInput): PublicWorksheetLayoutState {
  const hideBg = bgParam === 'no';
  const layoutMode: 1 | 2 = Number(layout) === 2 ? 2 : 1;
  const hasEffectiveCover = Boolean(coverPic && String(coverPic).trim()) && coverParam !== 'no';
  const showInlineCover = !loading && hasEffectiveCover && (layoutMode === 2 || hideBg);
  const compactNoCover = !hideBg && !hasEffectiveCover;
  // 无封面独立态保留 4px 实心主题色顶细线；有封面态（背景封面或卡片内横幅）隐藏 TopBar，避免半透条糊在封面上
  const showTopBar = !hideBg && !loading && !hasEffectiveCover;
  return {
    hideBg,
    hasEffectiveCover,
    layoutMode,
    showInlineCover,
    compactNoCover,
    showTopBar,
  };
}

export function readDocThemeMode(): ThemeMode {
  return typeof document !== 'undefined' && document.documentElement?.getAttribute?.('data-theme') === 'dark'
    ? 'dark'
    : 'light';
}

export function resolvePublicWorksheetCoverBgColor(theme: string, themeMode: ThemeMode): string {
  if (themeMode === 'dark') {
    return generate(theme, { theme: 'dark', backgroundColor: DARK_PAGE_BG })[0] || theme;
  }
  return generate(theme)[0] || theme;
}

export default class PublicWorksheet extends React.Component<any, any> {
  declare shareId: string | undefined;
  private cachedThemeKey: string | undefined;
  private cachedThemeVars: ThemeVars = {};
  private themeObserver: MutationObserver | undefined;
  private loadVersion = 0;

  static override propTypes = {
    isPreview: PropTypes.bool,
    worksheetId: PropTypes.string,
  };

  constructor(props) {
    super(props);

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);

    this.state = {
      loading: true,
      qrurl: '',
      passWord: '',
      pageConfigKey: urlParams.get('source') || '',
      preFillDescVisible: true,
      submitRes: {},
      themeMode: readDocThemeMode(),
    };
    window.isPublicWorksheet = _.get(window, 'shareState.isPublicFormPreview') ? false : true;
  }

  override componentDidMount() {
    const { isPreview, worksheetId } = this.props;

    if (typeof document !== 'undefined' && document.documentElement && typeof MutationObserver !== 'undefined') {
      this.themeObserver = new MutationObserver(() => {
        const nextMode = readDocThemeMode();
        const { themeMode } = this.state;
        if (nextMode !== themeMode) {
          this.setState({ themeMode: nextMode });
        }
      });
      this.themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });
    }

    this.syncDocumentTheme();

    if (isPreview) {
      getPublicWorksheetInfo(worksheetId, (_err, info) => {
        this.setState({
          loading: false,
          status: FILL_STATUS.NORMAL,
          publicWorksheetInfo: info.publicWorksheetInfo,
          formData: info.formData,
        });
      });
    } else {
      window.addEventListener('popstate', this.pageBack);

      const urlMatch = location.pathname.match(/.*\/((\w{32}))/);

      if (!urlMatch) {
        alert(_l('地址有误，无法找到相关数据！'), 2);
        this.setState({ loading: false, status: FILL_STATUS.CLOSE });
        return;
      }

      const shareId = urlMatch[1];
      window.publicWorksheetShareId = shareId;
      this.shareId = shareId;
      this.loadPublicWorksheet();
    }
  }

  override componentDidUpdate() {
    this.syncDocumentTheme();
  }

  override componentWillUnmount() {
    this.loadVersion += 1;
    if (this.themeObserver) {
      this.themeObserver.disconnect();
      this.themeObserver = undefined;
    }
    !this.props.isPreview && window.removeEventListener('popstate', this.pageBack);
  }

  loadPublicWorksheet = () => {
    const { shareId } = this;
    if (!shareId) return undefined;

    const version = ++this.loadVersion;
    this.setState({ loading: true, loadError: false });
    return getPublicWorksheet({ shareId }, info => {
      if (version !== this.loadVersion) return;
      if (!info) {
        this.setState({ loading: false, loadError: true });
        return;
      }

      this.setState({ loading: false, ...info });
      if (info.status === FILL_STATUS.NOT_IN_FILL_TIME) {
        alert(_l('你访问的表单暂未开放!'), 3);
      }

      if (info.status !== 300016 && window.isWeiXin) {
        void import('src/components/ShareCardConfig')
          .then(({ default: configureShareCard }) => {
            if (version !== this.loadVersion) return undefined;
            return configureShareCard({
              title: `${_.get(info, 'publicWorksheetInfo.name')} - ${_l('公开填写')}`,
              desc: _l('请填写内容'),
              projectId: _.get(info, 'publicWorksheetInfo.projectId'),
              worksheetId: _.get(info, 'publicWorksheetInfo.worksheetId'),
              type: SHARECARDTYPS.PUBLICWORKSHEET,
            });
          })
          .catch(error => {
            if (version === this.loadVersion) console.error(error);
          });
      }
    });
  };

  pageBack = (event: PopStateEvent) => {
    if (event.state && event.state.page === 'wechat_redirect') {
      location.reload();
    }
  };

  onClosePreFillDesc = () => this.setState({ preFillDescVisible: false });

  notifyParentSubmitted = () => {
    if (window.parent === window) return;
    const { worksheetId } = this.state.publicWorksheetInfo || {};
    window.parent.postMessage({ type: 'PUBLIC_WORKSHEET_SUBMITTED', worksheetId }, '*');
  };

  onSubmit = (submitResult, data, submitSuccess = () => {}) => {
    const { isPayOrder, rowId, isAtOncePayment, isPaySuccessAddRecord, isOpenInvoice } = submitResult || {};
    const { worksheetId, extendDatas } = this.state.publicWorksheetInfo || {};

    const afterSubmit = safeParse(_.get(extendDatas, 'afterSubmit'));
    const jumpUrl = getAfterSubmitJumpUrl(afterSubmit, data);

    const { notDialog } = getRequest() || {};

    const payment =
      isPayOrder && rowId
        ? openPublicWorksheetPayment({
            worksheetId,
            rowId,
            paymentModule: 1,
            payNow: isAtOncePayment,
            paySuccessReturnUrl: jumpUrl,
            isPaySuccessAddRecord,
            notDialog,
            payFinished: ({ onCancel, isSuccess, amount, orderId }) => {
              if (isPaySuccessAddRecord && isSuccess) {
                submitSuccess();
                this.notifyParentSubmitted();
                if (!notDialog) {
                  this.setState({
                    status: FILL_STATUS.COMPLETED,
                    fillData: data,
                    submitRes: {
                      isPaySuccessAddRecord: true,
                      isOpenInvoice,
                      amount,
                      orderId,
                    },
                  });
                  onCancel();
                }
              }
            },
          })
        : undefined;

    !isPayOrder && jumpUrl && (location.href = jumpUrl);

    if (!isPaySuccessAddRecord || notDialog) {
      this.setState({ status: FILL_STATUS.COMPLETED, fillData: data });
      this.notifyParentSubmitted();
    }
    return payment;
  };

  getThemeBgColor = ({ themeBgColor, themeColor }: Pick<PublicPageConfig, 'themeBgColor' | 'themeColor'>) => {
    return getPageThemeColor({ themeBgColor, themeColor });
  };

  syncDocumentTheme = () => {
    const { isPreview } = this.props;
    if (isPreview || typeof document === 'undefined' || !document.documentElement) return;
    const { publicWorksheetInfo = {}, pageConfigKey } = this.state;
    const config = readPageConfig(getPageConfig(_.get(publicWorksheetInfo, 'extendDatas.pageConfigs'), pageConfigKey));
    const theme = this.getThemeBgColor({ themeBgColor: config.themeBgColor, themeColor: config.themeColor }) || PLATFORM_PRIMARY;
    applyAppTheme(theme);
  };

  getFormThemeVars = (themeSeed?: string, explicitThemeMode?: ThemeMode): ThemeVars => {
    const { themeMode: stateThemeMode } = this.state;
    const themeMode: ThemeMode = explicitThemeMode || stateThemeMode || readDocThemeMode();
    const resolvedSeed = themeSeed || PLATFORM_PRIMARY;
    const cacheKey = `${resolvedSeed}:${themeMode}`;
    if (this.cachedThemeKey !== cacheKey) {
      this.cachedThemeKey = cacheKey;
      this.cachedThemeVars = buildThemeVars(resolvedSeed, themeMode);
    }
    return this.cachedThemeVars;
  };

  renderPreFillDesc() {
    const { preFillDescVisible, publicWorksheetInfo, loading, status } = this.state;
    const preFillDesc = _.get(publicWorksheetInfo, 'extendDatas.preFillDesc');
    const preFillDescConfig = safeParse(preFillDesc);

    if (!preFillDescVisible || loading || !preFillDescConfig.enable || !_.includes([FILL_STATUS.NORMAL, FILL_STATUS.NOT_IN_FILL_TIME], status))
      return null;

    return (
      <Dialog
        width={800}
        dialogClasses="preFillDescDialog"
        title={preFillDescConfig.title || _l('填写说明')}
        style={{ maxWidth: '80%' }}
        visible={preFillDescVisible}
        overlayClosable={false}
        closable={false}
        footer={
          <div className="flexRow justifyContentCenter">
            <Button onClick={this.onClosePreFillDesc}>{preFillDescConfig.buttonName}</Button>
          </div>
        }
        onCancel={this.onClosePreFillDesc}
      >
        <PreFillWrap className="mdEditor">
          {preFillDescVisible && preFillDescConfig.content && (
            <RichText
              data={preFillDescConfig.content}
              className="worksheetDescription WordBreak mdEditorContent "
              disabled={true}
              minHeight={64}
            />
          )}
        </PreFillWrap>
      </Dialog>
    );
  }

  override render() {
    const { isPreview } = this.props;
    const {
      loading,
      loadError,
      publicWorksheetInfo = {},
      formData,
      rules,
      status,
      qrurl,
      pageConfigKey,
      submitRes,
      themeMode: stateThemeMode,
    } = this.state;
    const { worksheetId, writeScope, appId, projectId } = publicWorksheetInfo;

    const request = getRequest();
    const { bg, cover, header } = request;

    const config = readPageConfig(getPageConfig(_.get(publicWorksheetInfo, 'extendDatas.pageConfigs'), pageConfigKey));
    const { themeBgColor, layout, cover: coverPic, showQrcode, themeColor } = config;
    const { hideBg, hasEffectiveCover, layoutMode, showInlineCover, compactNoCover, showTopBar } =
      resolvePublicWorksheetLayoutState({
        coverPic,
        coverParam: cover,
        layout,
        bgParam: bg,
        loading,
      });
    const themeMode: ThemeMode = stateThemeMode || readDocThemeMode();
    const theme = this.getThemeBgColor({ themeBgColor, themeColor }) || PLATFORM_PRIMARY;
    const formThemeVars = this.getFormThemeVars(theme, themeMode);

    if (status === 300016) {
      return <RestrictAccessStatus />;
    }

    const isFill = _.includes([FILL_STATUS.NORMAL, FILL_STATUS.NOT_IN_FILL_TIME], status);
    const langDropdown =
      !loading &&
      !loadError &&
      !!appId &&
      !!projectId &&
      header !== 'no' &&
      window.top === window.self &&
      hasCachedAppLanguages(appId) && (
        <Suspense fallback={null}>
          <PublicAppLangDropdown
            key={`${appId}:${projectId}`}
            className="publicWorksheetLang"
            appId={appId}
            projectId={projectId}
            placement="bottomRight"
          />
        </Suspense>
      );

    const renderContent = () => {
      return (
        <React.Fragment>
          <div className="formContent flexColumn">
            {showInlineCover && coverPic && (
              <FormTopImgCon>
                <img src={coverPic} />
              </FormTopImgCon>
            )}
            {!hideBg && (
              <React.Fragment>
                {worksheetId && showQrcode && (
                  <Absolute top="0" right="-48">
                    <div
                      className="qrIcon icon icon-zendeskHelp-qrcode"
                      onMouseEnter={() => {
                        let qrurl = location.href;

                        if (isPreview) {
                          try {
                            qrurl = new URL(location.href).searchParams.get('url');
                          } catch (err) {
                            console.error(err);
                          }
                        }

                        this.setState({ qrurl });
                      }}
                    >
                      {qrurl && (
                        <Suspense fallback={null}>
                          <Qr url={qrurl} />
                        </Suspense>
                      )}
                    </div>
                  </Absolute>
                )}
                {showTopBar && <TopBar color={theme} className="publicWorksheetTopBar" />}
              </React.Fragment>
            )}

            {!isFill && langDropdown}

            {loading && <FormSkeleton />}

            {!loading &&
              (loadError ? (
                <div className="flexColumn alignItemsCenter pAll20" role="alert">
                  <p>{_l('加载失败，请重试')}</p>
                  <Button onClick={this.loadPublicWorksheet}>{_l('重试')}</Button>
                </div>
              ) : !isFill ? (
                <Suspense fallback={null}>
                  <NotFillStatus
                    publicWorksheetInfo={publicWorksheetInfo}
                    status={status}
                    onRefill={async () => {
                      const formData = await getFormData(publicWorksheetInfo, FILL_STATUS.NORMAL);
                      this.setState({
                        status: FILL_STATUS.NORMAL,
                        formData,
                        publicWorksheetInfo: {
                          ...publicWorksheetInfo,
                          completeNumber: publicWorksheetInfo.completeNumber + 1,
                        },
                      });
                      $('.scrollViewContainer .scroll-viewport').scrollTop(0);
                    }}
                    formData={formData}
                    rules={rules}
                    fillData={this.state.fillData}
                    submitRes={submitRes}
                  />
                </Suspense>
              ) : (
                <FillWorksheet
                  RichText={RichText}
                  langDropdown={langDropdown}
                  rules={rules}
                  isPreview={isPreview}
                  loading={loading}
                  publicWorksheetInfo={publicWorksheetInfo}
                  formData={formData}
                  status={status}
                  themeBgColor={themeBgColor}
                  onSubmit={this.onSubmit}
                />
              ))}
          </div>
        </React.Fragment>
      );
    };

    const rootBgColor = loading
      ? 'var(--color-background-disabled)'
      : hideBg
        ? 'var(--color-background-primary)'
        : hasEffectiveCover
          ? resolvePublicWorksheetCoverBgColor(theme, themeMode)
          : 'var(--color-background-secondary)';

    return (
      <div
        className={cx('publicWorksheet', {
          hideBg,
          hasCover: hasEffectiveCover,
          noCover: !hasEffectiveCover,
          layoutCoverBg: layoutMode === 1,
          layoutCoverInline: layoutMode === 2,
        })}
        style={{
          ...(formThemeVars as React.CSSProperties),
          backgroundColor: rootBgColor,
        }}
      >
        {!loading && (
          <DocumentTitle
            title={
              status !== FILL_STATUS.NEED_FILL_PASSWORD
                ? worksheetId
                  ? publicWorksheetInfo.name || _l('公开表单')
                  : loadError
                    ? _l('公开表单')
                    : _l('你访问的表单不存在')
                : _l('填写密码')
            }
          />
        )}

        {!loading && status === FILL_STATUS.NEED_FILL_PASSWORD ? (
          <VerificationPass
            validatorPassPromise={(value, captchaResult) => {
              return new Promise((resolve, reject) => {
                if (value) {
                  const params = {
                    shareId: this.shareId,
                    passWord: value,
                    ...captchaResult,
                  };
                  getPublicWorksheet(params, info => {
                    if (info) {
                      this.setState({ loading: false, ...info });
                      if (info.status === FILL_STATUS.NOT_IN_FILL_TIME) {
                        alert(_l('你访问的表单暂未开放!'), 3);
                      }

                      resolve(info);
                    } else {
                      reject();
                    }
                  });
                } else {
                  reject();
                }
              });
            }}
          />
        ) : (
          <ScrollView className="flex">
            {(hideBg || layoutMode === 2) && !loading ? (
              renderContent()
            ) : (
              <BgContainer
                coverUrl={hasEffectiveCover ? coverPic || '' : ''}
                theme={loading ? 'var(--color-background-disabled)' : theme}
                compactNoCover={compactNoCover}
                isDisplayAvatar={!isPreview && writeScope !== 1 && !loading}
              >
                {renderContent()}
              </BgContainer>
            )}
          </ScrollView>
        )}
        {this.renderPreFillDesc()}
      </div>
    );
  }
}
