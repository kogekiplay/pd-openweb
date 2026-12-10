import { Component, type ComponentType } from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Dialog, Icon, LoadDiv } from 'ming-ui';
import {
  addSubordinates,
  fetchSubordinates,
  loadMore,
  removeStructure,
  replaceStructure,
  updateCollapse,
} from '../actions';
import { selectUser } from '../common';
import Item from './item';
import NoData from './noData';

interface NodeOwnProps {
  id?: string;
  projectId?: string;
  level?: number;
  dataFromProps?: boolean;
  data: Record<string, NodeProps>;
  firstLevelLoading?: boolean;
}

interface ReportRelationState {
  entities: { users: Record<string, NodeProps> };
  highLightId?: string;
  isLoading?: boolean;
  firstLevelLoading?: boolean;
}

interface NodeProps {
  projectId?: string | undefined;
  level: number;
  fullname: string;
  subordinates: string[];
  collapsed: ApiPayload;
  id: string;
  auth: ApiPayload;
  pageIndex: number;
  dispatch: (action: ApiPayload) => ApiPayload;
  moreLoading: ApiPayload;
  subTotalCount: ApiPayload;
  firstLevelLoading: ApiPayload;
  dataFromProps: ApiPayload;
  data: ApiPayload;
  onChangeData: ApiPayload;
  disableMore: boolean;
  sourceData: ApiPayload;
  hasSub: boolean;
  parentId: string;
  avatar: string;
  department: ApiPayload;
  job: ApiPayload;
  status: number;
  isHighLight: boolean;
  isFirst: boolean;
  isLast: boolean;
  isLoading: boolean;
}

