import { type ComponentType, Fragment, useEffect, useState } from 'react';
import { connect } from 'react-redux';
import _ from 'lodash';
import styled from 'styled-components';
import { Dialog, Icon, LoadDiv } from 'ming-ui';
import StructureController from 'src/api/structure';
import type { RootState } from 'src/redux/types';
import { getCurrentProject } from 'src/utils/project';
import ConnectedNode from './node';
import SearchInput from './searchBox';
import '../style/otherDialog.less';

const NodeWrap = styled.div`
  .userItem {
    display: flex;
    flex-direction: row;
    padding: 10px 0;
    height: 60px;
    box-sizing: initial;
    .avatar {
      margin-left: 10px;
      flex: 0 0 48px;
      height: 48px;
      border-radius: 50%;
      align-self: center;
    }
    .info {
      flex: 1 0 0%;
      margin-left: var(--space-4);
      padding-right: 10px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      .name,
      .department,
      .job {
        flex: 1 0 0%;
        max-width: 155px;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        color: var(--color-text-tertiary);
        font-size: var(--font-xs);
      }
      .name {
        font-size: 15px;
        max-width: 135px;
        margin-bottom: var(--space-1);
        color: var(--color-text-title);
        height: 20px;
        flex: unset;
      }
    }
    .resignedTag {
      padding: 0px var(--space-2);
      height: 20px;
      line-height: 20px;
      border-radius: var(--radius-pill);
      color: var(--color-text-secondary);
      background-color: var(--color-background-tertiary);
      border: 1px solid var(--color-border-primary);
      font-size: var(--font-xs);
    }
    .subordinateCount {
      position: absolute;
      right: 50px;
      top: 10px;
    }
  }
`;

const EmptyWrap = styled.div`
  width: 100%;
  height: 100%;
  position: relative;
  .alignwrap {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
  }
  .iconWrap {
    width: fit-content;
    padding: 30px;
    border-radius: 50%;
    background: var(--color-background-secondary);
    margin: auto;
    .icon {
      color: var(--color-text-tertiary);
      font-size: 90px;
    }
  }
`;

interface DialogUserData {
  id: string;
  accountId: string;
  fullname?: string | undefined;
  collapsed?: boolean | undefined;
  moreLoading?: boolean | undefined;
  projectId?: string;
  subTotalCount?: number;
  subordinates?: string[] | undefined;
  disableMore?: boolean;
  dataFromProps?: boolean;
  auth?: boolean;
  firstLevelLoading?: boolean;
  sourceData?: unknown[];
  hasSub?: boolean;
}
type DialogUsers = Record<string, DialogUserData>;

const DialogHeaderWrap = styled.div`
  padding-right: var(--space-4);
`;

