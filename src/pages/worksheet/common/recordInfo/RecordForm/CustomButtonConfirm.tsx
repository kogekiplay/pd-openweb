import { Fragment, useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import { Select } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon, Menu, MenuItem, Textarea, VerifyPasswordInput } from 'ming-ui';
import verifyPassword, { type VerifyInfo } from 'src/components/verifyPassword';
import { getVerifyValueError } from 'src/utils/domain/security/verification';

const SectionName = styled.div`
  font-size: var(--font-sm);
  color: var(--color-text-title);
  font-weight: 500;
  margin: 18px 0 var(--space-2);
  position: relative;
  &.required {
    &:before {
      position: absolute;
      left: -10px;
      top: 3px;
      color: var(--color-error-text);
      content: '*';
    }
  }
`;
const RemarkTextArea = styled(Textarea)`
  &::placeholder {
    color: var(--color-text-disabled);
  }
`;
const SelectBox = styled(Select)`
  width: 100%;
  &.ant-select-focused {
    &.ant-select,
    & .ant-select {
      --ant-select-border-color: var(--color-primary) !important;
      box-shadow: none !important;
    }
  }
  &.ant-select,
  & .ant-select {
    --ant-select-border-color: var(--color-border-tertiary) !important;
    --ant-select-border-radius: var(--radius-sm) !important;
  }
  &.ant-select-single .ant-select-content,
  .ant-select-single .ant-select-content {
    line-height: 28px !important;
  }
  .ant-select-content {
    height: 36px !important;
    padding: 3px 10px !important;
    transition: none !important;
    .ant-select-selection-item,
    .ant-select-content-value {
      line-height: 28px !important;
    }
  }
  input {
    height: 34px !important;
  }
`;
const MenuBox = styled(Menu)`
  right: 0 !important;
  width: auto !important;
  margin-top: -1px;
  max-height: 250px;
  overflow-x: hidden;
  overflow-y: auto;
  .ming.Item {
    min-height: 36px !important;
    height: auto !important;
  }
  .Item-content {
    overflow: inherit !important;
    word-break: break-all !important;
    white-space: inherit !important;
    line-height: 20px !important;
    min-height: 36px;
    padding-top: var(--space-2) !important;
    padding-bottom: var(--space-2) !important;
    white-space: break-spaces !important;
  }
`;

interface ConfirmProps {
  title?: import('react').ReactNode;
  description?: import('react').ReactNode;
  okText?: string | undefined;
  cancelText?: string | undefined;
  enableRemark?: boolean | string | undefined;
  remarkName?: string | undefined;
  remarkHint?: string | undefined;
  remarkRequired?: boolean | string | undefined;
  verifyPwd?: boolean | undefined;
  remarkoptions?: string | undefined;
  remarktype?: string | undefined;
  projectId?: string | undefined;
  onOk(value: { remark: string }): void;
  onClose(): void;
}

type RemarkTemplate = { value: string; selected?: boolean };

