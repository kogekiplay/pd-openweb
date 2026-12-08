import type { Key } from 'react';
import type { TableProps } from 'antd';
import type { RecordRow } from 'src/utils/controlTypes';
import { useEffect, useState } from 'react';
import { ConfigProvider, Pagination, Table } from 'antd';
import styled from 'styled-components';

const Wrap = styled.div`
  .userImgBox {
    img {
      height: 22px;
    }
    .name {
      word-wrap: break-word;
      word-break: break-all;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      display: inline-block;
      width: 100%;
    }
  }
  .ant-table-ping-right:not(.ant-table-has-fix-right) .ant-table-container::after,
  .ant-table-ping-right .ant-table-cell-fix-right-first::after,
  .ant-table-ping-right .ant-table-cell-fix-right-last::after,
  .ant-table-ping-left .ant-table-cell-fix-left-first::after,
  .ant-table-ping-left .ant-table-cell-fix-left-last::after {
    box-shadow: none;
  }
  .ant-table-sticky-scroll {
    display: none;
  }
  .linelimit,
  .linelimitcomp:not(.singleLine) {
    display: block;
  }
  .ant-pagination {
    margin: var(--space-5) var(--space-5) 0;
    text-align: center;
  }
  .ant-table-expanded-row-fixed {
    height: 360px;
  }
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-content > table > thead,
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-content > table > thead > tr,
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-header > table > thead > tr,
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-body > table > thead > tr,
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-content > table > tbody > tr,
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-header > table > tbody > tr,
  .ant-table.ant-table-bordered > .ant-table-container > .ant-table-body > table > tbody > tr {
    .tableCellPortal {
      text-overflow: ellipsis;
      word-wrap: break-word;
      word-break: break-all;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      height: 100%;
    }
    th,
    td {
      height: 40px;
      .editableCellCon {
        padding: 0 !important;
      }
      .ming.Dropdown.disabled,
      .dropdownTrigger.disabled {
        background-color: transparent;
      }
      .ming.Dropdown,
      .dropdownTrigger {
        display: flex;
        .Dropdown--input {
          padding: 0;
          display: flex;
          width: 100%;
          .Dropdown--placeholder,
          .value {
            flex: 1;
          }
          .icon {
            line-height: 20px;
          }
        }
      }
    }
  }

  .ant-table-tbody,
  .ant-table-header {
    & > tr.ant-table-row-selected {
      &:hover > td {
        background: var(--color-background-secondary);
      }
    }
    input[type='radio'],
    input[type='checkbox'],
    .ant-table-cell-scrollbar {
      display: none !important;
      width: 0 !important;
    }
    .cellOptions {
      max-width: 100%;
      .cellOption {
        max-width: 100%;
        margin-bottom: 0px;
      }
    }
  }
  .ant-table-tbody > tr.ant-table-row-selected > td {
    background: var(--color-background-primary);
  }
`;

const customizeRenderEmpty = () => (
  <div className="emptyCon">
    <div className="TxtCenter">
      {/* 原先写的是 class=，JSX 里 React 不认，会整个丢掉并报
          "Invalid DOM property `class`. Did you mean `className`?" ——
          结果这两个元素【一个类名都没有】，空状态图标和文字样式全丢。 */}
      <i className="iconBox mBottom12"></i>
      <span className="textTertiary Block mBottom20 TxtCenter Font17">{_l('暂无数据')}</span>
    </div>
  </div>
);

type Column = NonNullable<TableProps<RecordRow>['columns']>[number] & { id?: string; name?: string; controlId?: string };
type Props = {
  columns?: Column[] | undefined;
  list?: RecordRow[] | undefined;
  pageSize?: number | undefined;
  type?: number | undefined;
  clickRow?: ((cells: (Column & { value: unknown })[], id: string | undefined) => void) | undefined;
  noShowCheck?: boolean | undefined;
  selectedIds?: Key[] | undefined;
  setSelectedIds: (ids: Key[]) => void;
  loading?: boolean | undefined;
  width: number;
  handleChangeSortHeader: (sorter: Parameters<NonNullable<TableProps<RecordRow>['onChange']>>[2]) => void;
  total: number;
  pageIndex?: number | undefined;
  changePage: (page: number) => void;
};

function PorTalTable(props: Props) {
  const { pageSize = 10 } = props;
  const { type, clickRow, noShowCheck } = props;
  const [listCell, setList] = useState<RecordRow[]>([]);
  const [columnsCell, setColumns] = useState<Column[]>([]);

  useEffect(() => {
    setList(props.list || []);
    setColumns(props.columns || []);
  }, [props.list, props.columns]);

  return (
    <Wrap>
      <ConfigProvider renderEmpty={customizeRenderEmpty}>
        <Table<RecordRow>
          rowSelection={(
            noShowCheck
              ? null
              : {
                  selectedRowKeys: props.selectedIds,
                  onChange: selectedIds => {
                    props.setSelectedIds(selectedIds);
                  },
                  fixed: true,
                }
          ) as NonNullable<TableProps<RecordRow>['rowSelection']>}
          columns={columnsCell.map((o, i) => {
            return {
              width: 120,
              ...o,
              key: i,
              dataIndex: o.id!,
              title: o.name,
              wordWrap: 'break-word',
              wordBreak: 'break-word',
            };
          })}
          sticky
          loading={props.loading!}
          dataSource={listCell}
          bordered
          size="small"
          locale={{ emptyText: _l('暂无数据') }}
          rowKey={record => record.rowid!}
          pagination={false}
          scroll={{
            x: props.width - 1,
          }}
          showSorterTooltip={false}
          onChange={(_pagination, _filters, sorter) => {
            props.handleChangeSortHeader(sorter);
          }}
          onRow={data => {
            return {
              onClick: event => {
                if ((event.target as HTMLElement).className.indexOf('checkbox') >= 0) {
                  return;
                }

                clickRow &&
                  clickRow(
                    columnsCell.map(item => {
                      return { ...item, value: data[item.controlId!] };
                    }),
                    data.rowid,
                  );
              },
            };
          }}
        />
      </ConfigProvider>
      {type !== 2 && //角色不分页
        props.total > pageSize && (
          <Pagination
            showSizeChanger={false}
            pageSize={pageSize}
            total={props.total}
            current={props.pageIndex!}
            onChange={data => {
              props.changePage(data);
            }}
          />
        )}
    </Wrap>
  );
}

export default PorTalTable;
