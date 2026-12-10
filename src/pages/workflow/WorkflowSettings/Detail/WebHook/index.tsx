import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Dialog, Dropdown, Icon, LoadDiv, Radio, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import flowNode from '../../../api/flowNode';
import { pathCompletion } from 'src/utils/common';
import { ACTION_ID, APP_TYPE, METHODS_TYPE } from '../../enum';
import { checkJSON, formatTestParameters } from '../../utils';
import {
  CustomTextarea,
  DetailFooter,
  DetailHeader,
  FindResult,
  KeyPairs,
  ParameterList,
  SelectNodeObject,
  SpecificFieldsValue,
  TestParameter,
} from '../components';

interface JsonAuthIdOptions {
  json?: ApiPayload | undefined;
  authId?: string | undefined;
}

interface WebHookProps {
  selectNodeId: string;
  selectNodeName: string;
  haveChange: (changed: boolean) => void;
  processId: string;
  selectNodeType: number;
  isIntegration: boolean;
  updateNodeData: (data: ApiPayload) => void;
  closeDetail: () => void;
  companyId: string;
  relationId: string;
  isPlugin: boolean;
  connectId: string;
  hasAuth: boolean;
  instanceId?: string;
}

interface WebHookState {
  data: ApiPayload;
  errorMsgArray: ApiPayload;
  saveRequest: boolean;
  sendRequest: boolean;
  showTestDialog: boolean;
  testArray: ApiPayload;
  fileArray: ApiPayload;
}

const GenerateJSONBox = styled.textarea`
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  height: 340px;
  overflow: auto;
  width: 100%;
  border: 1px solid var(--color-border-primary);
  resize: none;
  &:focus {
    border-color: var(--color-primary);
  }
`;

export default class WebHook extends Component<any, any> {
  declare props: Readonly<WebHookProps> & Record<string, unknown>;
  declare state: Readonly<WebHookState>;
  declare cacheResult: Awaited<ReturnType<typeof flowNode.getNodeDetail>>;
  constructor(props: WebHookProps) {
    super(props);
    this.state = {
      data: {},
      saveRequest: false,
      sendRequest: false,
      showTestDialog: false,
      testArray: [],
      fileArray: [],
      errorMsgArray: [],
    };
  }

  override componentDidMount() {
    this.getNodeDetail(this.props);
  }

  /**
   * 获取节点详情
   */

  override componentDidUpdate(prevProps: WebHookProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.selectNodeId !== prevProps.selectNodeId) {
        this.getNodeDetail(this.props);
      }

