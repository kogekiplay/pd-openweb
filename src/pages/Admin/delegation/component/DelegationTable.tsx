import { useEffect, useState } from 'react';
import _ from 'lodash';
import moment from 'moment';
import Trigger from '@rc-component/trigger';
import styled from 'styled-components';
import { Icon, Menu, MenuItem, UserHead } from 'ming-ui';
import delegationAjax from 'src/pages/workflow/api/delegation';
import PageTableCon from '../../components/PageTableCon';
import PointImg from '../images/point.png';

const TableWrap = styled.div`
  td.ant-table-column-sort {
    background: var(--color-background-primary);
  }
  .pointImg {
    width: 39px;
  }
  .userCon {
    max-width: 168px;
    min-width: 88px;
  }
  .actionIcon {
    opacity: 0;
  }
  .ant-table-row:hover .actionIcon {
    opacity: 1 !important;
  }
`;

const PAGE_SIZE = 20;
const OPTIONS = [
  {
    label: _l('编辑'),
    key: 1,
  },
  {
    label: _l('结束委托'),
    key: 2,
  },
];

const renderUser = (user: any, projectId: string) => {
  return (
    <div className="userCon valignWrapper">
      <UserHead
        user={{
          userHead: user.avatar,
          accountId: user.accountId,
        }}
        size={28}
        projectId={projectId}
      />
      <span className="mLeft8 flex ellipsis">{user.fullName || user.fullname}</span>
    </div>
  );
};

function DeputeTable(props: any) {
  const { projectId, principals, refreshFlag, onEdit = () => {} } = props;
  const [data, setData] = useState<{ count: number; list: any[] }>();
  const [loading, setLoading] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const [showMenu, setShowMenu] = useState(false);

  const columns = [
    {
      title: _l('委托人'),
      dataIndex: 'id',
      key: 'principal',
      width: 'auto',
      render: (_id: any, record: any) => renderUser(record.principal, record.companyId),
    },
    {
      title: '',
      dataIndex: 'id',
      key: 'icon',
      width: 71,
      render: () => <img className="pointImg" src={PointImg} />,
    },
    {
      title: _l('受托人'),
      dataIndex: 'id',
      key: ' trustee',
      width: 'auto',
      render: (_id: any, record: any) => renderUser(record.trustee, record.companyId),
    },
    {
      title: _l('委托时间'),
      dataIndex: 'startDate',
      key: 'startDate',
      width: 280,
      render: (startDate: any, record: any) => (
        <div>
          {moment(startDate || record.createDate).format('YYYY-MM-DD HH:mm')}
          <span className="mLeft6 mRight6">-</span>
          {moment(record.endDate).format('YYYY-MM-DD HH:mm')}
        </div>
      ),
    },
    {
      title: _l('委托范围'),
      dataIndex: 'apks',
      key: 'apks',
      width: 120,
      render: (_id: any, record: any) => <div>{!record.apks ? _l('所有工作流') : _l('%0个应用', record.apks.length)}</div>,
    },
    {
      title: _l('创建时间'),
      dataIndex: 'createDate',
      key: 'createDate',
      width: 120,
      sorter: true,
      defaultSortOrder: 'ascend',
      sortDirections: ['ascend', 'descend', 'ascend'],
      render: (createDate: any) => <div>{moment(createDate).format('YYYY-MM-DD')}</div>,
    },
    {
      title: _l('创建人'),
      dataIndex: 'createBy',
      key: 'createBy',
      width: 'auto',
      render: (_id: any, record: any) => renderUser(record.createBy, record.companyId),
    },
  ];

  useEffect(() => {
    getData();
  }, [principals, refreshFlag]);

  const getData = (param?: any) => {
    if (loading) return;

    if (_.get(param, 'pageIndex')) {
      setPageIndex(param.pageIndex);
    }

    setLoading(true);
    delegationAjax
      .getListByCompanyId({
        companyId: projectId,
        keyword: '',
        pageIndex: _.get(param, 'pageIndex') || pageIndex,
        pageSize: PAGE_SIZE,
        principals: principals,
      })
      .then(res => {
        setData(res);
        setLoading(false);
      });
  };

  const onClickOp = (opType: number, item: any) => {
    setShowMenu(false);

    if (opType === 1) {
      onEdit(item);
      return;
    }

    delegationAjax
      .update(
        _.assign({}, _.pick(item, ['companyId', 'endDate', 'id', 'startDate']), {
          principal: _.get(item, 'principal.accountId'),
          trustee: _.get(item, 'trustee.accountId'),
          apkIds: (item.apks || []).map((l: any) => l.id),
          status: 0,
        }),
      )
      .then(res => {
        if (res) {
          alert(_l('结束委托'));
          getData();
        }
      });
  };

  const onChange = (_pagination: any, _filters: any, sorter: any) => {
    if (_.isEmpty(data)) return;

    if (!_.isEmpty(sorter)) {
      setData({
        count: data!.count,
        list: data!.list.sort((a: any, b: any) =>
          sorter.order === 'descend'
            ? (new Date(b.createDate) as unknown as number) - (new Date(a.createDate) as unknown as number)
            : (new Date(a.createDate) as unknown as number) - (new Date(b.createDate) as unknown as number),
        ),
      });
    }
  };

  return (
    <TableWrap>
      <PageTableCon
        className=""
        tableSetting={{
          showSorterTooltip: false,
        }}
        loading={loading}
        columns={columns}
        dataSource={_.get(data, 'list') || []}
        count={_.get(data, 'count')}
        getDataSource={getData}
        hideMoreActionTitle={true}
        moreAction={true}
        fixedShowCols={false}
        paginationInfo={{ pageIndex, pageSize: PAGE_SIZE }}
        onChange={onChange}
        moreActionContent={(record: any) => (
          <Trigger
            popupVisible={showMenu === record.id}
            onPopupVisibleChange={visible => setShowMenu(visible ? record.id : false)}
            action={['click']}
            popup={() => {
              return (
                <Menu style={{ left: 'initial', right: 0, width: 138, position: 'static' }}>
                  {OPTIONS.map((item, index) => (
                    <MenuItem
                      key={index}
                      onClick={() => onClickOp(item.key, record)}
                      style={{ height: 44, lineHeight: '44px' }}
                    >
                      <div className="h100">{item.label}</div>
                    </MenuItem>
                  ))}
                </Menu>
              );
            }}
            popupAlign={{
              points: ['tr', 'br'],
              offset: [0, 10],
              overflow: { adjustX: true, adjustY: true },
            }}
          >
            <Icon icon="moreop" className="textDisabled Font18 hoverColorPrimaryLight Hand TxtMiddle actionIcon" />
          </Trigger>
        )}
      />
    </TableWrap>
  );
}

export default DeputeTable;
