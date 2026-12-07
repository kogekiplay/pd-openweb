import { Component, createRef, Fragment, useEffect, useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon, Input, Textarea } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import projectEncryptAjax from 'src/api/projectEncrypt';
import { handleMask } from 'src/pages/Admin/util';
import copy from 'src/utils/copyToClipboard';
import AddEditRulesDialog from './AddEditRulesDialog';
import { encryptList } from './constant';

const BaseInfoWrap = styled(Dialog)`
  .ming.Input {
    height: 34px;
    border: 1px solid var(--color-border-secondary);
    background: var(--color-background-primary);
    border-radius: var(--radius-sm);
  }
  .ming.Textarea {
    border: 1px solid var(--color-border-secondary);
  }
  .ming.Input:hover,
  .ming.Input:focus,
  .ming.Textarea:hover:not(:disabled),
  .ming.Textarea:focus {
    border-color: var(--color-primary);
  }
`;

const Wrap = styled.div`
  width: 100%;
  color: var(--color-text-secondary);
  font-size: var(--font-sm);
  padding: var(--space-5) var(--space-5) 0;
  overflow: auto;
  .keyInfo {
    white-space: pre-wrap;
    word-break: break-word;
    -webkit-line-clamp: 2;
  }
`;

const errors: Record<number, string> = { 0: _l('保存失败'), 3: _l('名称重复'), 21: _l('Key无效'), 22: _l('IV无效') };

type RuleDetails = {
  name?: string | undefined;
  remark?: string | undefined;
  isDefault?: boolean | undefined;
  encryptRuleId?: string;
  [key: string]: unknown;
};
type EncryptBaseProps = {
  projectId?: string | undefined;
  encryptRuleId?: string | undefined;
  ruleDetail?: RuleDetails | undefined;
  updateCurrentRow?: ((data: RuleDetails) => void) | undefined;
};
type EditBaseProps = EncryptBaseProps & {
  visible?: boolean | undefined;
  onCancel: () => void;
  getDetail?: () => void;
};

function EditBaseInfo(props: EditBaseProps) {
  const { visible, onCancel, ruleDetail = {}, projectId, getDetail = () => {}, updateCurrentRow = () => {} } = props;
  const [ruleName, setRuleName] = useState(ruleDetail.name);
  const [remark, setRemark] = useState(ruleDetail.remark);
  const ruleNameInput = createRef<HTMLInputElement>();

  useEffect(() => {
    if (ruleNameInput && ruleNameInput.current) {
      ruleNameInput.current.focus();
    }

    setRuleName(ruleDetail.name);
  }, [ruleDetail.name]);

  useEffect(() => {
    setRemark(ruleDetail.remark);
  }, [ruleDetail.remark]);

  return (
    <BaseInfoWrap
      title={_l('修改信息')}
      visible={visible}
      onCancel={onCancel}
      okText={_l('保存')}
      onOk={() => {
        projectEncryptAjax
          .editEncryptRule({
            projectId,
            encryptRuleId: ruleDetail.encryptRuleId,
            editeEncryptRule: {
              name: ruleName,
              remark: remark || '',
            },
          })
          .then(res => {
            if (res.code === 1) {
              alert(_l('保存成功'));
              updateCurrentRow({ name: ruleName, remark: remark || '' });
              getDetail();
              onCancel();
            } else {
              alert(errors[res.code] || _l('保存失败'), 2);
            }
          });
      }}
    >
      <div className="bold mBottom10">{_l('规则名称')}</div>
      <Input
        manualRef={ruleNameInput}
        className="mBottom30 w100"
        maxLength={50}
        value={ruleName}
        placeholder={_l('请输入')}
        onChange={val => setRuleName(val)}
        disabled={ruleDetail.isDefault}
      />
      <div className="bold mBottom10">{_l('备注')}</div>
      <Textarea
        className="remarkTextarea"
        placeholder={_l('请输入')}
        maxLength={200}
        value={remark}
        onChange={val => setRemark(val)}
      />
    </BaseInfoWrap>
  );
}

