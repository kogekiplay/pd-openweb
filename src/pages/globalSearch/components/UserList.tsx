import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Avatar, Icon, UserHead } from 'ming-ui';
import * as actions from 'src/pages/chat/redux/actions';
import { parseDefaultGroupAvatarTone } from 'src/pages/chat/utils/group';
import store from 'src/redux/configureStore';
import { pathCompletion } from 'src/utils/common';
import { USER_LIST_NAME } from '../enum';
import { buildGlobalSearchUrl, getImgUrl } from '../utils';
import TextHeightLine from './TextHeightLine';

const Box = styled.div`
  .userListItem {
    height: 44px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    padding-left: 14px;
  }
  .userListItem:hover {
    background: var(--color-background-hover);
  }
  .userListItem:last-child {
    margin-bottom: 13px;
  }
  .userListShowMore {
    height: 37px;
    line-height: 37px;
    padding-left: 23px;
  }
  .userListShowMore .text {
    cursor: pointer;
  }
  .userListHr {
    border-bottom: 1px solid var(--color-border-secondary);
  }
  .mLeft18 {
    margin-left: 18px;
  }
  .title {
    margin-left: 14px;
  }
  .mLeft14 {
    margin-left: 14px !important;
  }
  .userListShowMore:hover {
    background: var(--color-background-secondary);
  }
`;

type UserOrGroup = Record<string, string | undefined> & {
  accountId?: string;
  avatarMiddle?: string;
  userHead?: string;
  groupAvatar?: string;
  avatar?: string;
  groupID?: string;
  groupId?: string;
  userName?: string;
  groupName?: string;
  userJob?: string;
};
type Props = {
  data?: { allCount: number; list: (UserOrGroup | null | undefined)[] } | undefined;
  type?: number | undefined;
  needTitle?: boolean | undefined;
  maxCount?: number | undefined;
  needShowMore?: boolean | undefined;
  needShowAll?: boolean | undefined;
  showHr?: boolean | undefined;
  searchKeyword?: string | undefined;
  closeDialog?: (() => void) | undefined;
  needDesc?: boolean | undefined;
  style?: CSSProperties | undefined;
  className?: string | undefined;
};

export default function UserList(props: Props) {
  const {
    data = { allCount: 0, list: [] },
    type = 0,
    needTitle = false,
    maxCount = undefined,
    needShowMore = true,
    needShowAll = true,
    showHr = false,
    searchKeyword = '',
    closeDialog = undefined,
    needDesc = false,
    style = {},
    className = '',
  } = props;

  const [list, setList] = useState(maxCount ? _.slice(data.list, 0, maxCount) : data.list);
  const [showMore, setShowMore] = useState(maxCount ? data.list.length > maxCount : false);
  const [showAll, setShowAll] = useState(needShowAll);
  const [count, setCount] = useState(data.allCount || 0);

  useEffect(() => {
    setList(maxCount ? _.slice(data.list, 0, maxCount) : data.list);
    setCount(data.allCount || 0);
  }, [data]);

  const clickShowHandle = () => {
    if (showMore) {
      setList(data.list);
      setShowMore(false);
      if (data.allCount > data.list.length) {
        setShowAll(true);
      }

      return;
    }

    if (showAll) {
      closeDialog && closeDialog();
      return;
    }
  };

  const openChat = (item: UserOrGroup) => {
    // 用户
    if (type === 0) {
      item.accountId !== md.global.Account.accountId && store.dispatch(actions.addUserSession(item.accountId!));
    } else {
      store.dispatch(actions.addGroupSession((item.groupID || item.groupId)!));
    }
  };

  return (
    <Box style={style} className={className}>
      {needTitle && (
        <div className="title Font14 Bold mBottom10 mTop20">
          {USER_LIST_NAME[type]!.label} <span className="textSecondary Normal mLeft8">{data.allCount}</span>
        </div>
      )}
      <ul className="userlist">
        {list &&
          list.map(item => {
            if (item === null || item === undefined) return null;
            return (
              <li
                className="userListItem valignWrapper"
                data-palette-result-item="true"
                key={`userListItem-${type}-${item[USER_LIST_NAME[type]!.idKey] || item.groupID}`}
                onClick={() => openChat(item)}
              >
                {type === 0 ? (
                  <UserHead
                    size={32}
                    user={{ userHead: item.avatarMiddle || item.userHead, accountId: item.accountId }}
                  />
                ) : (
                  (() => {
                    const groupAvatarUrl = item.avatarMiddle || item.userHead || item.groupAvatar || item.avatar;
                    const idKey = USER_LIST_NAME[type]?.idKey;
                    const groupTone = parseDefaultGroupAvatarTone(
                      groupAvatarUrl,
                      item.groupID || item.groupId || (idKey ? item[idKey] : undefined),
                    );
                    if (groupTone !== null) {
                      return (
                        <div
                          className="ChatGroupDefaultAvatar"
                          data-group-tone={groupTone}
                          style={{ width: 32, height: 32 }}
                        />
                      );
                    }
                    return <Avatar src={getImgUrl(groupAvatarUrl)} size={32} />;
                  })()
                )}
                <div className="flex ellipsis">
                  <TextHeightLine
                    className="Font14 mLeft14 flex"
                    heightLineText={searchKeyword}
                    text={item[USER_LIST_NAME[type]!.key] || item.userName || item.groupName}
                  />
                  {needDesc && <p className="ellipsis mLeft14 mBottom0 textSecondary Font12 mTop5">{item.userJob}</p>}
                </div>
              </li>
            );
          })}
      </ul>
      {count > 20 && (needShowMore || needShowAll) && (showMore || showAll) && (
        <div className={cx('userListShowMore valignWrapper', { userListHr: showHr })} data-palette-result-item="true">
          <Icon icon="more_horiz" className="textTertiary Font18" />
          <a
            href={
              showMore
                ? ''
                : pathCompletion(
                    buildGlobalSearchUrl({ searchKey: searchKeyword, searchType: USER_LIST_NAME[type]!.searchType }),
                  )
            }
            className="text mLeft18 textTertiary"
            onClick={clickShowHandle}
          >
            {showMore ? _l('显示更多') : _l('查看全部')}
          </a>
        </div>
      )}
    </Box>
  );
}
