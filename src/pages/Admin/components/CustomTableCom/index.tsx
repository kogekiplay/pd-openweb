import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon, LoadDiv, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import PaginationWrap from 'src/pages/Admin/components/PaginationWrap';
import './index.less';

type TableRow = Record<string, ApiPayload>;
interface TableColumn {
  dataIndex: string;
  title?: React.ReactNode;
  explain?: React.ReactNode;
  sorter?: boolean | undefined;
  className?: string | undefined;
  render?: ((row: TableRow) => React.ReactNode) | undefined;
}
interface SorterInfo {
  order?: string | undefined;
  sortFiled?: string | undefined;
}

export default class CustomTableCom extends Component<any, any> {
  declare props: Readonly<
    {
      dataSource?: TableRow[] | undefined;
      columns?: TableColumn[] | undefined;
      defaultSorter?: SorterInfo | undefined;
      dealSorter: (sorter: ApiPayload) => void;
      pageSize?: number | undefined;
      changePage: (page: number) => void;
    } & Record<string, ApiPayload>
  >;
  declare state: Readonly<{ dataSource?: TableRow[] | undefined; sorterInfo: SorterInfo } & Record<string, ApiPayload>>;

  constructor(props: CustomTableCom['props']) {
    super(props);
    this.state = {
      dataSource: props.dataSource,
      sorterInfo: props.defaultSorter || {},
    };
  }

  override componentDidUpdate(prevProps: CustomTableCom['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!_.isEqual(prevProps.dataSource, this.props.dataSource)) {
        this.setState({
          dataSource: this.props.dataSource,
        });
      }
    }
  }

  renderEmpty = () => {
    const { emptyInfo = {} } = this.props;
    const { emptyIcon, emptyContent, emptyDescription = '' } = emptyInfo;
    return (
      <div className="emptyWrap flex flexColumn">
        <div className="iconWrap">
          <Icon icon={emptyIcon || 'draft-box'} />
        </div>
        <div className="emptyExplain">{emptyContent || _l('无数据')}</div>
        <div className="textSecondary">{emptyDescription}</div>
      </div>
    );
  };

  clickSorter = (item: TableColumn) => {
    const { sorterInfo = {} } = this.state;
    if (!item.sorter) return;
    this.setState(
      {
        sorterInfo: {
          order: sorterInfo.sortFiled === item.dataIndex && sorterInfo.order === 'desc' ? 'asc' : 'desc',
          sortFiled: item.dataIndex,
        },
      },
      () => {
        this.props.dealSorter(this.state.sorterInfo);
      },
    );
  };

  override render() {
    const { columns = [], loading, total, pageIndex, className } = this.props;
    let { dataSource = [], sorterInfo = {} } = this.state;
    return (
      <div className={cx('tableWrap flexColumn overflowHidden', className)}>
        <div className="tableHeader flexRow">
          {columns.map((item, index) => {
            return (
              <div key={index} className={`${item.className} flexRow alignItemsCenter`}>
                <div
                  className={cx({
                    hoverColorPrimary: item.sorter,
                    pointer: item.sorter,
                    mRight12: !item.explain,
                    mRight0: !!item.explain,
                  })}
                  style={{ zIndex: 1 }}
                  onClick={() => {
                    if (!item.sorter) return;
                    this.clickSorter(item);
                  }}
                >
                  {item.title}
                </div>
                {!!item.explain && (
                  <Tooltip title={item.explain} placement="bottom">
                    <Icon icon="info" className="Font16 textTertiary mLeft3 mRight12 hover_f3" />
                  </Tooltip>
                )}
                {item.sorter && (
                  <div className="flexColumn sorter Hand" onClick={() => this.clickSorter(item)}>
                    <Icon
                      icon="arrow-up"
                      className={cx({
                        colorPrimary: sorterInfo.order === 'asc' && sorterInfo.sortFiled === item.dataIndex,
                      })}
                    />
                    <Icon
                      icon="arrow-down"
                      className={cx({
                        colorPrimary: sorterInfo.order === 'desc' && sorterInfo.sortFiled === item.dataIndex,
                      })}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="tableContent flex mHeight0">
          {loading ? (
            <LoadDiv className="top20" />
          ) : _.isEmpty(dataSource) ? (
            this.renderEmpty()
          ) : (
            <ScrollView className="h100">
              {dataSource.map((item, index) => {
                return (
                  <div key={index} className="row flexRow alignItemsCenter">
                    {columns.map((it, index) => {
                      if (it.render) {
                        return (
                          <div key={index} className={it.className}>
                            {it.render(item)}
                          </div>
                        );
                      } else {
                        return (
                          <div key={index} className={it.className}>
                            {item[it.dataIndex]}
                          </div>
                        );
                      }
                    })}
                  </div>
                );
              })}
            </ScrollView>
          )}
        </div>
        <PaginationWrap
          total={total}
          pageIndex={pageIndex}
          pageSize={this.props.pageSize || 50}
          onChange={this.props.changePage}
        />
      </div>
    );
  }
}
CustomTableCom.propTypes = {
  loading: PropTypes.bool,
  columns: PropTypes.array,
  dataSource: PropTypes.array,
  dealSorter: PropTypes.func,
  defaultSorter: PropTypes.object,
};