export default class EncryptBaseInfo extends Component<EncryptBaseProps, any> {
  declare getDataList: (() => void) | undefined;
  constructor(props: EncryptBaseProps) {
    super(props);
    this.state = {
      maskKey: true,
      maskIv: true,
      maskEncryptUrl: true,
      maskDecryptUrl: true,
      maskToken: true,
    };
  }
  override componentDidMount() {
    if (this.props.ruleDetail) {
      this.setState({ ruleDetail: this.props.ruleDetail });
    } else {
      this.getDetail();
    }
  }
  getDetail = () => {
    projectEncryptAjax
      .getEncryptRule({
        projectId: this.props.projectId,
        encryptRuleId: this.props.encryptRuleId,
      })
      .then(res => {
        this.setState({ ruleDetail: res.encryptRule });
      });
  };
  override render() {
    const {
      showEditBaseInfo,
      ruleDetail = {},
      maskIv,
      maskKey,
      maskEncryptUrl,
      maskDecryptUrl,
      maskToken,
      showEditEncryptConfig,
    } = this.state;
    const { projectId } = this.props;

    return (
      <Wrap>
        <div className="encryptWay flexRow">
          <span className="Font17 bold mRight6 textPrimary">{ruleDetail.name}</span>
          {ruleDetail.type !== 1000 && !ruleDetail.isSystem && (
            <Icon icon="edit" className="textDisabled Hand" onClick={() => this.setState({ showEditBaseInfo: true })} />
          )}
          {ruleDetail.type === 1000 && (
            <Fragment>
              <div className="flex"></div>
              <div className="flex-shrink-0">
                <span
                  className="colorPrimary hoverColorPrimaryDark Hand"
                  onClick={() => this.setState({ showEditEncryptConfig: true })}
                >
                  {_l('编辑配置')}
                </span>
              </div>
            </Fragment>
          )}
        </div>
        <div className="mBottom30 ellipsis" title={ruleDetail.remark}>
          {ruleDetail.remark}
        </div>
        <div>{_l('加密方式')}</div>
        <div className="textPrimary mBottom30">
          {_.get(_.find(encryptList, it => it.value === ruleDetail.type) || {}, 'label')}
        </div>
        {ruleDetail.type == 1000 ? (
          <Fragment>
            <div>{_l('加密请求地址')}</div>
            <div className="textPrimary mBottom30">
              {handleMask(ruleDetail.encryptUrl, maskEncryptUrl)}
              <Tooltip title={maskEncryptUrl ? _l('解码') : _l('掩码')}>
                <Icon
                  icon={maskEncryptUrl ? 'eye_off' : 'eye'}
                  className="Font14 textDisabled mLeft10"
                  onClick={() => this.setState({ maskEncryptUrl: !maskEncryptUrl })}
                />
              </Tooltip>
              <Tooltip title={_l('复制')}>
                <Icon
                  icon="content_copy"
                  className="Font14 textDisabled mLeft10 pointer"
                  onClick={() => {
                    copy(ruleDetail.encryptUrl);
                    alert(_l('复制成功'), 1);
                  }}
                />
              </Tooltip>
            </div>
            <div>{_l('解密请求地址')}</div>
            <div className="textPrimary mBottom30">
              {handleMask(ruleDetail.decryptUrl, maskDecryptUrl)}
              <Tooltip title={maskDecryptUrl ? _l('解码') : _l('掩码')}>
                <Icon
                  icon={maskDecryptUrl ? 'eye_off' : 'eye'}
                  className="Font14 textDisabled mLeft10"
                  onClick={() => this.setState({ maskDecryptUrl: !maskDecryptUrl })}
                />
              </Tooltip>
              <Tooltip title={_l('复制')}>
                <Icon
                  icon="content_copy"
                  className="Font14 textDisabled mLeft10 pointer"
                  onClick={() => {
                    copy(ruleDetail.decryptUrl);
                    alert(_l('复制成功'), 1);
                  }}
                />
              </Tooltip>
            </div>
            <div>Token</div>
            <div className="textPrimary mBottom30">
              {ruleDetail.token ? (
                <Fragment>
                  {handleMask(ruleDetail.token, maskToken)}
                  <Tooltip title={maskToken ? _l('解码') : _l('掩码')}>
                    <Icon
                      icon={maskToken ? 'eye_off' : 'eye'}
                      className="Font14 textDisabled mLeft10"
                      onClick={() => this.setState({ maskToken: !maskToken })}
                    />
                  </Tooltip>
                  <Tooltip title={_l('复制')}>
                    <Icon
                      icon="content_copy"
                      className="Font14 textDisabled mLeft10 pointer"
                      onClick={() => {
                        copy(ruleDetail.token);
                        alert(_l('复制成功'), 1);
                      }}
                    />
                  </Tooltip>
                </Fragment>
              ) : (
                ''
              )}
            </div>
          </Fragment>
        ) : (
          <Fragment>
            <div>Key</div>
            <div className="textPrimary mBottom30 keyInfo">
              {handleMask(ruleDetail.key, maskKey)}
              <Tooltip title={maskKey ? _l('解码') : _l('掩码')}>
                <Icon
                  icon={maskKey ? 'eye_off' : 'eye'}
                  className="Font14 textDisabled mLeft10"
                  onClick={() => this.setState({ maskKey: !maskKey })}
                />
              </Tooltip>
              <Tooltip title={_l('复制')}>
                <Icon
                  icon="content_copy"
                  className="Font14 textDisabled mLeft10 pointer"
                  onClick={() => {
                    copy(ruleDetail.key);
                    alert(_l('复制成功'), 1);
                  }}
                />
              </Tooltip>
            </div>
            <div>IV</div>
            <div className="textPrimary mBottom30">
              {handleMask(ruleDetail.iv, maskIv)}
              <Tooltip title={maskIv ? _l('解码') : _l('掩码')}>
                <Icon
                  icon={maskIv ? 'eye_off' : 'eye'}
                  className="Font14 textDisabled mLeft10"
                  onClick={() => this.setState({ maskIv: !maskIv })}
                />
              </Tooltip>
              <Tooltip title={_l('复制')}>
                <Icon
                  icon="content_copy"
                  className="Font14 textDisabled mLeft10 pointer"
                  onClick={() => {
                    copy(ruleDetail.iv);
                    alert(_l('复制成功'), 1);
                  }}
                />
              </Tooltip>
            </div>
          </Fragment>
        )}

        <EditBaseInfo
          visible={showEditBaseInfo}
          projectId={projectId}
          ruleDetail={ruleDetail}
          updateCurrentRow={this.props.updateCurrentRow}
          getDetail={this.getDetail}
          onCancel={() => this.setState({ showEditBaseInfo: false })}
        />

        {showEditEncryptConfig && (
          <AddEditRulesDialog
            type="edit"
            projectId={projectId}
            visible={showEditEncryptConfig}
            ruleList={[]}
            ruleDetail={ruleDetail}
            onCancel={() => this.setState({ showEditEncryptConfig: false })}
            getDataList={() => this.setState({ pageIndex: 1 }, this.getDataList)}
            updateCurrentRow={(data: RuleDetails) => {
              this.setState({ ruleDetail: { ...ruleDetail, ...data } });
              this.props.updateCurrentRow!(data);
            }}
          />
        )}
      </Wrap>
    );
  }
}
