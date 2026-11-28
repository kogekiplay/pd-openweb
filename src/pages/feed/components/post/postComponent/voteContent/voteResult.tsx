import React from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import previewAttachments, { transformQiniuUrl } from 'src/components/previewAttachments/previewAttachments';
import { getVotePreviewArgs } from './utils';
import VoteOptionMemberList from './voteOptionMemberList';

/**
 * 投票结果
 */
class VoteResult extends React.Component<any, any> {
  static override propTypes = {
    voteItem: PropTypes.object.isRequired,
  };

  override state = {
    memberElements: {},
  };

  handleToggleVoteMembers = optionIndex => {
    const memberElements = this.state.memberElements;

    if (!memberElements[optionIndex]) {
      const option = _.find(this.props.voteItem.Options, o => o.optionIndex === optionIndex);
      memberElements[optionIndex] = React.createElement(VoteOptionMemberList, { members: option.member });
    } else {
      delete memberElements[optionIndex];
    }

    this.setState({ memberElements });
  };

  override render() {
    const voteItem = this.props.voteItem;
    return (
      <ul className="voteResult">
        {_.map(_.orderBy(voteItem.Options, ['count', 'optionIndex'], [false, true]), o => (
          <li key={o.optionIndex}>
            <div>{o.name}</div>
            {o.file && o.file !== 'undefined' ? (
              <div
                onClick={() => {
                  const { file, ext } = getVotePreviewArgs(o.file);
                  previewAttachments(transformQiniuUrl(file, ext ? { ext } : {}));
                }}
              >
                <img width={130} height={90} src={o.thumbnailFile} />
              </div>
            ) : undefined}
            <div className="clearfix">
              <div className="left outBar bgColorPrimaryTransparent">
                <div className="inBar bgColorPrimary" style={{ width: o.percentage + '%' }} />
              </div>
              <div className="left">
                {o.count && !voteItem.Anonymous ? (
                  <a onClick={() => this.handleToggleVoteMembers(o.optionIndex)}>{o.count}</a>
                ) : (
                  <span>{o.count}</span>
                )}
                <span>{_l('票')}</span>
                {o.count ? <span>{'(' + o.percentage + '%)'}</span> : undefined}
              </div>
              {o.count && !voteItem.Anonymous ? (
                <div className="right mRight30">
                  <a onClick={() => this.handleToggleVoteMembers(o.optionIndex)}>{_l('详细结果')}</a>
                </div>
              ) : undefined}
            </div>
            {this.state.memberElements[o.optionIndex]}
          </li>
        ))}
      </ul>
    );
  }
}

export default VoteResult;
