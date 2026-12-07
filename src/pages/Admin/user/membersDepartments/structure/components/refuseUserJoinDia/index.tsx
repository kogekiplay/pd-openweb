import React from 'react';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import FunctionWrap from 'ming-ui/components/FunctionWrap';
import userController from 'src/api/user';

const DialogWrap = styled(Dialog)`
  .test-textarea {
    padding: var(--space-2);
    color: var(--color-text-title);
    box-sizing: border-box;
    width: 100%;
    border-radius: var(--radius-sm);
    outline: none;
    border: 1px solid var(--color-border-secondary);
    line-height: 18px;
    height: auto;
    min-height: 90px;
    vertical-align: text-top;
    overflow-y: scroll;
    resize: none;
    &:focus-visible {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 2px var(--color-primary-focus-outer);
    }
  }
`;

export interface RefuseUserJoinDiaState {
  refuseMessage: string;
}

class RefuseUserJoinDia extends React.Component<any, RefuseUserJoinDiaState> {
  declare area: HTMLTextAreaElement | null | undefined;

  constructor(props: object) {
    super(props);
    this.state = {
      refuseMessage: '',
    };
  }

  override componentDidMount() {
    this.area && this.area.focus();
  }

  refuseUserJoin = () => {
    const { projectId, accountIds, callback = () => {}, onCancel = () => {} } = this.props;
    const { refuseMessage } = this.state;

    userController
      .refuseUsersJoin({
        projectId,
        accountIds,
        refuseMessage,
      })
      .then(res => {
        if (res.actionResult === 1) {
          callback();
          alert(_l('拒绝成功'));
        } else {
          alert(_l('拒绝失败'), 2);
        }

        onCancel();
      })
      .catch(() => {
        alert(_l('拒绝失败'), 2);
        callback();
      });
  };

  override render() {
    const { onCancel = () => {}, accountIds = [] } = this.props;
    const { refuseMessage } = this.state;

    return (
      <DialogWrap
        visible
        title={_l('拒绝用户加入')}
        okText={_l('确定')}
        cancelText={_l('取消')}
        className="dialogRefuse"
        onCancel={onCancel}
        onOk={this.refuseUserJoin}
      >
        <div className="mBottom20 textPrimary">
          {_l('您共勾选了')}
          <span className="colorPrimary"> {accountIds.length} </span>
          {_l('个用户')}
        </div>
        <div className="settingItemTitle">{_l('拒绝消息')}</div>
        <textarea
          name="refuseUserJoinDia"
          autoComplete="off"
          className="test-textarea mTop10"
          value={refuseMessage || ''}
          ref={area => {
            this.area = area;
          }}
          onChange={e => {
            this.setState({
              refuseMessage: e.target.value,
            });
          }}
        />
      </DialogWrap>
    );
  }
}

export const refuseUserJoinFunc = (props: Parameters<typeof FunctionWrap>[1]) => FunctionWrap(RefuseUserJoinDia, props);
