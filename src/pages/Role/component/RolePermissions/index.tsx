import React from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import styled from 'styled-components';
import RoleNav from 'src/pages/Role/component/RolePermissions/RoleNav.jsx';
import 'src/pages/Role/style.less';
import RoleInfoCon from './RoleInfoCon';

const Wrap = styled.div`
  height: 100%;
  .roleSearch {
    background: var(--color-background-primary);
    border-radius: 0;
    width: 100%;
    padding-left: 0px;
  }
  .rg {
    .Font100 {
      font-size: 100px;
    }
    .icon {
      color: var(--color-text-disabled);
    }
  }
  .Font120 {
    font-size: 120px;
  }
`;

type RoleListItem = { roleId: string; [key: string]: any };
type RolePermissionsProps = {
  roleList?: RoleListItem[] | undefined;
  roleId?: string | undefined;
  dataList?: any[] | undefined;
  [key: string]: any;
};

export default class Con extends React.Component<RolePermissionsProps, any> {
  constructor(props: RolePermissionsProps) {
    super(props);
    this.state = {
      roleId: '',
      roleList: [],
      keywords: '',
      loading: true,
      roleListClone: [],
    };
  }
  override componentDidMount() {
    const { roleList = [], dataList = [], roleId } = this.props;
    this.setState({
      roleId: roleId || (roleList.length > 0 ? roleList[0]!.roleId : ''),
      roleListClone: roleList,
      roleList,
      dataList,
      loading: false,
    });
  }

  override componentDidUpdate(prevProps: RolePermissionsProps) {
    if (!shallowEqual(prevProps, this.props)) {
      const { roleList = [], roleId } = prevProps;

      if (!_.isEqual(this.props.roleList, roleList) || this.props.roleId !== roleId) {
        this.setState({
          roleList: this.props.roleList,
          dataList: this.props.dataList,
          roleListClone: this.props.roleList,
        });

        if (this.props.roleList!.length < roleList.length) {
          this.setState({
            roleId: this.props.roleId,
          });
        }
      }
    }
  }

  override render() {
    const { roleId, roleList, loading, keywords, dataList, roleListClone } = this.state;
    return (
      <Wrap className="flexRow">
        <RoleNav
          {...this.props}
          roleList={roleList}
          dataList={dataList}
          roleListClone={roleListClone}
          roleId={roleId}
          onChange={(data: object) => {
            this.setState({ ...data });
          }}
          keywords={keywords}
        />
        <RoleInfoCon
          {...this.props}
          roleId={roleId}
          roleList={roleListClone}
          loading={loading}
          onChange={(data: object) => {
            this.setState({ ...data });
          }}
        />
      </Wrap>
    );
  }
}
