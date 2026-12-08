import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import PropTypes from 'prop-types';
import filterXss from 'xss';
import { Icon, LoadDiv, PreferenceTime, ScrollView } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import { completeAdminLogLinks } from '../../utils';

const PAGE_SIZE = 30;

type Log = { type: number; message: string; createTime: string };
type Props = { worksheetId?: string | undefined; rowId?: string | undefined; disableScroll?: boolean | undefined };
type State = { loading: boolean; loadouted: boolean; pageIndex: number; discussList: Log[] };

export default class Discuss extends Component<Props, State> {
  declare scrollView: HTMLDivElement | null | undefined;
  declare $scrollCon: HTMLElement | undefined;

  static override propTypes = {
    worksheetId: PropTypes.string,
    rowId: PropTypes.string,
    disableScroll: PropTypes.bool,
  };

  constructor(props: Props) {
    super(props);
    this.state = {
      loadouted: false,
      loading: true,
      discussList: [],
      pageIndex: 1,
    };
  }

  override componentDidMount() {
    const { disableScroll } = this.props;
    this.loadLog(_.pick(this.props, ['worksheetId', 'rowId']));
    if (this.scrollView && disableScroll) {
      this.$scrollCon = $(this.scrollView).closest('.rightContentScroll')[0];
      if (this.$scrollCon) {
        this.$scrollCon.addEventListener('scroll', this.handleScroll);
      }
    }
  }

  override componentDidUpdate(prevProps: Props) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props['worksheetId'] !== prevProps.worksheetId || this.props['rowId'] !== prevProps.rowId) {
        this.loadLog({ ..._.pick(this.props, ['worksheetId', 'rowId']), pageIndex: 1 });
      }
    }
  }

  override componentWillUnmount() {
    if (this.$scrollCon) {
      this.$scrollCon.removeEventListener('scroll', this.handleScroll);
    }
  }

  loadLog(args: Pick<Props, 'worksheetId' | 'rowId'> & { pageSize?: number; pageIndex?: number }) {
    const { worksheetId, rowId, pageSize = PAGE_SIZE, pageIndex = 1 } = args;
    let { discussList } = this.state;
    this.setState({
      loading: true,
    });
    if (pageIndex === 1) {
      discussList = [];
    }

    sheetAjax
      .getLogs({
        worksheetId,
        rowId,
        pageSize,
        pageIndex,
      })
      .then((data: Log[]) => {
        const newState: Pick<State, 'loading' | 'loadouted'> & Partial<State> = {
          loading: false,
          loadouted: data.length < PAGE_SIZE,
        };

        if (data.length) {
          newState.pageIndex = pageIndex;
          newState.discussList = discussList.concat(data);
        }

        this.setState(newState as State);
      });
  }

  handleScroll = () => {
    const { loading, loadouted, pageIndex, discussList } = this.state;

    if (!loading && !loadouted && discussList.length >= PAGE_SIZE) {
      this.setState({ pageIndex: pageIndex + 1 });
      this.loadLog({ pageIndex: pageIndex + 1, ..._.pick(this.props, ['worksheetId', 'rowId']) });
    }
  };

  override render() {
    const { disableScroll } = this.props;
    const { loading, discussList, pageIndex } = this.state;
    const children = (
      <div className="logBox">
        {discussList.map((item, index: number) => {
          return (
            <div className="logItem" key={index}>
              <Icon icon={[undefined, 'plus', 'edit', 'trash', 'restart', 'download', 'reply'][item.type]} />
              <span
                className="logContent"
                dangerouslySetInnerHTML={{ __html: filterXss(completeAdminLogLinks(item.message)) }}
              />
              <span className="logTime">
                <PreferenceTime value={item.createTime} className="Normal Hand hoverColorPrimary logTimeTip" />
              </span>
            </div>
          );
        })}
      </div>
    );

    return disableScroll || (loading && pageIndex === 1) ? (
      <div
        className="logScroll flex overflowHidden"
        ref={scrollView => {
          this.scrollView = scrollView;
        }}
      >
        {children}
        {loading && <LoadDiv className="mBottom20" />}
      </div>
    ) : (
      <ScrollView className="logScroll h100" onScrollEnd={this.handleScroll}>
        {children}
        {loading && <LoadDiv className="mBottom20" />}
      </ScrollView>
    );
  }
}