      if (
        this.props.selectNodeName &&
        this.props.selectNodeName !== prevProps.selectNodeName &&
        this.props.selectNodeId === prevProps.selectNodeId &&
        !_.isEmpty(this.state.data)
      ) {
        this.updateSource({
          name: this.props.selectNodeName,
        });
      }
    }
  }

  /**
   * 获取节点详情
   */
  getNodeDetail(props: WebHookProps) {
    const { processId, selectNodeId, selectNodeType, isIntegration, instanceId } = props;

    flowNode
      .getNodeDetail({ processId, nodeId: selectNodeId, flowNodeType: selectNodeType, instanceId }, { isIntegration })
      .then(result => {
        if (!this.cacheResult) {
          this.cacheResult = _.cloneDeep(result);
        }

        if (!result.headers.length) {
          result.headers.push({
            name: '',
            value: '',
          });
        }

        if (!result.formControls.length) {
          result.formControls.push({
            name: '',
            value: '',
          });
        }

        const errorMsgArray = Object.keys(result.errorMap).map(key => {
          return { key, value: result.errorMap[key] };
        });

        this.setState({
          data: result,
          errorMsgArray: errorMsgArray.length ? errorMsgArray : [{ key: '', value: '' }],
        });
      });
  }

  /**
   * 下拉框更改
   */
  onChange = (selectNodeId: string) => {
    const { data } = this.state;
    const selectNodeObj = _.find(data.appList, item => item.nodeId === selectNodeId);

    this.updateSource({ selectNodeId, selectNodeObj });
  };

  /**
   * 更新data数据
   */
  updateSource = (obj: ApiPayload, callback = () => {}) => {
    this.props.haveChange(true);
    this.setState({ data: Object.assign({}, this.state.data, obj) }, callback);
  };

  /**
   * open checksheet
   */
  openChecksheet = () => {
    const { data } = this.state;
    const { selectNodeId } = data;

    if (!selectNodeId) {
      alert(_l('必须先选择一个对象'), 2);
      return;
    }

    window.open(
      pathCompletion(`/workflow/checksheet/${this.props.processId}/${this.props.selectNodeId}/${selectNodeId}`),
    );
  };

  /**
   * 保存
   */
  onSave = () => {
    const { data, saveRequest, errorMsgArray } = this.state;
    const {
      selectNodeId,
      name,
      sendContent,
      body,
      headers,
      method,
      contentType,
      formControls,
      settings,
      testMap,
      successCode,
      errorMsg,
      executeType,
      authId,
      ignoreValueEmpty,
      disabledCode,
    } = data;
    const handleFormControls = formControls
      .filter((item: { name: string }) => item.name)
      .map((item: { type: number; }) => {
        if (!item.type) {
          item.type = 2;
        }

        return item;
      });

    if (data.appType === APP_TYPE.SHEET && !selectNodeId) {
      alert(_l('必须先选择一个对象'), 2);
      return;
    }

    if (!sendContent.trim()) {
      alert(_l('API URL必填'), 2);
      return;
    }

    let hasError = 0;
    let errorMap: Record<string, ApiPayload> = {};

    if (errorMsgArray.length) {
      errorMsgArray
        .filter((item: { key: string; value: ApiPayload }) => item.key || item.value)
        .forEach((item: { key: string; value: ApiPayload }) => {
          if (!item.key || !item.value) {
            hasError++;
          } else {
            errorMap[item.key] = item.value;
          }
        });
    }

    if (hasError) {
      alert(_l('指定状态码和错误消息不能为空'), 2);
      return;
    }

    if (saveRequest || _.isEqual(data, this.cacheResult)) {
      return;
    }

    flowNode
      .saveNode(
        {
          processId: this.props.processId,
          nodeId: this.props.selectNodeId,
          flowNodeType: this.props.selectNodeType,
          name: name.trim(),
          selectNodeId,
          sendContent: sendContent.trim(),
          body,
          headers: headers.filter((item: { name: string }) => item.name),
          method,
          contentType,
          formControls: handleFormControls,
          settings,
          testMap,
          successCode,
          errorMap,
          errorMsg,
          executeType,
          authId,
          ignoreValueEmpty,
          disabledCode,
        },
        { isIntegration: this.props.isIntegration },
      )
      .then(result => {
        this.props.updateNodeData(result);
        this.props.closeDetail();
      });

    this.setState({ saveRequest: true });
  };

  /**
   * 渲染默认数据
   */
  renderDefaultSource() {
    const { data } = this.state;

    return (
      <Fragment>
        <div className="Font13 bold">{_l('数据对象')}</div>
        <div className="Font13 textSecondary mTop10">{_l('当前流程中的节点对象')}</div>

        <SelectNodeObject
          appList={data.appList}
          selectNodeId={data.selectNodeId}
          selectNodeObj={data.selectNodeObj}
          onChange={this.onChange}
        />

        <div className="mTop20">{this.renderUrl()}</div>
        {this.renderHeaders()}

        <div className="textSecondary mTop15 flexRow alignItemsCenter">
          <Icon icon="info_outline" className="mRight5 Font16" />
          {_l('查看发送数据的')}
          <a className="mLeft5" onClick={this.openChecksheet}>
            {_l('字段对照表')}
          </a>
        </div>
      </Fragment>
    );
  }

  /**
   * 渲染自定义数据
   */
  renderCustomSource() {
    const { selectNodeType, isIntegration, connectId, hasAuth } = this.props;
    const { data, showTestDialog, testArray, fileArray } = this.state;

    return (
      <Fragment>
        {this.renderUrl()}
        {this.renderHeaders()}
        {!_.includes([1, 4, 5], data.method) && this.renderBody()}

        {!window.platformENV.isOverseas && !window.platformENV.isLocal && (
          <Fragment>
            <div className="Font13 bold mTop20">{_l('可信 IP 地址')}</div>
            <div className="mTop10 textSecondary">
              {_l('某些第三方平台需要设置白名单 IP 才能调用API，以下是系统使用的 IP 地址')}
            </div>
            <div className="mTop10">{data.realIp}</div>
          </Fragment>
        )}

        {this.renderCustomErrorMessage()}

        <div className="Font13 bold mTop20">{_l('返回参数列表')}</div>
        <div className="mTop10 textSecondary">{_l('向URL发送请求测试获取参数列表；请求中的动态参数将取测试值')}</div>
        <div className="mTop15 webhookBtn InlineBlock" onClick={this.test}>
          {_l('测试 API')}
        </div>

        {!!(data.controls || []).length && (
          <Fragment>
            {data.requestDate && (
              <div className="mTop25 textSecondary">
                {_l('请求时间 %0, 状态码 %1，耗时 %2 秒', data.requestDate, data.statusCode, data.requestTime / 1000)}
              </div>
            )}
            <div className="mTop15 flexRow">
              <div className="bold flex">{_l('响应 Body')}</div>
              <div className="colorPrimary hoverColorPrimaryDark pointer" onClick={this.generateFromJSON}>
                {_l('从 JSON 导入响应示例')}
              </div>
            </div>
            <ParameterList controls={data.controls.filter((item: { enumDefault: number; }) => item.enumDefault === 0)} />
            <div className="mTop15 bold">{_l('响应 Header')}</div>
            <ParameterList controls={data.controls.filter((item: { enumDefault: number; }) => item.enumDefault === 1)} hideControlType />
          </Fragment>
        )}

        {!isIntegration && (
          <FindResult nodeType={selectNodeType} executeType={data.executeType} updateSource={this.updateSource as (obj?: Record<string, unknown>, callback?: () => void) => void} />
        )}

        {showTestDialog && (
          <TestParameter
            title={_l('编辑 API 测试数据')}
            onOk={(testMap?: ApiPayload, authId?: string) => this.send(testMap, { authId })}
            onClose={() => this.setState({ showTestDialog: false })}
            testArray={testArray}
            fileArray={fileArray}
            formulaMap={data.formulaMap}
            testMap={data.testMap}
            authId={data.authId}
            connectId={connectId}
            hasAuth={hasAuth}
            {...{ hasMore: false }}
          />
        )}
      </Fragment>
    );
  }

  /**
   * 渲染body
   */
  renderBody() {
    const { data } = this.state;
    const contentTypes = [
      { text: 'form-data', value: 4 },
      { text: 'x-www-form-urlencoded', value: 1 },
      { text: 'raw', value: 2 },
      { text: 'binary', value: 5 },
    ];

    return (
      <Fragment>
        <div className="Font13 bold mTop20">Body</div>
        <div className="flexRow mTop7">
          {contentTypes.map((item, i) => {
            return (
              <div
                className="alignItemsCenter flexRow minHeight36"
                style={{ flex: item.value === 1 ? 1.2 : 1 }}
                key={i}
              >
                <Radio
                  text={item.text}
                  checked={data.contentType === item.value || (data.contentType === 3 && item.value === 2)}
                  onClick={() =>
                    this.updateSource({
                      contentType: item.value,
                      body: '',
                      formControls: [
                        Object.assign(
                          { name: item.value === 5 ? 'file' : '', value: '' },
                          item.value === 4 ? { type: 2 } : item.value === 5 ? { type: 14 } : {},
                        ),
                      ],
                    })
                  }
                />
                {item.value === 2 && _.includes([2, 3], data.contentType) && (
                  <Dropdown
                    style={{ marginLeft: -15 }}
                    data={[
                      { text: 'Text', value: 3 },
                      { text: 'JSON', value: 2 },
                    ]}
                    value={data.contentType}
                    onChange={value => this.updateSource({ contentType: value })}
                  />
                )}
              </div>
            );
          })}
        </div>

        {_.includes([4, 5], data.contentType) && (
          <div className="Font13 textSecondary mTop5">{_l('此模式下允许发送10M以内附件')}</div>
        )}

        {_.includes([1, 4, 5], data.contentType) && (
          <KeyPairs
            key={this.props.selectNodeId}
          {...({} as Pick<React.ComponentProps<typeof KeyPairs>, "ignoreValueEmpty">)}
            projectId={this.props.companyId}
            processId={this.props.processId}
            relationId={this.props.relationId}
            selectNodeId={this.props.selectNodeId}
            isIntegration={this.props.isIntegration}
            isPlugin={this.props.isPlugin}
            source={data.formControls}
            sourceKey="formControls"
            showType={data.contentType === 4}
            onlyFile={data.contentType === 5}
            formulaMap={data.formulaMap}
            btnText={data.contentType === 4 ? '+ Form' : data.contentType === 5 ? '' : '+ key-value pairs'}
            showIgnoreEmpty={_.includes([1, 4], data.contentType)}
            ignoreValueEmpty={data.ignoreValueEmpty}
            updateSource={this.updateSource as (obj?: Record<string, unknown>, callback?: () => void) => void}
          />
        )}

        {_.includes([2, 3], data.contentType) && (
          <CustomTextarea
            className="minH100"
            projectId={this.props.companyId}
            processId={this.props.processId}
            relationId={this.props.relationId}
            selectNodeId={this.props.selectNodeId}
            isIntegration={this.props.isIntegration}
            isPlugin={this.props.isPlugin}
            type={2}
            content={data.body}
            formulaMap={data.formulaMap}
            onChange={(_err, value) => this.updateSource({ body: value })}
            updateSource={this.updateSource as (obj?: Record<string, unknown>, callback?: () => void) => void}
          />
        )}
      </Fragment>
    );
  }

  /**
   * 渲染URL
   */
  renderUrl() {
    const { data } = this.state;

    return (
      <Fragment>
        <div className="Font13 bold">{_l('API URL （必填）')}</div>
        <div className="mTop10 textSecondary flexRow">
          <div className="flex">{_l('将向对应的HTTP地址发送请求；URL后面可以拼接参数')} </div>
          <Checkbox
            className="flexRow"
            text={_l('使用网络代理')}
            checked={data.settings.useProxy}
            onClick={(checked: boolean) =>
              this.updateSource({ settings: Object.assign({}, data.settings, { useProxy: !checked }) })
            }
          />
          <Tooltip title={_l('需要管理员在「组织管理-安全-数据」中配置')}>
            <Icon icon="info_outline" className="textSecondary mTop3 mLeft10 mRight20" />
          </Tooltip>
          <Checkbox
            className="flexRow"
            text={_l('开启SSL证书验证')}
            checked={data.settings.openSSL}
            onClick={(checked: boolean) =>
              this.updateSource({ settings: Object.assign({}, data.settings, { openSSL: !checked }) })
            }
          />
        </div>

        <div className="flexRow">
          <Dropdown
            className="flowDropdown mTop10 mRight10"
            style={{ width: 120 }}
            data={METHODS_TYPE.filter(o => !o.disabled)}
            value={data.method === 4 ? 14 : data.method}
            border
            onChange={method => this.updateSource({ method, body: _.includes([1, 5], method) ? '' : data.body })}
          />
          <div className="flex" style={{ minWidth: 0 }}>
            <CustomTextarea
              projectId={this.props.companyId}
              processId={this.props.processId}
              relationId={this.props.relationId}
              selectNodeId={this.props.selectNodeId}
              isIntegration={this.props.isIntegration}
              isPlugin={this.props.isPlugin}
              type={2}
              height={0}
              content={data.sendContent}
              formulaMap={data.formulaMap}
              onChange={(_err, value) => this.updateSource({ sendContent: value })}
              updateSource={this.updateSource as (obj?: Record<string, unknown>, callback?: () => void) => void}
            />
          </div>
        </div>
      </Fragment>
    );
  }

  /**
   * 渲染headers
   */
  renderHeaders() {
    const { data } = this.state;

    return (
      <Fragment>
        <div className="Font13 bold mTop20">Headers</div>
        <KeyPairs
          key={this.props.selectNodeId}
          {...({} as Pick<React.ComponentProps<typeof KeyPairs>, "ignoreValueEmpty">)}
          projectId={this.props.companyId}
          processId={this.props.processId}
          relationId={this.props.relationId}
          selectNodeId={this.props.selectNodeId}
          isIntegration={this.props.isIntegration}
          isPlugin={this.props.isPlugin}
          source={data.headers}
          sourceKey="headers"
          formulaMap={data.formulaMap}
          updateSource={this.updateSource as (obj?: Record<string, unknown>, callback?: () => void) => void}
          btnText="+ header"
        />
      </Fragment>
    );
  }

  /**
   * 测试
   */
  test = () => {
    const { data } = this.state;
    const { sendContent, headers, formControls, body } = data;
    const testArray = _.uniq(
      (
        sendContent +
        JSON.stringify(headers) +
        JSON.stringify(formControls.filter((item: { type: number; }) => item.type !== 14)) +
        body
      ).match(/\$[^ \r\n]+?\$/g) || [],
    );
    const fileArray = _.uniq(
      JSON.stringify(formControls.filter((item: { type: number; }) => item.type === 14)).match(/\$[^ \r\n]+?\$/g) || [],
    );

    if (!(testArray.length + fileArray.length)) {
      this.send();
    } else {
      this.setState({
        showTestDialog: true,
        testArray,
        fileArray,
      });
    }
  };

  /**
   * 发送
   */
  send = (testMap = {}, { json, authId }: JsonAuthIdOptions = {}) => {
    const { processId, selectNodeId, isIntegration } = this.props;
    const { data, sendRequest } = this.state;
    const {
      headers,
      body,
      sendContent,
      method,
      formControls,
      contentType,
      settings,
      ignoreValueEmpty,
      successCode,
      disabledCode,
    } = data;

    this.setState({ showTestDialog: false });

    if (!sendContent) {
      alert(_l('API URL必填'), 2);
      return;
    }

    if (sendRequest) {
      return;
    }

    flowNode
      .webHookTestRequest(
        {
          processId,
          nodeId: selectNodeId,
          method,
          url: formatTestParameters(sendContent, testMap).trim(),
          headers: formatTestParameters(
            headers.filter((item: { name: string }) => item.name),
            testMap,
            true,
          ),
          body: formatTestParameters(body, testMap),
          formControls: formatTestParameters(
            formControls.filter((item: { name: string }) => item.name),
            testMap,
            true,
          ),
          contentType,
          settings,
          json,
          authId,
          ignoreValueEmpty,
          successCode,
          disabledCode,
        },
        { isIntegration },
      )
      .then(result => {
        if (result.status === 1) {
          this.updateSource({
            controls: result.data.controls,
            testMap,
            requestDate: result.requestDate,
            requestTime: result.requestTime,
            statusCode: result.statusCode,
            authId,
          });
        } else {
          this.updateSource({ testMap, authId });
          alert(result.msg || _l('请求异常'), 2);
        }

        this.setState({ sendRequest: false });
      });

    this.setState({ sendRequest: true });
  };

  /**
   * 渲染自定义错误消息
   */
  renderCustomErrorMessage() {
    const { isIntegration } = this.props;
    const { data, errorMsgArray } = this.state;

    return (
      <Fragment>
        {isIntegration && (
          <Fragment>
            <div className="Font13 bold mTop20">{_l('请求失败设置')}</div>
            <div className="Font13 mTop15">{_l('请求时长')}</div>
            <div className="mTop10 flexRow alignItemsCenter">
              <div style={{ width: 120 }}>
                <SpecificFieldsValue
                  projectId={this.props.companyId}
                  processId={this.props.processId}
                  selectNodeId={this.props.selectNodeId}
                  updateSource={({ fieldValue }: { fieldValue: ApiPayload }) =>
                    this.updateSource({
                      settings: Object.assign({}, data.settings, {
                        timeout: fieldValue ? parseInt(fieldValue) : '',
                        maxRetries: fieldValue > 30 ? 0 : data.settings.maxRetries,
                      }),
                    })
                  }
                  type="number"
                  min={5}
                  max={data.settings.sysTimeout > 120 ? data.settings.sysTimeout : 120}
                  hasOtherField={false}
                  data={{ fieldValue: data.settings.timeout }}
                />
              </div>
              <div className="mLeft10">
                {_l('秒')}（5 ~ {data.settings.sysTimeout > 120 ? data.settings.sysTimeout : 120}）
              </div>

              <Checkbox
                style={{ marginLeft: 80 }}
                text={_l('超时自动重试（最多重试2次）')}
                disabled={data.settings.timeout > 30}
                checked={data.settings.maxRetries > 0}
                onClick={(checked: boolean) =>
                  this.updateSource({ settings: Object.assign({}, data.settings, { maxRetries: checked ? 0 : 2 }) })
                }
              />
            </div>
          </Fragment>
        )}

        <div className="Font13 bold mTop20">{_l('响应结果设置')}</div>
        <div className="mTop10">
          <Checkbox
            text={_l('自定义成功/失败状态码（不勾选时，所有状态都视为成功）')}
            checked={!data.disabledCode}
            onClick={() => this.updateSource({ disabledCode: !data.disabledCode })}
          />
        </div>
        {!data.disabledCode && (
          <Fragment>
            <div className="Font13 mTop15">{_l('请求成功的 HTTP 状态码')}</div>
            <div className="flexRow mTop10">
              <input
                name="detailWebHook1"
                autoComplete="off"
                type="text"
                className="flex borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10"
                placeholder={_l('示例：200,201（多个状态码用英文逗号隔开）')}
                value={data.successCode}
                onChange={e => this.updateSource({ successCode: e.target.value.replace(/[^0-9,]/g, '') })}
              />
            </div>

            <div className="Font13 mTop15">{_l('指定 HTTP 状态码错误消息')}</div>
            {errorMsgArray.map((item: { key: string; value: ApiPayload }, i: number) => {
              return (
                <div className="flexRow mTop10 alignItemsCenter" key={i}>
                  <input
                    name="detailWebHook2"
                    autoComplete="off"
                    type="text"
                    style={{ width: 100 }}
                    className="borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10"
                    placeholder={_l('示例：500')}
                    value={item.key}
                    onChange={e => this.updateErrorMsg('key', e.target.value.replace(/[^0-9]/g, ''), i)}
                  />

                  <input
                    name="detailWebHook3"
                    autoComplete="off"
                    type="text"
                    className="flex borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10 mLeft10"
                    placeholder={_l('请输入错误消息')}
                    value={item.value}
                    onChange={e => this.updateErrorMsg('value', e.target.value, i)}
                    onBlur={e => this.updateErrorMsg('value', e.target.value.trim(), i)}
                  />

                  <Icon
                    icon="trash"
                    className="Font16 hoverColorPrimary pointer textDisabled mLeft8"
                    onClick={() => this.deleteErrorMsg(i)}
                  />
                </div>
              );
            })}

            <div className="mTop10">
              <span
                className="hoverColorPrimary pointer textSecondary"
                onClick={() => this.setState({ errorMsgArray: errorMsgArray.concat({ key: '', value: '' }) })}
              >
                + {_l('状态码')}
              </span>
            </div>

            <div className="Font13 mTop15">{_l('返回其他 HTTP 状态码时的默认错误消息')}</div>
            <div className="flexRow mTop10">
              <input
                name="detailWebHook4"
                autoComplete="off"
                type="text"
                className="flex borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10"
                placeholder={_l('请输入错误消息')}
                value={data.errorMsg}
                onChange={e => this.updateSource({ errorMsg: e.target.value })}
                onBlur={e => this.updateSource({ errorMsg: e.target.value.trim() })}
              />
            </div>
          </Fragment>
        )}
      </Fragment>
    );
  }

  /**
   * 更新错误消息
   */
  updateErrorMsg(key: string, value: string, i: string|number) {
    const errorMsgArray = _.cloneDeep(this.state.errorMsgArray);

    errorMsgArray[i][key] = value;
    this.setState({ errorMsgArray });
  }

  /**
   * 删除错误消息
   */
  deleteErrorMsg(i: number) {
    const errorMsgArray = _.cloneDeep(this.state.errorMsgArray);

    _.remove(errorMsgArray, (_o, index) => index === i);
    this.setState({ errorMsgArray });
  }

  /**
   * 从JSON导入响应示例
   */
  generateFromJSON = () => {
    const { data } = this.state;

    Dialog.confirm({
      width: 640,
      title: _l('从 JSON 导入响应示例'),
      description: <GenerateJSONBox id="generateJSON">{data.json}</GenerateJSONBox>,
      onOk: () => {
        return new Promise<void>((resolve, reject) => {
          const json = (document!.getElementById('generateJSON') as HTMLInputElement).value.trim();

          if (!json.trim() || checkJSON(json)) {
            this.updateSource({ json });
            this.send(data.testMap, { json });
            resolve();
          } else {
            alert(_l('JSON格式有错误'), 2);
            reject(true);
          }
        });
      },
    });
  };

  /**
   * 渲染推送数据
   */
  renderPushSource() {
    const { data } = this.state;

    return (
      <Fragment>
        <div className="Font13">
          <span className="textSecondary">
            {_l('用于接收事件推送消息，格式如下：必须为HTTP/HTTPS支持POST请求的公网可访问的地址，不能携带任何参数。')}
          </span>
          <a onClick={this.openChecksheet}>{_l('查看推送数据结构')}</a>
        </div>

        <div className="flexRow mTop10">
          <input
            name="detailWebHook5"
            autoComplete="off"
            type="text"
            className="flex borderColorPrimary actionControlBox pTop0 pBottom0 pLeft10 pRight10"
            placeholder={_l('推送地址')}
            value={data.sendContent}
            onChange={e => this.updateSource({ sendContent: e.target.value.trim() })}
          />
        </div>
      </Fragment>
    );
  }

  override render() {
    const { data } = this.state;

    if (_.isEmpty(data)) {
      return <LoadDiv className="mTop15" />;
    }

    return (
      <Fragment>
        <DetailHeader
          {...this.props}
          data={{ ...data }}
          icon={data.actionId === ACTION_ID.PBC_OUT ? 'icon-sending' : 'icon-workflow_webhook'}
          bg="BGBlueAsh"
          updateSource={this.updateSource as (obj?: Record<string, unknown>, callback?: () => void) => void}
        />
        <div className="flex overflowHidden">
          <ScrollView>
            <div className="workflowDetailBox">
              {_.includes(
                [APP_TYPE.SHEET, APP_TYPE.CUSTOM_ACTION, APP_TYPE.APPROVAL_START, APP_TYPE.EVENT_PUSH],
                data.appType,
              ) &&
                data.actionId !== ACTION_ID.PBC_OUT &&
                this.renderDefaultSource()}
              {data.appType === APP_TYPE.WEBHOOK && this.renderCustomSource()}
              {data.actionId === ACTION_ID.PBC_OUT && this.renderPushSource()}
            </div>
          </ScrollView>
        </div>
        <DetailFooter
          {...this.props}
          isCorrect={
            ((_.includes([APP_TYPE.SHEET, APP_TYPE.EVENT_PUSH], data.appType) && data.selectNodeId) ||
              data.appType === APP_TYPE.WEBHOOK ||
              data.actionId === ACTION_ID.PBC_OUT) &&
            data.sendContent &&
            !_.isEqual(data, this.cacheResult)
          }
          onSave={this.onSave}
        />
      </Fragment>
    );
  }
}
