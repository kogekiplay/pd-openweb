import React from 'react';
import { connect } from 'react-redux';
import { Dropdown, Menu } from 'antd';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import projectSettingAjax from 'src/api/projectSetting';
import { getMyPermissions, hasPermission } from 'src/components/checkPermission';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';
import { pathCompletion } from 'src/utils/common';
import {
  fetchApproval,
  fetchInActive,
  updateCursor,
  updateNoDepartmentUsers,
  updateTypeCursor,
} from '../../actions/current';
import {
  loadAllUsers,
  loadApprovalUsers,
  loadDepartments,
  loadInactiveUsers,
  loadUsers,
  updateImportType,
  updateShowExport,
} from '../../actions/entities';
import TreeView from '../departmentView';
import CreateBtn from '../departmentView/createBtn';
import './index.less';

type DepartmentLoadProps = {
  haveSubDepartment?: boolean | undefined;
  subDepartments?: readonly unknown[] | undefined;
  isLoading?: boolean | undefined;
  isExpired?: boolean | undefined;
};

const shouldLoadDepartments = (props: DepartmentLoadProps) => {
  const { haveSubDepartment, subDepartments, isLoading, isExpired } = props;
  if (isLoading) return false;
  return isExpired || (haveSubDepartment && !subDepartments!.length);
};

export interface TabListState {
  showPositionDialog: boolean;
  isNew: boolean;
  hasDepartmentAuth: boolean;
}

type TabListActions = import('react-redux').ResolveThunks<{
  fetchInActive: typeof fetchInActive;
  fetchApproval: typeof fetchApproval;
  updateCursor: typeof updateCursor;
  updateTypeCursor: typeof updateTypeCursor;
  loadAllUsers: typeof loadAllUsers;
  loadDepartments: typeof loadDepartments;
  loadUsers: typeof loadUsers;
  loadInactiveUsers: typeof loadInactiveUsers;
  loadApprovalUsers: typeof loadApprovalUsers;
  updateImportType: typeof updateImportType;
  updateShowExport: typeof updateShowExport;
  updateNoDepartmentUsers: typeof updateNoDepartmentUsers;
}>;
type TabListProps = DepartmentLoadProps & Partial<TabListActions> & {
  projectId?: string | null | undefined;
  cursor?: string | undefined;
  typeCursor?: number | undefined;
  approveNumber?: number | undefined;
  inActiveNumber?: number | undefined;
};

class TabList extends React.Component<TabListProps, TabListState> {
  constructor(props: TabListProps) {
    super(props);
    this.state = {
      showPositionDialog: false,
      isNew: true,
      hasDepartmentAuth: false,
    };
  }

  override componentDidMount() {
    // 【这两个请求原先写在 constructor 里】在生产上实测会各发两次：
    // constructor 属于 render 阶段，React 可以构造一个实例又把它丢掉（Suspense
    // 挂起、渲染被打断都会），重来时再构造一次 —— 实测两次相隔 250ms，
    // 而同一棵树里写在 componentDidMount 的请求只发了一次。
    // 副作用挪到 componentDidMount，保证「挂载成功才发请求」。
    const { projectId, fetchInActive = () => {}, fetchApproval = () => {} } = this.props;
    fetchInActive(projectId!);
    fetchApproval(projectId!);

    const myPermissions = getMyPermissions(projectId!);
    const hasDepartmentAuth = hasPermission(myPermissions, PERMISSION_ENUM.DEPARTMENT);
    this.setState({ hasDepartmentAuth });
  }

  handleClick = (typeCursor: number) => {
    const {
      projectId,
      updateCursor = () => {},
      updateTypeCursor = () => {},
      loadAllUsers = () => {},
      loadDepartments = () => {},
      loadUsers = () => {},
      loadInactiveUsers = () => {},
      loadApprovalUsers = () => {},
      updateNoDepartmentUsers = () => {},
    } = this.props;
    localStorage.removeItem('columnsInfoData');
    updateNoDepartmentUsers(false);
    updateCursor('');
    updateTypeCursor(typeCursor);

    const segmentMap: Record<number, string> = { 2: 'inactive', 3: 'approve' };
    const segment = segmentMap[typeCursor];
    const base = `/admin/structure/${projectId}`;
    history.pushState(null, '', pathCompletion(segment ? `${base}/${segment}` : base, { hasDomain: false }));

    switch (typeCursor) {
      case 0:
        loadAllUsers(projectId!, 1);
        break;
      case 1:
        if (shouldLoadDepartments(this.props)) {
          loadDepartments('', 1);
        }

        loadUsers('');
        break;
      case 2:
        loadInactiveUsers(projectId!, 1);
        break;
      case 3:
        loadApprovalUsers(projectId!, 1);
        break;
    }
  };

