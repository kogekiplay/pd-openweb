import { useEffect, useState } from 'react';
import { Input } from 'antd';
import { Popup } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Button, Icon, Textarea, VerifyPasswordInput } from 'ming-ui';
import functionWrap from 'ming-ui/components/FunctionWrap';
import verifyPassword, { type VerifyInfo } from 'src/components/verifyPassword';
import { getVerifyValueError } from 'src/utils/domain/security/verification';

const ConfirmDialogWrap = styled(Popup)`
  .adm-popup-body {
    padding: 10px max(var(--space-5), env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px))
      max(var(--space-5), env(safe-area-inset-left, 0px));
    box-sizing: border-box;
  }
  .remarkButton {
    box-sizing: border-box;
    border-radius: var(--radius-sm);
    padding: var(--space-2);
    font-size: var(--font-md);
    width: 100%;
    border: 1px solid var(--color-border-secondary);
    min-height: 38px;
    max-height: 10000px;
  }
  .ming.Textarea {
    padding: var(--space-2);
    border: 1px solid var(--color-border-secondary);
    min-height: 39px !important;
  }
  .ming.Textarea:hover:not(:disabled),
  .ming.Textarea:focus,
  .ant-input-affix-wrapper:focus,
  .ant-input-affix-wrapper-focused,
  .ant-input-affix-wrapper:not(.ant-input-affix-wrapper-disabled):hover {
    border: 1px solid var(--color-primary);
    box-shadow: none !important;
  }
  .ant-input-password-icon,
  .ant-input-password-icon:hover {
    color: var(--color-text-tertiary) !important;
  }
  .ming.Textarea::placeholder {
    color: var(--color-text-disabled);
  }
  .actionsWrap {
    margin-bottom: 10px;
    .ming.Button {
      height: 36px;
      flex: 1;
      border-radius: var(--radius-pill);
    }
    .ming.Button--link {
      border: 1px solid var(--color-border-primary);
    }
    .ming.Button--primary {
      background-color: var(--color-primary-solid);
      border-color: var(--color-primary-solid);
      color: var(--color-on-primary);
    }
    .ming.Button--primary:hover {
      background-color: var(--color-primary-solid);
      border-color: var(--color-primary-solid);
      color: var(--color-on-primary);
    }
  }
`;
const SectionName = styled.div`
  font-size: var(--font-sm);
  color: var(--color-text-title);
  font-weight: 500;
  margin: 0px 0 10px;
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
  .userMode {
    position: absolute;
    right: 0;
    top: 0;
    font-weight: 400;
    color: var(--color-primary-text);
  }
`;

const RemarkModeModal = styled(Popup)`
  .adm-popup-body {
    padding: calc(10px + env(safe-area-inset-top, 0px)) max(10px, env(safe-area-inset-right, 0px))
      calc(10px + env(safe-area-inset-bottom, 0px)) max(10px, env(safe-area-inset-left, 0px));
    box-sizing: border-box;
  }
  .searchWrap {
    background-color: var(--color-background-primary);
    border-radius: var(--radius-sm);
    padding: 0 10px;
    height: 36px;
    border-radius: var(--radius-pill);
    background-color: var(--color-background-secondary);
    input {
      height: 100%;
      background-color: var(--color-background-secondary);
      border: none;
      &:hover {
        border: none;
      }
    }
    .ant-input:focus,
    .ant-input-focused {
      border: none;
      box-shadow: unset !important;
    }
  }
  .modeItem {
    border-bottom: 1px solid var(--color-border-secondary);
    padding: var(--space-4) var(--space-2) var(--space-4) 0;
    margin-left: 6px;
    text-align: left;
  }
  .ming.Button {
    width: 100%;
    height: 36px;
    border-radius: var(--radius-pill);
  }
  .ming.Button--link {
    border: 1px solid var(--color-border-primary);
  }
  .ming.Button--primary {
    background-color: var(--color-primary-solid);
    border-color: var(--color-primary-solid);
    color: var(--color-on-primary);
  }
  .ming.Button--primary:hover {
    background-color: var(--color-primary-solid);
    border-color: var(--color-primary-solid);
    color: var(--color-on-primary);
  }
`;

function RemarkMode(props: { remarkoptions?: string; setRemarkValue?: (value: string) => void; setIsInput?: (value: boolean) => void; [prop: string]: any }) {
  const { isFreeInput, remarkoptions, onClose, visible, setRemarkValue = () => {}, setIsInput = () => {} } = props;
  const list: { value: string }[] = _.get(safeParse(remarkoptions), 'template') || [];
  const [listData, setListData] = useState(list);

  return (
    <RemarkModeModal className="mobileModal full" onClose={onClose} visible={visible}>
      <div className="h100 flexColumn">
        <div className="searchWrap flexRow valignWrapper">
          <Icon icon="h5_search" className="textTertiary Font17" />
          <Input
            className="search"
            placeholder={_l('搜索')}
            onChange={e => {
              const temp = list.filter(it => _.includes(it.value, e.target.value));
              setListData(temp);
            }}
          />
        </div>
        {!isFreeInput && (
          <span
            className="Font13 colorPrimary modeItem"
            onClick={() => {
              setRemarkValue('');
              onClose();
            }}
          >
            {_l('清除选择')}
          </span>
        )}
        <div className="flex">
          {listData.map((item, index: number) => (
            <div
              key={index}
              className="modeItem textPrimary"
              onClick={() => {
                setRemarkValue(item.value);
                isFreeInput && setIsInput(true);
                onClose();
              }}
            >
              {item.value}
            </div>
          ))}
        </div>
        {isFreeInput && (
          <Button
            onClick={() => {
              setIsInput(true);
              onClose();
            }}
            type="primary"
            className="w100"
          >
            {_l('自由输入')}
          </Button>
        )}
        {!isFreeInput && (
          <Button onClick={onClose} type="link" className="w100">
            {_l('取消')}
          </Button>
        )}
      </div>
    </RemarkModeModal>
  );
}