const LoadWrap = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
`;

class Node extends Component<any, any> {
  declare props: Readonly<NodeProps> & Record<string, unknown>;
  declare node: HTMLDivElement | null | undefined;

  static override propTypes = {
    subordinates: PropTypes.arrayOf(PropTypes.string),
    isFirst: PropTypes.bool,
    isLast: PropTypes.bool,
  };

  static defaultProps = {
    isFirst: true,
    isLast: true,
  };

  renderChilds() {
    const {
      subordinates,
      collapsed,
      id,
      auth,
      pageIndex,
      dispatch,
      moreLoading,
      subTotalCount,
      firstLevelLoading,
      dataFromProps = false,
      data = {},
      onChangeData,
      disableMore = false,
      sourceData = [],
    } = this.props;

    if (subordinates && !collapsed) {
      const sortSubordinates = !_.isEmpty(_.uniqBy(sourceData, 'accountId'))
        ? _.orderBy(_.uniqBy(sourceData, 'accountId'), ['status'], ['desc'])
            .map(v => (v as unknown as { accountId: string }).accountId)
            .filter(v => _.includes(subordinates, v))
        : subordinates;

      return (
        <div className="childNodeList">
          {sortSubordinates.map((child: ApiPayload, index: number) => {
            const _props: {
              id: string;
              parentId: string;
              projectId?: string | undefined;
              level: number;
              isFirst: boolean;
              isLast: boolean;
              auth?: boolean | undefined;
              onChangeData?: (change: unknown) => void;
              data?: object;
              dataFromProps?: boolean | undefined;
            } = {
              id: child,
              parentId: id,
              projectId: this.props['projectId'],
              level: this.props.level + 1,
              isFirst: index === 0,
              isLast: index === sortSubordinates.length - 1,
              auth,
            };

            if (dataFromProps) {
              _props.onChangeData = onChangeData;
              _props.data = data;
              _props.dataFromProps = dataFromProps;
            }

            return <ConnectedNode {..._props} key={_props.id} />;
          })}
          {!disableMore && subTotalCount > sortSubordinates.length && (
            <div
              className="loadMore Hand"
              onClick={() => {
                if (moreLoading) return;
                dispatch(loadMore(id, pageIndex + 1));
              }}
            >
              {(!id && firstLevelLoading) || (id && moreLoading) ? _l('加载中') : _l('更多')}
            </div>
          )}
        </div>
      );
    }
    return undefined;
  }

  toggle() {
    const { dispatch, id, collapsed, subordinates, hasSub } = this.props;
    dispatch(updateCollapse(id, collapsed));
    if (collapsed && hasSub && !subordinates) {
      dispatch(fetchSubordinates(id));
    }
  }

  renderToggleButton() {
    const { collapsed, id, hasSub, dataFromProps, onChangeData, subordinates } = this.props;

    if (hasSub || (subordinates && subordinates.length)) {
      const font = collapsed ? 'plus' : 'minus';
      return (
        <Icon
          className="toggleButton"
          icon={font}
          onClick={() => {
            if (dataFromProps) {
              onChangeData({ type: 'EXPEND', value: !collapsed, id: id });
            } else this.toggle();
          }}
        />
      );
    }
    return undefined;
  }

  add() {
    const { id, dispatch, dataFromProps, onChangeData } = this.props;
    selectUser({
      projectId: this.props['projectId']!,
      title: _l('添加下属'),
      accountId: id,
      callback: accounts => {
        let param: {
          id: string;
          accounts: Array<{ accountId?: string; fullname?: string | undefined }>;
          callback?: () => void;
        } = {
          id,
          accounts,
        };

        if (dataFromProps) {
          param.callback = () => onChangeData({ type: 'ADD', value: accounts, id });
        }

        dispatch(addSubordinates(param));
      },
    });
  }

  replace() {
    const { id, parentId, dispatch, onChangeData, dataFromProps } = this.props;
    selectUser({
      projectId: this.props['projectId']!,
      title: _l('替换成员'),
      accountId: id,
      unique: true,
      callback: accounts => {
        let param: {
          parentId: string;
          account: { accountId?: string; fullname?: string | undefined };
          replacedAccountId: string;
          callback?: () => void;
        } = {
          parentId: parentId || '',
          account: accounts[0]!,
          replacedAccountId: id,
        };

        if (dataFromProps) {
          param.callback = () => onChangeData({ type: 'REPLACE', value: accounts[0], id: parentId });
        }

        dispatch(replaceStructure(param));
      },
    });
  }

  remove() {
    const { id, parentId, fullname, dispatch, dataFromProps, onChangeData } = this.props;
    Dialog.confirm({
      title: _l('确认移除 %0 ?', fullname),
      description: _l('移除后，其下属成员也将从汇报关系中移除'),
      onOk: () => {
        let param: { parentId?: string; accountId?: string; callback?: () => void } = { parentId, accountId: id };

        if (dataFromProps) {
          param.callback = () => onChangeData({ type: 'REMOVE', id: parentId, values: id });
        }

        dispatch(removeStructure(param));
      },
    });
  }

  renderItem() {
    const { auth, id, fullname, avatar, department, job, status, subordinates, isHighLight, subTotalCount } =
      this.props;
    const itemProps = {
      id,
      fullname,
      avatar,
      department,
      job,
      subordinates,
      status,
      isHighLight,
      auth,
      subTotalCount,
      add: this.add.bind(this),
      replace: this.replace.bind(this),
      remove: this.remove.bind(this),
    };

    return <Item {...itemProps} />;
  }

  override shouldComponentUpdate(nextProps: NodeProps) {
    return !_.isEqual(this.props, nextProps);
  }

  override render() {
    const { isFirst, isLast, id, subordinates, auth, isLoading, pageIndex } = this.props;

    if (isLoading && !id && pageIndex === 1) {
      return (
        <LoadWrap>
          <LoadDiv />
        </LoadWrap>
      );
    }

    if (!id) {
      return (
        <div className="rootNodeItem">
          <div className="Font24 pLeft8">
            <Icon icon="business" className="TxtMiddle textTertiary" />
            <span className="Font16 TxtMiddle mLeft10 mRight10">{this.props.fullname}</span>
            {auth ? (
              <span className="Hand Font14 TxtMiddle textTertiary" onClick={this.add.bind(this)}>
                <Icon className="Font24 mRight10 TxtMiddle" icon="add-member2" />
                <span className="TxtMiddle">{_l('添加下属')}</span>
              </span>
            ) : null}
          </div>
          {subordinates && subordinates.length ? <div className="rootNodeSheet" /> : <NoData />}
          {this.renderChilds()}
        </div>
      );
    } else {
      return (
        <div
          className={cx('nodeItem', { last: isLast, first: isFirst })}
          ref={el => {
            this.node = el;
          }}
        >
          {this.renderItem()}
          {this.renderToggleButton()}
          {this.renderChilds()}
        </div>
      );
    }
  }
}

const ConnectedNode = connect((state: ReportRelationState, ownProps: NodeOwnProps) => {
  const {
    entities: { users },
    highLightId,
    isLoading,
    firstLevelLoading,
  } = state;
  const id = _.isUndefined(ownProps.id) ? '' : ownProps.id;
  const level = _.isUndefined(ownProps.level) ? 0 : ownProps.level;
  const user = ownProps.dataFromProps
    ? {
        ...ownProps.data[id],
        disableMore: ownProps.data[id]!.disableMore,
      }
    : users[id];

  return {
    ...user,
    // ...ownProps,
    id,
    level,
    isHighLight: highLightId === id,
    isLoading,
    firstLevelLoading: ownProps.dataFromProps ? ownProps.firstLevelLoading : firstLevelLoading,
    projectId: (ownProps as { projectId?: string }).projectId,
  };
})(Node) as unknown as ComponentType<{
  id?: string | undefined;
  projectId?: string | undefined;
  auth?: boolean | undefined;
  data?: object;
  dataFromProps?: boolean | undefined;
  level?: number;
  pageIndex?: number;
  onChangeData?: (change: unknown) => void;
}>;

export default ConnectedNode;
