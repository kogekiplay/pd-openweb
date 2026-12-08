import type { ComponentProps } from 'react';
import type { RecordRow } from 'src/utils/controlTypes';
import { Component, Fragment } from 'react';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import styled from 'styled-components';
import { Button } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import homeAppApi from 'src/api/homeApp';
import worksheetApi from 'src/api/worksheet';
import State from 'mobile/RecordList/State/index.js';
import successPng from 'src/pages/NewRecord/success.png';
import { getRequest } from 'src/utils/common';
import { compatibleMDJS } from 'src/utils/project';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import AppPermissions from '../components/AppPermissions';
import retryableComponent from 'src/utils/retryableComponent';

const MobileNewRecord = retryableComponent(() => import('worksheet/common/newRecord/MobileNewRecord'), { dismiss: props => props.hideNewRecord?.() });

const STATUS = {
  NORMAL: 1,
  SUCCESS: 2,
  ERROR: 3,
};

const Success = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  img {
    width: 120px;
  }
  .status {
    font-size: 17px;
    color: var(--color-text-secondary);
    margin: var(--space-6) 0 var(--space-8);
  }
`;

class AddRecord extends Component<any, any> {
  constructor(props: AddRecord['props']) {
    super(props);
    this.state = {
      loading: true,
      worksheetInfo: undefined,
      status: STATUS.NORMAL,
      writeControls: [],
    };
  }
  override componentDidMount() {
    const { params = {} } = this.props['match'] || {};
    const { btnId } = getRequest();
    const { appId, worksheetId } = this.props;
    worksheetApi
      .getWorksheetInfo({
        appId: params.appId || appId,
        worksheetId: params.worksheetId || worksheetId,
        getTemplate: true,
        getViews: true,
      })
      .then(data => {
        compatibleMDJS('workItemInfo', { item: data }); // APP内网页集成新建记录落地页根据配置显示草稿箱入口
        if (btnId) {
          worksheetApi
            .getWorksheetBtnByID({
              appId: params.appId || appId,
              worksheetId: params.worksheetId || worksheetId,
              btnId,
            })
            // 同理：解构 undefined 会抛，一样会把上面那个失败分支挡住
            .then(res => {
              this.setState({ loading: false, worksheetInfo: data, writeControls: _.get(res, 'writeControls') || [] });
            });
        } else {
          /* 【取不到模板时不能直接往下写】getWorksheetInfo 失败时（无权限、表被删、
             入口上下文不对等）返回的响应里【没有 template】，只有 resultCode。
             原先这里直接 `data.template!.controls = ...`，当场抛
             "Cannot read properties of undefined (reading 'controls')"，
             setState 永远执行不到 —— loading 一直是 true，用户看到的是【白屏】。

             而下面 render 里本来就写了 `worksheetInfo.resultCode !== 1` 的失败分支
             （显示「该表已删除或没有权限」），是这次崩溃把它挡在了外面。
             实测：直接访问 /mobile/addRecord/<appId>/<worksheetId>/<viewId>，
             接口返回 resultCode: 4 且无 template，页面标题有、内容 0 字。 */
          if (_.get(data, 'template.controls')) {
            data.template!.controls = replaceControlsTranslateInfo(
              params.appId || appId,
              params.worksheetId || worksheetId,
              data.template!.controls,
            );
          }

          this.setState({ loading: false, worksheetInfo: data });
        }
      });
  }
  override render() {
    const { params = {} } = this.props['match'] || {};
    const { appId, worksheetId, viewId, defaultFormData = {}, defaultFormDataEditable } = this.props;
    const { loading, worksheetInfo, writeControls, status } = this.state;

    return (
      <div className="h100" style={{ backgroundColor: 'var(--color-background-primary)' }}>
        {loading ? (
          <div className="flexRow justifyContentCenter alignItemsCenter h100">
            <SpinLoading color="primary" />
          </div>
        ) : worksheetInfo.resultCode !== 1 ? (
          <State type="sheet" />
        ) : (
          <div className="h100 pTop20">
            {status !== STATUS.NORMAL && (
              <Fragment>
                {status === STATUS.ERROR && _l('您没有新建记录权限，请联系该应用管理员')}
                {status === STATUS.SUCCESS && (
                  <Success className="h100">
                    <img src={successPng} alt="" />
                    <span className="status">{_l('创建成功')}</span>
                    <div>
                      {_.get(worksheetInfo, 'advancedSetting.continueBtnVisible') && (
                        <Button onClick={() => this.setState({ status: STATUS.NORMAL })}>{_l('继续创建')}</Button>
                      )}
                      <Button
                        type="ghost"
                        className="mLeft10"
                        onClick={() => {
                          homeAppApi
                            .getAppSimpleInfo({
                              workSheetId: params.worksheetId,
                            })
                            .then(data => {
                              const { appId, appSectionId } = data;
                              window.mobileNavigateTo(
                                `/mobile/recordList/${appId}/${appSectionId}/${params.worksheetId}/${params.viewId}`,
                              );
                            });
                        }}
                      >
                        {_l('查看我的数据')}
                      </Button>
                    </div>
                  </Success>
                )}
              </Fragment>
            )}
            {status === STATUS.NORMAL && (
              <MobileNewRecord
                appId={params.appId || appId}
                worksheetId={params.worksheetId || worksheetId}
                viewId={params.viewId || viewId}
                worksheetInfo={worksheetInfo}
                writeControls={writeControls}
                addType={2}
                notDialog={true}
                changeWorksheetStatusCode={() => this.setState({ status: STATUS.ERROR })}
                openRecord={(recordId: string, openViewId?: string) => {
                  window.mobileNavigateTo(
                    `/mobile/record/${params.appId || appId}/${params.worksheetId || worksheetId}${openViewId ? `/${openViewId}` : ''}/${recordId}`,
                    true,
                  );
                }}
                onAdd={(_data: RecordRow, { continueAdd }: { continueAdd?: boolean }) => {
                  if (!continueAdd) {
                    this.setState({ status: STATUS.SUCCESS });
                  }
                }}
                defaultFormData={defaultFormData}
                defaultFormDataEditable={defaultFormDataEditable}
              />
            )}
          </div>
        )}
      </div>
    );
  }
}

export default AppPermissions(AddRecord);

export const openAddRecord = (props: ComponentProps<typeof MobileNewRecord>) => functionWrap(MobileNewRecord, { ...props, closeFnName: 'hideNewRecord' });