  // 刷新缓存
  clearCache = () => {
    const { projectId } = this.props;
    Promise.all([
      projectSettingAjax.projectClearCache({ projectId, processType: 10 }),
      projectSettingAjax.projectClearCache({ projectId, processType: 20 }),
    ]).then(([data1, data2]) => {
      if (data1 && data2) {
        alert(_l('刷新中，请稍后查看'));
      } else {
        alert(_l('刷新失败'), 2);
      }
    });
  };

  override render() {
    const { typeCursor = 0, approveNumber, inActiveNumber, cursor } = this.props;
    return (
      <React.Fragment>
        <div className="departmentTop">
          <ul>
            <li className={cx('Hand flexRow', { current: !cursor && (typeCursor === 1 || typeCursor === 0) })}>
              <div
                className="flex"
                onClick={() => {
                  this.handleClick(0);
                }}
              >
                <Icon className={cx('Font16 textTertiary listName mRight10')} icon="person" />
                <span>{_l('全组织')}</span>
              </div>
              <Dropdown
                styles={{ root: { width: 150 } }}
                trigger={['click']}
                placement="bottomLeft"
                popupRender={() => <Menu>
                    <Menu.Item key="0" onClick={this.clearCache}>
                      {_l('刷新所有成员信息')}
                    </Menu.Item>
                  </Menu>}
              >
                <div className="moreopWrap" onClick={e => e.stopPropagation()}>
                  <Icon icon="moreop" />
                </div>
              </Dropdown>
            </li>
            <li
              onClick={() => {
                this.handleClick(2);
              }}
              className={cx('Hand', { current: !cursor && typeCursor === 2 })}
            >
              <Icon className="Font16 textTertiary listName mRight10" icon="check_circle" />
              <span>
                {_l('未激活')}
                {inActiveNumber! > 0 && <span className="numTag">{inActiveNumber! > 99 ? '99+' : inActiveNumber}</span>}
              </span>
            </li>
            <li
              onClick={() => {
                this.handleClick(3);
              }}
              className={cx('Hand', { current: !cursor && typeCursor === 3 })}
            >
              <Icon className="Font16 textTertiary listName mRight10" icon="watch_later" />
              <span>
                {_l('待审核')}
                {approveNumber! > 0 && <span className="numTag">{approveNumber! > 99 ? '99+' : approveNumber}</span>}
              </span>
            </li>
          </ul>
        </div>
        <CreateBtn hasDepartmentAuth={this.state.hasDepartmentAuth} />
        <div
          className="w100 flex"
          style={{
            position: 'relative',
            zIndex: 0,
            minHeight: 0,
          }}
        >
          <TreeView hasDepartmentAuth={this.state.hasDepartmentAuth} />
        </div>
      </React.Fragment>
    );
  }
}

const mapStateToProps = (state: import('../../types').StructureState) => {
  const {
    current: {
      departmentId,
      projectId,
      selectedAccountIds,
      approveNumber,
      inActiveNumber,
      isSearch,
      typeNum,
      typeCursor,
    },
    pagination,
  } = state as import('../../types').StructureState & { current: { inActiveNumber?: number | undefined } };
  const { departments, isLoading } = state.entities;
  const department = departments[''];
  return {
    pagination,
    projectId,
    departmentId,
    selectedAccountIds,
    selectCount: selectedAccountIds.length,
    approveNumber,
    inActiveNumber,
    isSearch,
    typeNum,
    typeCursor,
    cursor: departmentId,
    departmentName: department ? department.departmentName : '',
    isLoading,
  };
};

export default connect(mapStateToProps, {
  loadAllUsers,
  loadDepartments,
  loadUsers,
  loadInactiveUsers,
  loadApprovalUsers,
  updateShowExport,
  updateCursor,
  updateTypeCursor,
  fetchInActive,
  fetchApproval,
  updateImportType,
  updateNoDepartmentUsers,
})(TabList);
