import React from 'react';
import { shallowEqual } from 'react-redux';
import { Provider } from 'react-redux';
import PropTypes from 'prop-types';
import store from 'src/redux/configureStore';
import postEnum from '../../constants/postEnum';
import { changeListType, changeTitle } from '../../redux/postActions';
import { PostList } from '../post';
import './feed.css';
import './style.css';
import './userFeed.css';

interface UserFeedProps {
  accountId?: string | undefined;
  title: string;
}

class UserFeed extends React.Component<UserFeedProps, any> {
  static override propTypes = {
    accountId: PropTypes.string,
    title: PropTypes.string,
  };

  override componentDidMount() {
    store.dispatch(
      changeListType({
        listType: postEnum.LIST_TYPE.user,
        accountId: this.props.accountId,
      }),
    );
    store.dispatch(changeTitle(this.props.title));
  }

  override componentDidUpdate(prevProps: UserFeedProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (prevProps.accountId !== this.props.accountId || prevProps.title !== this.props.title) {
        store.dispatch(
          changeListType({
            listType: postEnum.LIST_TYPE.user,
            accountId: this.props.accountId,
          }),
        );
        store.dispatch(changeTitle(this.props.title));
      }
    }
  }

  override render() {
    return (
      <Provider store={store}>
        <div className="userFeed userFeedContainer">
          <PostList disableLoadNew />
        </div>
      </Provider>
    );
  }
}

export default UserFeed;