const getInitRemark = (remarkoptions?: string) => {
  const list = _.get(safeParse(remarkoptions), 'template') || [];
  return _.get(_.filter(list, item => item.selected)[0], 'value');
};

function DoubleConfirm(props: Record<string, any>) {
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
    enableConfirm,
    remarktype,
    remarkoptions,
    onOk,
    onClose,
    className,
    visible,
    projectId,
  } = props;

  const [remarkValue, setRemarkValue] = useState(getInitRemark(remarkoptions) || '');
  const [verifyInfo, setVerifyInfo] = useState<VerifyInfo>({});
  const [isInput, setIsInput] = useState(false);
  const [remarkModeVisible, setRemarkModeVisible] = useState(false);
  const [showModeText, setShowModeText] = useState(false);
  const [needPassWord, setNeedPassWord] = useState(false);
  const [checkIsPending, setCheckIsPending] = useState(false);
  const [removeNoneVerification, setRemoveNoneVerification] = useState(false);
  const template = _.get(safeParse(remarkoptions), 'template') || [];

  useEffect(() => {
    if (!verifyPwd) return;
    setCheckIsPending(true);
    verifyPassword({
      projectId,
      checkNeedAuth: true,
      success: () => {
        setCheckIsPending(false);
      },
      fail: result => {
        setCheckIsPending(false);
        setNeedPassWord(true);
        setRemoveNoneVerification(result === 'showPassword');
      },
    });
  }, []);
  const isFreeInput = remarktype !== '1';

  return (
    <ConfirmDialogWrap className={cx('mobileModal topRadius', className)} onClose={onClose} visible={visible}>
      <div
        className={cx('textPrimary Font17 mBottom12 bold', { mBottom24: !description && !enableRemark && !verifyPwd })}
      >
        {enableConfirm ? title : _l('安全验证')}
      </div>
      {description && (
        <div className="textTertiary Font14 mBottom12" style={{ marginTop: -10 }}>
          {description}
        </div>
      )}
      {verifyPwd && needPassWord && (
        <VerifyPasswordInput
          className="mBottom25"
          showSubTitle={false}
          autoFocus={false}
          isRequired={true}
          showVerifyType={true}
          allowNoVerify={!removeNoneVerification}
          onChange={setVerifyInfo}
        />
      )}
      {enableRemark && (
        <div className="remarkWrap">
          <SectionName className={cx({ required: remarkRequired })}>
            {remarkName || _l('备注')}
            {isFreeInput && showModeText && !_.isEmpty(template) && (
              <div className="userMode" onClick={() => setRemarkModeVisible(true)}>
                {_l('使用模板')}
              </div>
            )}
          </SectionName>
          {isInput || !remarkoptions || (isFreeInput && _.isEmpty(template)) ? (
            <Textarea
              placeholder={remarkHint || ''}
              className="mBottom24 textPrimary"
              onChange={val => setRemarkValue(val)}
              value={remarkValue}
            />
          ) : (
            <div className="remarkButton mBottom24 flexRow" onClick={() => setRemarkModeVisible(true)}>
              <div className={cx('flex ellipsis', { textDisabled: !remarkValue, textPrimary: remarkValue })}>
                {remarkValue ? remarkValue : remarkHint}
              </div>
              {(!isFreeInput || (isFreeInput && !remarkValue)) && <Icon icon="arrow-right-border" className="mTop3" />}
            </div>
          )}
        </div>
      )}

      <div className="actionsWrap flexRow">
        <Button type="link" onClick={onClose} className="textSecondary Font14 mRight10">
          {cancelText || _l('取消')}
        </Button>
        <Button
          type="primary"
          disabled={checkIsPending}
          onClick={() => {
            if (enableRemark && remarkRequired && !remarkValue.trim()) {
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
                  onOk(enableRemark ? { remark: remarkValue } : {});
                  onClose();
                },
              });
            } else {
              onOk(enableRemark ? { remark: remarkValue } : {});
              onClose();
            }
          }}
          className="Font14"
        >
          {okText || _l('确认')}
        </Button>
      </div>
      {remarkModeVisible && (
        <RemarkMode
          visible={remarkModeVisible}
          onClose={() => setRemarkModeVisible(false)}
          remarkoptions={remarkoptions}
          setRemarkValue={(val: string) => {
            setRemarkValue(val);
            setShowModeText(true);
          }}
          setIsInput={(val: boolean) => {
            setIsInput(val);
            setShowModeText(true);
          }}
          isFreeInput={isFreeInput}
        />
      )}
    </ConfirmDialogWrap>
  );
}

export const doubleConfirmFunc = (props: Parameters<typeof DoubleConfirm>[0]) => functionWrap(DoubleConfirm, props);
