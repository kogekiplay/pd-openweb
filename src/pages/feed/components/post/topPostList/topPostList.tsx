import React from 'react';
import { connect } from 'react-redux';
import _ from 'lodash';
import PropTypes from 'prop-types';
import shallowEqual from 'shallowequal';
import type { RootState } from 'src/redux/types';
import postEnum from '../../../constants/postEnum';
import { loadTop } from '../../../redux/postActions';
import PostBody from '../post/postBody';
import PostCard from '../post/postCard';
import TopPostPager from './topPostPager';

export interface TopPostListState {
  pageIndex: number;
  focus: boolean;
}

class TopPostList extends React.Component<Record<string, any> & { dispatch?: any; topPostIds?: any; options?: any; postsById?: any; fontSize?: any }, TopPostListState> {
  declare nextItem: _.DebouncedFunc<() => void> | undefined;
  declare _isMounted: boolean | undefined;
  declare root: HTMLDivElement | null | undefined;

  static override propTypes = {
    dispatch: PropTypes.func,
    fontSize: PropTypes.number,
    topPostIds: PropTypes.arrayOf(PropTypes.string),
    postsById: PropTypes.object,
    options: PropTypes.object,
  };
  override state = {
    pageIndex: 0,
    focus: false,
  };
  override componentDidMount() {
    this.props.dispatch(loadTop());
    const comp = this;
    comp._isMounted = true;
    comp.nextItem = _.debounce(() => {
      if (!comp._isMounted) return;
      const el = comp.root;

      if (!el || !comp.props.topPostIds) {
        return;
      }

      if (comp.state.focus || !this.isElementInViewport(el)) return;
      let nextIndex = comp.state.pageIndex + 1;
      nextIndex = nextIndex >= comp.props.topPostIds.length ? 0 : nextIndex;
      comp.handleChangeItem(nextIndex);
    }, 5000);
    comp.handleChangeItem(0);
  }
  override shouldComponentUpdate(nextProps: any, nextState: any) {
    if (!shallowEqual(nextProps, this.props)) return true;
    if (this.state.pageIndex !== nextState.pageIndex) return true;
    const { topPostIds, postsById } = this.props;
    const nextTopPostIds = nextProps.topPostIds;
    const nextPostsById = nextProps.postsById;
    if (topPostIds.length !== nextTopPostIds.length) return true;
    if (topPostIds.some((id: any, i: number) => id !== nextTopPostIds[i] || postsById[id] !== nextPostsById[nextTopPostIds[i]])) {
      return true;
    }

    return false;
  }
  override componentWillUnmount() {
    this._isMounted = false;
    if (this.nextItem && this.nextItem.cancel) this.nextItem.cancel();
  }
  isElementInViewport(el: HTMLDivElement) {
    if (typeof window.jQuery === 'function' && el instanceof window.jQuery) {
      el = (el as unknown as JQuery<HTMLDivElement>)[0]!;
    }

    var rect = el.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) /* or $(window).height() */ &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth) /* or $(window).width() */
    );
  }
  focus() {
    this.setState({ focus: true });
  }
  blur() {
    this.setState({ focus: false });
  }
  handleChangeItem(pageIndex: number) {
    this.setState({ pageIndex }, this.nextItem);
  }
  renderRoot = (props: any) => (
    <div
      {...props}
      ref={root => {
        this.root = root;
      }}
    />
  );
  override render() {
    const { groupId, projectId, listType } = this.props.options;
    if (!this.props.topPostIds.length || listType !== postEnum.LIST_TYPE.project || groupId || projectId === '')
      return false;
    const pageIndex =
      this.state.pageIndex >= this.props.topPostIds.length ? this.props.topPostIds.length - 1 : this.state.pageIndex;
    const postItem = this.props.postsById[this.props.topPostIds[pageIndex]];

    const header = (
      <TopPostPager
        pageIndex={pageIndex}
        pageCount={this.props.topPostIds.length > 20 ? 20 : this.props.topPostIds.length}
        handleChangeItem={(...args) => this.handleChangeItem(...args)}
      />
    );
    return (
      <PostCard
        component={this.renderRoot}
        className="topPostList ani300 zoomInUp"
        onMouseEnter={() => this.focus()}
        onMouseLeave={() => this.blur()}
        style={{ fontSize: this.props.fontSize }}
      >
        {header}
        <PostBody postItem={postItem} isSummary />
      </PostCard>
    );
  }
}

export default connect((state: RootState) => {
  const { fontSize, topPostIds, postsById, options } = state.post;
  return { fontSize, topPostIds, postsById, options };
})(TopPostList);
