import { Fragment, useState } from 'react';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Button, Icon } from 'ming-ui';
import AdminTitle from 'src/pages/Admin/common/AdminTitle';
import SelectUser from 'src/pages/Admin/components/SelectUser/index';
import TodoEntrustModal from 'src/pages/workflow/MyProcess/TodoEntrust/TodoEntrustModal';
import DelegationTable from './component/DelegationTable';

const ActionWrap = styled.div`
  justify-content: space-between;
  .searchUser {
    width: 200px;
  }
  .addBtn {
    padding: 0 26px !important;
  }
`;

interface DelegationEditEntry {
  startDate?: moment.MomentInput;
  endDate?: moment.MomentInput;
}
type DelegationDateSelection = Omit<DelegationEditEntry, 'startDate' | 'endDate'> & { startDate: moment.Moment | undefined; endDate: moment.Moment };

function DelegationManage(props: { match?: { params?: { projectId?: string | undefined } | undefined } | undefined }) {
  const projectId = _.get(props, 'match.params.projectId');

  const [searchUser, setSearchUser] = useState<string[]>([]);
  const [addModal, setAddModal] = useState<{ visible: boolean; data: DelegationDateSelection | null }>({ visible: false, data: null });
  const [refreshFlag, setRefreshFlag] = useState(true);

  const onEdit = (value: DelegationEditEntry) => {
    setAddModal({
      visible: true,
      data: {
        ...value,
        startDate: value.startDate ? moment(value.startDate) : undefined,
        endDate: moment(value.endDate),
      },
    });
  };

  const onSearch = (data: Array<{ accountId: string }>) => setSearchUser(data.map(l => l.accountId));

  const renderActionWrap = () => {
    return (
      <ActionWrap className="valignWrapper mBottom8">
        <SelectUser
          isAdmin
          className="searchUser"
          placeholder={_l('搜索委托人')}
          projectId={projectId}
          userInfo={[]}
          changeData={onSearch}
        />
        <Button type="primary" radius className="addBtn" onClick={() => setAddModal({ visible: true, data: null })}>
          <Icon icon="add" />
          <span className="mLeft4">{_l('委托')}</span>
        </Button>
      </ActionWrap>
    );
  };

  return (
    <Fragment>
      <div className="orgManagementWrap flex flexColumn deputeManageContent">
        <AdminTitle prefix={_l('用户 - 待办委托')} />

        <div className="orgManagementHeader flexRow Font17 bold">{_l('待办委托')}</div>
        <div className="orgManagementContent">
          {renderActionWrap()}
          <DelegationTable projectId={projectId} principals={searchUser} refreshFlag={refreshFlag} onEdit={onEdit} />
        </div>
      </div>
      {addModal.visible && (
        <TodoEntrustModal
          type={2}
          editEntrustData={addModal.data}
          companyId={projectId}
          setTodoEntrustModalVisible={() => setAddModal({ visible: false, data: null })}
          onUpdate={() => setRefreshFlag(!refreshFlag)}
        />
      )}
    </Fragment>
  );
}

export default DelegationManage;
