import React from 'react';
import { findIndex, isEmpty } from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, WaterMark } from 'ming-ui';
import preall from 'src/common/preall';
import { NODE_TYPE } from '../../constant/enum';
import AttachmentsPreview from '../AttachmentsPreview';
import { getAttachment } from './controller';

type SharedNode = { projectId?: string; isKc?: boolean; [field: string]: any };
type NodeShareState = { node: SharedNode | null; currentAccountId: string | null; loading: boolean; allowDownload?: boolean; attachments?: SharedNode[]; fileId?: string };

const Abnormal = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100dvh;
  color: var(--color-text-title);
  font-size: 17px;
  > .Icon {
    font-size: 66px;
    color: var(--color-warning);
  }
`;

class NodeShare extends React.Component<{ projectId?: string }, NodeShareState> {
  override state: NodeShareState = {
    node: null,
    currentAccountId: null,
    loading: true,
  };

  _isMounted = false;

  override componentDidMount() {
    this._isMounted = true;
    getAttachment()!
      .then(({ node, attachments, fileId, allowDownload = true } = {}) => {
        if (attachments) {
          this.setState({ attachments, fileId, loading: false, allowDownload });
          return;
        }

        if (!node) {
          this.setState({ loading: false });
          return;
        }

        if (node.type === NODE_TYPE.FOLDER) {
          node = null;
        }

        if (this._isMounted) {
          this.setState({ node, allowDownload, loading: false });
        }
      })
      .catch(() => {
        this.setState({ loading: false });
      });
  }

  override componentWillUnmount() {
    this._isMounted = false;
  }

  override render() {
    const { loading, allowDownload, attachments, fileId } = this.state;
    const projectId = this.state.node?.projectId || this.props.projectId;

    if (!AttachmentsPreview || loading) {
      return <LoadDiv size="big" />;
    } else if (!this.state.node && isEmpty(attachments)) {
      return (
        <Abnormal>
          <Icon icon="error1" />
          <div className="mTop20">{_l('当前文件不存在或您没有权限查看此文件')}</div>
        </Abnormal>
      );
    } else {
      return (
        <WaterMark projectId={projectId}>
          <AttachmentsPreview
            isShare
            options={{
              attachments: attachments || [this.state.node],
              callFrom: this.state.node?.isKc ? 'kc' : 'player',
              fromType: 6,
              index: attachments && fileId ? findIndex(attachments, { fileID: fileId }) : 0,
              hideFunctions: allowDownload ? ['saveToKnowlege'] : ['download', 'share', 'saveToKnowlege'],
            }}
          />
        </WaterMark>
      );
    }
  }
}

export default preall(NodeShare, { allowNotLogin: true });