function NodeDialogWrap(props: {
  user: { accountId?: string; fullname?: string };
  handleClose: () => void;
  auth: boolean;
  selectSearchUser: (user: unknown) => void;
  id?: string | undefined;
  projectId: string;
}) {
  const { user, handleClose, auth, selectSearchUser, id, projectId } = props;

  const [data, setData] = useState<DialogUsers>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    id && getData();
  }, [id]);

  const getData = () => {
    setLoading(true);
    StructureController.getTreesByAccountId({
      projectId,
      accountId: user.accountId,
    }).then(res => {
      setLoading(false);
      if (res.length === 0) {
        setData({});
        return;
      }

      let projectInfo = getCurrentProject(projectId, true);
      let users: DialogUsers = {
        '': {
          id: '',
          accountId: '',
          collapsed: false,
          fullname: projectInfo.companyName,
          moreLoading: false,
          projectId,
          subTotalCount: 1,
          subordinates: [res[0].accountId],
          disableMore: true,
          dataFromProps: true,
        },
      };
      res.forEach((l: DialogUserData, index: number) => {
        users[l.accountId] = {
          ...l,
          id: l.accountId,
          accountId: l.accountId,
          collapsed: index + 1 === res.length ? true : false,
          fullname: l.fullname,
          moreLoading: false,
          subordinates: index + 1 === res.length ? undefined : [res[index + 1].accountId],
          dataFromProps: true,
          auth: index + 1 === res.length ? auth : false,
          disableMore: true,
        };
      });
      setData(users);
    });
  };

  const getSubordinates = ({ id, pageIndex }: { pageIndex?: number; [key: string]: any }) => {
    StructureController.pagedGetAccountList({
      projectId,
      pageIndex: pageIndex,
      pageSize: 20,
      parentId: id || '',
    }).then(({ pagedDatas }) => {
      let newUsers: DialogUsers = {};
      pagedDatas.forEach((l: DialogUserData) => {
        newUsers[l.accountId] = {
          ...l,
          id: l.accountId,
          collapsed: l.hasSub,
          subordinates: undefined,
          dataFromProps: true,
          firstLevelLoading: pageIndex === 1,
        };
      });
      const current = data[id];
      if (!current) return;
      current.subordinates =
        pageIndex === 1
          ? pagedDatas.map((l: DialogUserData) => l.accountId)
          : _.union(
              current.subordinates || [],
              pagedDatas.map((l: DialogUserData) => l.accountId),
            );
      current.moreLoading =
        current.subordinates &&
        current.subordinates.length !== 0 &&
        (current.subTotalCount || 0) > current.subordinates.length;
      current.sourceData = pagedDatas;

      setData({
        ...data,
        ...newUsers,
      });
    });
  };

  const onChangeData = (param: { type: string; value: boolean; id: string }) => {
    const { type, value, id } = param;

    switch (type) {
      case 'EXPEND':
        const item = data[id];
        if (!item) break;
        item.collapsed = value;
        if (item.hasSub && !value && (!item.subordinates || item.subordinates.length === 0)) {
          getSubordinates({ id: id, pageIndex: 1 });
        } else setData({ ...data });
        break;
      case 'REPLACE':
      case 'REMOVE':
      case 'ADD':
        getData();
        break;
    }
  };

  const renderEmpty = () => {
    return (
      <EmptyWrap>
        <div className="alignwrap">
          {loading ? (
            <LoadDiv />
          ) : (
            <Fragment>
              <div className="iconWrap">
                <Icon icon="manage" className="" />
              </div>
              <div className="pTop20 Font15 textTertiary">{_l('成员暂无汇报关系')}</div>
            </Fragment>
          )}
        </div>
      </EmptyWrap>
    );
  };

  return (
    <Dialog
      type="fixed"
      title={
        <DialogHeaderWrap>
          <span className="Font17 LineHeight32 Bold">{`“${user.fullname}” ${_l('的汇报关系')}`}</span>
          {auth && (
            <SearchInput
              projectId={projectId}
              onChange={value => {
                selectSearchUser(value);
              }}
            />
          )}
        </DialogHeaderWrap>
      }
      visible
      width={1000}
      footer={null}
      handleClose={handleClose}
    >
      {_.isEmpty(data) ? (
        renderEmpty()
      ) : (
        <NodeWrap className="rootBoardBox">
          {data[''] && (
            <ConnectedNode
              {...data['']}
              data={data}
              dataFromProps={true}
              pageIndex={1}
              level={0}
              key={'searchNode' + data[''].id}
              projectId={projectId}
              onChangeData={props => onChangeData(props as Parameters<typeof onChangeData>[0])}
            />
          )}
        </NodeWrap>
      )}
    </Dialog>
  );
}

const NodeDialog = connect((state: RootState, ownProps: { id?: string | undefined; auth: boolean }) => {
  const {
    entities: { users },
  } = state as RootState & { entities: { users: DialogUsers } };
  const user = users[ownProps.id!];
  return {
    ...user,
    users: users,
    auth: ownProps.auth,
  };
})(NodeDialogWrap as ComponentType<any>) as unknown as ComponentType<{
  projectId: string;
  auth: boolean;
  id: string;
  user: { accountId?: string; fullname?: string };
  handleClose: () => void;
  selectSearchUser: (user: { accountId?: string }) => void;
}>;

export default NodeDialog;
