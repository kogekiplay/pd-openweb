import React from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import Button from 'ming-ui/components/Button';
import LoadDiv from 'ming-ui/components/LoadDiv';
import { pathCompletion } from 'src/utils/common';
import API, { editAgreeFriend, editRefuseFriend } from '../api';

import type { AddressBookFriendApplication } from 'src/api/addressBookTypes';

interface NewFriendItem extends AddressBookFriendApplication {
  added?: boolean | undefined;
}

interface NewFriendsListProps {
  /** 父级是否已完成首屏加载（false → 重置并重新拉取） */
  isLoaded: boolean;
  /** 最后通知父级是否还有待验证申请（避免提前触发 render） */
  update: (hasApplies: boolean) => void;
}

interface NewFriendsListState {
  isLoading: boolean;
  pageIndex: number;
  hasMore: boolean | null | undefined;
  listData: (NewFriendItem | null | undefined)[] | null;
}

export default class NewFriendsList extends React.Component<NewFriendsListProps, NewFriendsListState> {
  private friendRequest?: symbol | undefined;

  constructor(props: NewFriendsListProps) {
    // 原实现 `super()` 未传 props；React 之后仍会写 this.props，运行等价（Babel 1 行差异）。
    super(props);
    this.state = {
      isLoading: false,
      pageIndex: 1,
      hasMore: true,
      listData: null,
    };

    this.fetch = this.fetch.bind(this);
  }

  override componentDidUpdate(prevProps: NewFriendsListProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.isLoaded !== prevProps.isLoaded && this.props.isLoaded === false) {
        this.friendRequest = undefined;
        this.setState(
          {
            isLoading: false,
            pageIndex: 1,
            hasMore: true,
            listData: null,
          },
          this.fetch,
        );
      }
    }
  }

  override componentDidMount() {
    this.fetch();
  }

  override componentWillUnmount() {
    this.friendRequest = undefined;
  }

  fetch() {
    const { isLoading, hasMore } = this.state;
    if (isLoading || !hasMore) return;
    const request = Symbol();
    this.friendRequest = request;
    this.setState({
      isLoading: true,
    });
    API.fetchNewFriends({
      pageIndex: this.state.pageIndex,
      pageSize: 10,
    }).then(
      ({ allCount, list }) => {
        if (this.friendRequest !== request) return;
        const { listData, pageIndex } = this.state;

        if (allCount !== 0) {
          this.setState({
            hasMore: list && list.length >= 10,
            pageIndex: pageIndex + 1,
            listData: (listData || []).concat(list),
          });
        }

        this.setState({
          isLoading: false,
        });
        // 最后去update父组件状态，不然会直接触发render
        this.props.update(allCount !== 0);
      },
      () => {
        if (this.friendRequest === request) this.setState({ isLoading: false });
      },
    );
  }

  updateListData(accountId: string | undefined, isAdd: boolean) {
    const { listData } = this.state;
    this.setState({
      // 擦除标记：分页拉取前 listData 可能为 null（原 any 直接 map；lodash 对 null 返回 []）。
      listData: _.map(listData, (item: NewFriendItem | null | undefined) => {
        if (item === null || item === undefined) return item;
        const author = item.createAccount;
        if (author === null || author === undefined) return item;
        if (author.accountId === accountId) {
          return {
            ...item,
            added: isAdd,
          };
        } else {
          return item;
        }
      }),
    });
  }

  add(accountId: string | undefined) {
    return editAgreeFriend(accountId).then(data => {
      if (data) {
        this.updateListData(accountId, true);
      } else {
        alert(_l('操作失败，请重新尝试'), 2);
      }
    });
  }

  refuse(accountId: string | undefined) {
    return editRefuseFriend(accountId).then(data => {
      if (data) {
        this.updateListData(accountId, false);
      } else {
        alert(_l('操作失败，请重新尝试'), 2);
      }
    });
  }

  override render() {
    const { listData, isLoading, pageIndex, hasMore } = this.state;
    if (!isLoading && (listData === null || !listData.length)) return null;
    if (isLoading && pageIndex === 1) return null;
    return (
      <React.Fragment>
        <div className="list-header mBottom10">{_l('待验证的好友申请')}</div>
        <table className="list-content Font12">
          <thead className="LineHeight30 textSecondary TxtLeft">
            <tr>
              <th>{_l('联系人')}</th>
              <th>{_l('备注')}</th>
              <th>{_l('组织')}</th>
              {/* 擦除标记：obsolete 的 `width` 属性已不在 React 19 类型里；spread 保留同一 DOM 属性值。 */}
              <th
                {...({ width: "30%" } satisfies React.ThHTMLAttributes<HTMLTableCellElement> & { width: string })}
                className="TxtCenter"
              >
                {_l('操作')}
              </th>
            </tr>
          </thead>
          <tbody className="textSecondary">
            {/* 擦除标记：非首屏分支下 listData 必已存在（原 any 直接取 length/map）。 */}
            {listData!.length &&
              listData!.map((item: NewFriendItem | null | undefined) => {
                if (item === null || item === undefined) return null;
                const author = item.createAccount;
                if (author === null || author === undefined) return null;
                return (
                  <tr key={item.createAccount?.accountId}>
                    <td className="pRight24 userItem">
                      <a
                        href={pathCompletion('/user_' + author.accountId)}
                        className="Hand NoUnderline TxtMiddle"
                        target="_blank"
                      >
                        <img className="circle avatar" src={item.createAccount?.avatar} />
                      </a>
                      <a
                        href={pathCompletion('/user_' + item.createAccount?.accountId)}
                        className="Bold Hand overflow_ellipsis textPrimary mLeft8"
                        title={item.createAccount?.fullname}
                      >
                        {item.createAccount?.fullname || ''}
                      </a>
                    </td>
                    <td className="pRight24">
                      <div className="overflow_ellipsis TxtMiddle">{item.message || _l('无备注信息')}</div>
                    </td>
                    <td>
                      <div className="overflow_ellipsis TxtMiddle wMax100">{item.createAccount?.companyName || ''}</div>
                    </td>
                    {item.added === undefined ? (
                      <td className="TxtCenter">
                        <Button type="primary" size="small" action={() => this.add(item.createAccount?.accountId)}>
                          {_l('同意')}
                        </Button>
                        <Button type="link" size="small" action={() => this.refuse(item.createAccount?.accountId)}>
                          {_l('拒绝')}
                        </Button>
                      </td>
                    ) : (
                      <td className="TxtCenter">
                        <span className="textSecondary">{item.added ? _l('已添加') : _l('已拒绝')}</span>
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
        {hasMore && (
          <a className="mTop10" href="javascript: void 0;" onClick={this.fetch}>
            {_l('查看更多')}
          </a>
        )}
        {isLoading ? <LoadDiv /> : null}
      </React.Fragment>
    );
  }
}
