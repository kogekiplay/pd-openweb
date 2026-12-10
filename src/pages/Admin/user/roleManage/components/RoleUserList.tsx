import React, { Component, Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Checkbox, Icon, UserHead } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { dialogSelectDept } from 'ming-ui/functions';
import departmentController from 'src/api/department';
import OrganizeAjax from 'src/api/organize';
import { pathCompletion } from 'src/utils/common';
import EmptyStatus from './EmptyStatus';

const Departments = styled.div`
  width: fit-content;
  display: flex;
  flex-wrap: nowrap;
  gap: 10px;
  align-items: center;
  max-width: 300px;
  .departmentValue {
    max-width: 300px;
    display: inline-block;
  }
`;

type ChargeDepartment = { departmentId: string; departmentName: string };
type RoleDepartmentMember = { accountId: string; orgRoleChargeDepartments?: ChargeDepartment[] | null };
type DepartmentPath = { name: string };
type DepartmentPathCache = Record<string, DepartmentPath[]>;

const memberKey = (projectId: string, accountId: string) => JSON.stringify([projectId, accountId]) + ':';
const departmentPathKey = (projectId: string, member: RoleDepartmentMember) =>
  memberKey(projectId, member.accountId) +
  JSON.stringify(
    [...new Set((member.orgRoleChargeDepartments ?? []).map(department => department.departmentId))].sort(),
  );

class RoleUserList extends Component<any, any> {
  private readonly departmentRequests = new Map<string, symbol>();
  constructor(props) {
    super(props);
    this.state = {
      fixedLeft: false,
      fixedRight: false,
      departmentsPath: {},
    };
    this.scrollRef = React.createRef();
    this.scrollNullHeadRef = React.createRef();
  }

  override componentWillUnmount() {
    this.departmentRequests.clear();
  }

  setDeptRange = (item: RoleDepartmentMember) => {
    const { projectId, roleId } = this.props;

    dialogSelectDept({
      projectId,
      className: 'roleSetDeptRangeDialog',
      title: _l('设置分管部门'),
      unique: false,
      fromAdmin: true,
      showCreateBtn: false,
      checkIncludeChilren: true,
      selectedDepartment: (item?.orgRoleChargeDepartments || []).map(l => {
        return { ...l, checkIncludeChilren: true };
      }),
      selectFn: (_dep, dep2) => {
        if (!dep2) return;
        const departmentIds = dep2.map(l => ({ departmentId: l.departmentId, isIncludeSub: true }));
        OrganizeAjax.setOrgRoleChargeDepartment({
          projectId,
          orgRoleId: roleId,
          accountId: item.accountId,
          departmentIds: departmentIds,
        }).then(res => {
          if (!res) return;
          const prefix = memberKey(projectId, item.accountId);
          for (const key of this.departmentRequests.keys()) {
            if (key.startsWith(prefix)) this.departmentRequests.delete(key);
          }
          this.setState(({ departmentsPath }: { departmentsPath: DepartmentPathCache }) => ({
            departmentsPath: Object.fromEntries(
              Object.entries(departmentsPath).filter(([key]) => !key.startsWith(prefix)),
            ),
          }));
          this.props.updateUerList();
        });
      },
    });
  };

  getDeptPath = (item: RoleDepartmentMember) => {
    const { orgRoleChargeDepartments } = item;
    const { departmentsPath } = this.state;
    const { projectId } = this.props;
    const key = departmentPathKey(projectId, item);

    if (!orgRoleChargeDepartments?.length || departmentsPath[key] || this.departmentRequests.has(key)) return;

    const request = Symbol();
    this.departmentRequests.set(key, request);
    const finish = () => {
      if (this.departmentRequests.get(key) === request) this.departmentRequests.delete(key);
    };
    departmentController
      .getDepartmentFullNameByIds({ projectId, departmentIds: orgRoleChargeDepartments.map(l => l.departmentId) })
      .then(res => {
        if (this.departmentRequests.get(key) !== request) return;
        this.setState(
          ({ departmentsPath }: { departmentsPath: DepartmentPathCache }) => ({
            departmentsPath: { ...departmentsPath, [key]: res },
          }),
          finish,
        );
      }, finish);
  };

  renderDepartments = (item: RoleDepartmentMember) => {
    const departmentsPath = this.state['departmentsPath'] as DepartmentPathCache;
    const orgRoleChargeDepartments = item.orgRoleChargeDepartments ?? [];
    const currentPath = departmentsPath[departmentPathKey(this.props['projectId'], item)] ?? [];

    return (
      <Departments>
        <div
          onMouseEnter={() => this.getDeptPath(item)}
          key={`roleUserDepartmentRange-${item.accountId}`}
          className="Hand"
        >
          <Tooltip
            title={
              !orgRoleChargeDepartments || orgRoleChargeDepartments.length === 0 ? (
                ''
              ) : (
                <div>
                  {currentPath.map((department, index) => (
                    <div key={index}>{department.name}</div>
                  ))}
                </div>
              )
            }
            mouseEnterDelay={0.5}
          >
            <span className="departmentValue overflow_ellipsis">
              {orgRoleChargeDepartments.map(l => l.departmentName).join('、') || '-'}
            </span>
          </Tooltip>
        </div>
      </Departments>
    );
  };