export default function CustomButtonConfirm(props: ConfirmProps) {
  const {
    title,
    description,
    okText,
    cancelText,
    enableRemark,
    remarkName,
    remarkHint,
    remarkRequired,
    verifyPwd,
    onOk,
    onClose,
    remarkoptions,
    remarktype,
    projectId,
  } = props;

  const getInit = () => {
    let remark = '';
    let list = ((_.get(safeParse(remarkoptions), 'template') || []) as RemarkTemplate[]).filter(item => item.selected);

    if (list.length) {
      remark = list[0]!.value;
    }

    return remark;
  };

  const [{ needPassWord, checkIsPending, remark, showTemplateList, removeNoneVerification, verifyInfo }, setState] =
    useSetState({
      verifyInfo: {} as VerifyInfo,
      needPassWord: false,
      checkIsPending: false,
      remark: getInit(),
      showTemplateList: false,
      removeNoneVerification: false,
    });
  const remarkRef = useRef<any>(undefined);
  useEffect(() => {
    if (verifyPwd) {
      setState({ checkIsPending: true });
      verifyPassword({
        projectId,
        checkNeedAuth: true,
        success: () => setState({ checkIsPending: false }),
        fail: result =>
          setState({ checkIsPending: false, needPassWord: true, removeNoneVerification: result === 'showPassword' }),
      });
    }
    if (_.get(remarkRef, 'current.textarea') && !remarkoptions) {
      _.get(remarkRef, 'current.textarea').focus();
    }
  }, []);
  /**
   * 意见只能选择模板
   */
  const renderSelectTemplate = () => {
    const options = ((_.get(safeParse(remarkoptions), 'template') || []) as RemarkTemplate[]).map(item => {
      return {
        value: item.value,
        label: item.value,
      };
    });
    const param: { placeholder: string | undefined; defaultValue?: string } = {
      placeholder: remarkHint,
    };

    if (remark) {
      param.defaultValue = remark;
    }

    return (
      <SelectBox
        showSearch={{ filterOption: (input: string, option: { label: string }) => option.label.toLowerCase().includes(input.toLowerCase()) }}
        allowClear
        suffixIcon={<Icon icon="arrow-down-border Font14" />}
        notFoundContent={<span className="textTertiary">{_l('无匹配结果')}</span>}
        classNames={{ popup: { root: 'templateListSelect' } }}
        getPopupContainer={(triggerNode: HTMLElement) => triggerNode.parentElement}
        onChange={(value: string) => setState({ remark: value })}
        onClear={() => setState({ remark: '' })}
        options={options}
        {...param}
      />
    );
  };

  /**
   * 渲染审批意见列表
   */
  const renderTemplateList = () => {
    let list = ((_.get(safeParse(remarkoptions), 'template') || []) as RemarkTemplate[]).filter(item => item.value.indexOf(remark) > -1);

    if (!showTemplateList || !list.length) {
      return null;
    }

    return (
      <MenuBox
        onClickAwayExceptions={['.customButtonConfirmDialog .Textarea']}
        onClickAway={() => setState({ showTemplateList: false })}
      >
        {list.map((item, index: number) => (
          <MenuItem key={index} onClick={() => setState({ remark: item.value, showTemplateList: false })}>
            {item.value}
          </MenuItem>
        ))}
      </MenuBox>
    );
  };

  return (
    <Dialog
      visible
      // 二次确认需盖过分组动作子菜单（Trigger zIndex=1001）：autoZIndex 取页面最后一个弹层 zIndex+100，自动置顶
      autoZIndex
      className="customButtonConfirm customButtonConfirmDialog"
      title={<b>{title}</b>}
      okText={okText}
      cancelText={cancelText}
      okDisabled={checkIsPending}
      onOk={() => {
        if (enableRemark && remarkRequired && !(remark || '').trim()) {
          alert(_l('%0不能为空', remarkName), 3);
          return;
        }

        if (verifyPwd && needPassWord) {
          const error = getVerifyValueError(verifyInfo);
          if (error) {
            alert(error, 3);
            return;
          }

          verifyPassword({
            projectId,
            ...verifyInfo,
            showVerifyType: true,
            closeImageValidation: true,
            success: () => {
              onOk({ remark });
              onClose();
            },
          });
        } else {
          onOk({ remark });
          onClose();
        }
      }}
      onCancel={onClose}
    >
      {description && (
        <div className="Font14 textSecondary mBottom10" style={{ marginTop: -10 }}>
          {description}
        </div>
      )}
      {verifyPwd && needPassWord && (
        <VerifyPasswordInput
          isRequired={true}
          showVerifyType={true}
          allowNoVerify={!removeNoneVerification}
          onChange={verifyInfo => setState({ verifyInfo })}
        />
      )}
      {enableRemark && (
        <Fragment>
          <SectionName className={cx({ required: remarkRequired })}>{remarkName || _l('备注')}</SectionName>
          <div className="Relative">
            {remarktype === '1' && !!safeParse(remarkoptions).template ? (
              renderSelectTemplate()
            ) : (
              <RemarkTextArea
                ref={remarkRef}
                minHeight={0}
                style={{ paddingTop: 9, paddingBottom: 9 }}
                maxHeight={240}
                value={remark}
                onChange={(remark: string) => setState({ remark })}
                onFocus={() => setState({ showTemplateList: true })}
                onBlue={() => setState({ showTemplateList: false })}
                placeholder={remarkHint}
              />
            )}
            {remarktype !== '1' && renderTemplateList()}
          </div>
        </Fragment>
      )}
    </Dialog>
  );
}
