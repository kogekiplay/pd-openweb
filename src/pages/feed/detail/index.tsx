import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import qs from 'query-string';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import type { RootState } from 'src/redux/types';
import { navigateTo } from 'src/router/navigateTo';
import PostDetails from '../components/post/postDetails/postDetails';
import { changePostDetailId, clearPostDetail } from './redux/postDetailActions';
import './feeddetail.css';

let FeedDetailEntrypoint = class FeedDetailEntrypoint extends Component<any, any> {
  declare props: { location: { search: string }; dispatch: (...args: any[]) => void; postItem?: any; error?: any; [key: string]: any };

  override componentDidMount() {
    $('html').addClass('AppFeed AppFeedDetail');
    this.handleQueryChange(this.props);
  }

  override componentDidUpdate(prevProps: any) {
    if (!shallowEqual(prevProps, this.props)) {
      if (prevProps.location.search !== this.props.location.search) {
        this.handleQueryChange(this.props);
      }
    }
  }

  override componentWillUnmount() {
    $('html').removeClass('AppFeed AppFeedDetail');
    this.props.dispatch(clearPostDetail());
  }

  handleQueryChange(props: any) {
    const data = qs.parse(props.location.search.slice(1));
    // projectId 单独断言成 string：parse 的返回类型是 string | string[] | null，
    // 数组只在同名参数重复出现时才可能，动态详情页的链接不会那样拼。
    const { itemID, knowledgeId, knowledgeID } = data;
    const projectId = (data as { projectId?: string }).projectId as string;

    if (!itemID) {
      navigateTo('/feed', true);
    }

    props.dispatch(changePostDetailId(itemID, knowledgeId || knowledgeID, projectId));
  }

  renderError() {
    return (
      <div className="TxtCenter mTop20 Feeddetail">
        <br />
        <br />
        <br />
        <br />
        <br />
        <br />
        <div>
          <Icon icon="error1" className="Font56 Feeddetail-errorIcon" />
        </div>
        <div className="Font18 mTop20 textPrimary">{this.props.error}</div>
        <br />
        <br />
        <br />
      </div>
    );
  }

  renderPostDetail() {
    return this.props.postItem ? (
      <PostDetails postItem={this.props.postItem} />
    ) : (
      <div className="TxtCenter TxtMiddle mTop10 mBottom10 w100">
        <LoadDiv />
      </div>
    );
  }

  override render() {
    return (
      <ScrollView className="relative">
        <div id="postDetail" className={this.props.error ? 'card' : ''}>
          {this.props.error ? this.renderError() : this.renderPostDetail()}
        </div>
      </ScrollView>
    );
  }
};
FeedDetailEntrypoint = connect((state: RootState) => ({
  postItem: state.post.postsById[state.postDetail.postId],
  error: state.postDetail.errors[state.postDetail.postId],
}))(FeedDetailEntrypoint) as unknown as typeof FeedDetailEntrypoint;
export default FeedDetailEntrypoint;