  renderThead = () => {
    const { selectUserIds = [], userList = [] } = this.props;
    const { fixedLeft, fixedRight } = this.state;
    let temp =
      userList.filter(item => {
        return selectUserIds.some(it => it === item.accountId);
      }) || [];
    let isSelectAll = !_.isEmpty(selectUserIds) && temp.length === userList.length;
    return (
      <thead>
        <tr>
          <th className="checkBoxCol">
            <Checkbox
              clearselected={!_.isEmpty(temp) && !isSelectAll}
              checked={isSelectAll || !_.isEmpty(temp)}
              onClick={(checked: boolean) => {
                let ids = [];

                if (!checked) {
                  ids = userList.map(item => item.accountId);
                } else {
                  ids = [];
                }

                this.props.updateSelectUserIds(ids);
              }}
            />
          </th>
          <th className={cx('nameCol', { fixedLeft: fixedLeft })}>{_l('姓名')}</th>
          <th className="numberCol">{_l('工号')}</th>
          <th className="departmentCol">{_l('部门')}</th>
          <th className="positionCol">{_l('职位')}</th>
          <th className="departmentRangeCol">
            {_l('分管部门')}
            <Tooltip
              placement="bottom"
              title={
                <span>
                  {_l('为角色人员指定分管范围，在审批流程中可以动态获取当前角色中对应的分管负责人进行审批。')}
                </span>
              }
            >
              <Icon icon="info" className="mLeft6 Font14 textTertiary" />
            </Tooltip>
          </th>
          <th className={cx('actionCol', { fixedRight: fixedRight })}></th>
        </tr>
      </thead>
    );
  };

  renderCon = () => {
    const { userList = [], selectUserIds = [] } = this.props;
    const { fixedLeft, fixedRight } = this.state;
    return userList.map(item => {
      return (
        <tr key={item.accountId}>
          <td className="checkBoxCol">
            <Checkbox
              checked={_.includes(selectUserIds, item.accountId)}
              onClick={(checked: boolean) => {
                let ids = [...selectUserIds];

                if (!checked) {
                  ids.push(item.accountId);
                } else {
                  ids = ids.filter(it => item.accountId !== it);
                }

                this.props.updateSelectUserIds(ids);
              }}
            />
          </td>
          <td className={cx('nameCol', { fixedLeft: fixedLeft })}>
            <div className="flexRow">
              <UserHead
                className="circle"
                user={{
                  userHead: item.avatar,
                  accountId: item.accountId,
                }}
                size={32}
                projectId={this.props.projectId}
              />
              <a
                href={pathCompletion('/user_' + item.accountId)}
                className="textPrimary overflow_ellipsis mLeft10 LineHeight32 name"
                title={item.fullname}
              >
                {item.fullname}
              </a>
            </div>
          </td>
          <td className="numberCol">{item.jobNumber}</td>
          <td
            className="departmentCol"
            title={item.departments.map((it, i) => {
              if (item.departments.length - 1 > i) {
                return `${it.name};`;
              }

              return `${it.name}`;
            })}
          >
            {item.departments.map((it, i) => {
              if (item.departments.length - 1 > i) {
                return `${it.name};`;
              }

              return `${it.name}`;
            })}
          </td>
          <td
            className="positionCol"
            title={(item.jobs || []).map((it, i) => {
              if (item.jobs.length - 1 > i) {
                return `${it.name};`;
              }

              return `${it.name}`;
            })}
          >
            {(item.jobs || []).map((it, i) => {
              if (item.jobs.length - 1 > i) {
                return `${it.name};`;
              }

              return `${it.name}`;
            })}
          </td>
          <td className="departmentRangeCol">{this.renderDepartments(item)}</td>
          <td className={cx('actionCol', { fixedRight: fixedRight })}>
            <span className="settingButton Hand" onClick={() => this.setDeptRange(item)}>
              {_l('设置')}
            </span>
          </td>
        </tr>
      );
    });
  };

  handleScroll = (type: number) => {
    const ref = type === 0 ? this.scrollNullHeadRef : this.scrollRef;
    if (!ref.current) return;

    const { fixedLeft, fixedRight } = this.state;

    let scrollLeft = ref.current.scrollLeft;

    if (!!(scrollLeft > 0) !== fixedLeft) {
      this.setState({ fixedLeft: scrollLeft > 0 });
    }

    let flag = ref.current.scrollWidth - ref.current.scrollLeft === this.scrollRef.current.clientWidth;

    if (flag === fixedRight) {
      this.setState({ fixedRight: !flag });
    }
  };

  override render() {
    const { userList = [] } = this.props;

    return (
      <Fragment>
        {_.isEmpty(userList) && (
          <div className="useTableHeader" ref={this.scrollNullHeadRef} onScroll={() => this.handleScroll(0)}>
            <table className="fixedTable usersTable" cellSpacing="0">
              {this.renderThead(this.props)}
            </table>
          </div>
        )}
        <div className="userTableBody" ref={this.scrollRef} onScroll={() => this.handleScroll(1)}>
          {_.isEmpty(userList) ? (
            <EmptyStatus tipTxt={_l('当前组织角色无成员')} icon="Empty_data" />
          ) : (
            <table className="usersTable overflowTable" cellSpacing="0">
              {this.renderThead()}
              <tbody>{this.renderCon()}</tbody>
            </table>
          )}
        </div>
      </Fragment>
    );
  }
}

export default RoleUserList;
