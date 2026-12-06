import React from 'react';
import { connect } from 'react-redux';
import PropTypes from 'prop-types';
import { getPostDetail } from '../../../../redux/postActions';
import VoteAction from './voteAction';
import VoteList from './voteList';
import VoteResult from './voteResult';
import './voteContent.css';

type VoteContentProps = Record<string, any> & {
  voteItem: { postID: string; isPostVote?: boolean; isDeadline?: boolean };
  dispatch: import('redux').Dispatch;
};

export interface VoteContentState {
  isShowResult: boolean;
}

/**
 * 投票动态所带的投票内容
 */
class VoteContent extends React.Component<VoteContentProps, VoteContentState> {
  static override propTypes = {
    dispatch: PropTypes.func,
    voteItem: PropTypes.shape({
      VoteID: PropTypes.string.isRequired,
      postID: PropTypes.string.isRequired,
      isPostVote: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
      isDeadline: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
      Anonymous: PropTypes.string,
      AvailableNumber: PropTypes.number,
      Deadline: PropTypes.string,
      Options: PropTypes.arrayOf(
        PropTypes.shape({
          optionIndex: PropTypes.number,
          name: PropTypes.string, // vote message
        }),
      ),
    }),
  };

  constructor(props: VoteContentProps) {
    super(props);
    const isShowResult = !!(props.voteItem.isPostVote || props.voteItem.isDeadline);

    this.state = {
      isShowResult,
    };
  }

  handleReloadVote = () => {
    this.props.dispatch(getPostDetail(this.props.voteItem.postID) as unknown as import('redux').UnknownAction);
    this.handleShowResult();
  };

  handleShowList = () => {
    this.setState({ isShowResult: false });
  };

  handleShowResult = () => {
    this.setState({ isShowResult: true });
  };

  override render() {
    return (
      <div className="voteContent">
        {this.state.isShowResult ? (
          <VoteResult {...this.props} />
        ) : (
          <VoteList handleShowResult={this.handleShowResult} {...this.props} />
        )}
        <VoteAction
          isShowResult={this.state.isShowResult}
          handleShowList={this.handleShowList}
          handleReloadVote={this.handleReloadVote}
          {...this.props}
        />
      </div>
    );
  }
}

export default connect()(VoteContent);
