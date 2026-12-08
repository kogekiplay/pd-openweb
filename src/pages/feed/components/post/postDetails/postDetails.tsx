import React from 'react';
import { Provider } from 'react-redux';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import store from 'src/redux/configureStore';
import { emitter, pathCompletion } from 'src/utils/common';
import { addSuccess } from '../../../redux/postActions';
import PostBody from '../post/postBody';
import PostCard from '../post/postCard';
import '../../app/feed.css';
import '../../app/style.css';
import './detailStyle.css';

class PostDetails extends React.Component<any, any> {
  declare _mounted: boolean | undefined;
  private unsubscribeOnUpdate?: () => void;
  private onRemoveListener?: (action: { postId: string }) => void;
  private removalTimer: ReturnType<typeof setTimeout> | undefined;

  static override propTypes = {
    postItem: PropTypes.object,
    onRemove: PropTypes.func,
  };

  override state = { postItem: this.props['postItem'] };

  override componentDidMount() {
    this._mounted = true;
    if (this.props['postItem']) {
      store.dispatch(addSuccess(this.props['postItem'], false));
      this.listenToRemove(this.props['postItem'].postID);
    }

    this.unsubscribeOnUpdate = store.subscribe(() => {
      if (this._mounted && this.props['postItem']) {
        const { post } = store.getState();
        this.setState({ postItem: post.postsById[this.props['postItem'].postID] });
      }
    });
  }

  override componentDidUpdate(prevProps: Readonly<typeof this.props>) {
    if (
      prevProps['postItem']?.postID !== this.props['postItem']?.postID ||
      prevProps['onRemove'] !== this.props['onRemove']
    ) {
      this.stopListeningToRemove();
      if (this.props['postItem']) {
        this.listenToRemove(this.props['postItem'].postID);
      }
    }
  }

  override componentWillUnmount() {
    this._mounted = false;
    this.unsubscribeOnUpdate?.();
    this.stopListeningToRemove();
  }

  stopListeningToRemove = () => {
    clearTimeout(this.removalTimer);
    this.removalTimer = undefined;
    if (this.onRemoveListener) {
      emitter.removeListener('POST_REMOVE_SUCCESS', this.onRemoveListener);
      delete this.onRemoveListener;
    }
  };

  listenToRemove = (postId: string) => {
    const { onRemove } = this.props;

    this.onRemoveListener = action => {
      if (!this._mounted || action.postId !== postId) return;
      if (onRemove) {
        onRemove(postId);
      } else if (this.removalTimer === undefined) {
        this.removalTimer = setTimeout(() => {
          this.removalTimer = undefined;
          window.location.href = pathCompletion('/feed');
        }, 3000);
      }
    };

    emitter.addListener('POST_REMOVE_SUCCESS', this.onRemoveListener);
  };

  override render() {
    if (!this.state.postItem) {
      return (
        <div>
          <div className="TxtCenter mTop20 Feeddetail">
            <br />
            <div>
              <Icon icon="error1" className="Font56 postDetail-errorIcon" />
            </div>
            <div className="Font18 mTop20 textPrimary">{_l('您的权限不足或此动态已被删除，无法查看')}</div>
            <br />
            <br />
            <br />
          </div>
        </div>
      );
    }

    return (
      <Provider store={store}>
        <div>
          <PostCard>
            <PostBody postItem={this.state.postItem} isPostDetail />
          </PostCard>
        </div>
      </Provider>
    );
  }
}

export default PostDetails;
