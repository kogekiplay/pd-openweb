import { Component } from 'react';
import cx from 'classnames';
import FileList from 'src/components/comment/FileList';
import { CalendarCommentList } from '../components';

interface CalendarCommentsProps {
  [key: string]: any;
  calendar?: any;
  listRef?: any;
}

interface CalendarCommentsState {
  [key: string]: any;
  activeTab: string;
}

export default class CalendarComments extends Component<CalendarCommentsProps, CalendarCommentsState> {
  declare commentList: { updatePageIndex(reset: boolean): void };
  declare tab: HTMLUListElement | null | undefined;

  constructor(props: CalendarComments['props']) {
    super(props);
    this.state = {
      activeTab: 'topic',
    };
  }

  override componentDidMount() {
    const $tab = $(this.tab!);
    const $bottomLine = $tab.find('.bottomLine');
    $tab.find('li').hover(
      function (this: HTMLElement) {
        $bottomLine.css('left', $(this).index() * 90 + 25);
      },
      function () {
        $bottomLine.css('left', $tab.find('li.active').index() * 90 + 25);
      },
    );
  }

  override render() {
    const { ...others } = this.props;
    const { id, recurTime } = this.props.calendar;
    const sourceId = recurTime ? `${id}|${recurTime}` : id;
    const sourceType = FileList.TYPES.CALENDAR;
    const fileListProps = {
      sourceId,
      sourceType,
      appId: '42c96ef1-3ab6-4269-9824-e21436f34a38',
    };
    return (
      <div className="calendarComments">
        {this.renderTabList()}
        <div className="commentsContainer">
          {this.state.activeTab === 'topic' ? (
            <CalendarCommentList {...others} ref={this.listRef} />
          ) : (
            <FileList {...fileListProps} />
          )}
        </div>
      </div>
    );
  }

  handleTabClick(item: any) {
    if (item.id === 'topic' && this.state.activeTab === 'topic') {
      this.commentList.updatePageIndex(true);
    }

    this.setState({
      activeTab: item.id,
    });
  }

  listRef = (ref: any) => {
    this.props.listRef(ref);
    this.commentList = ref;
  };

  renderTabList() {
    const { activeTab } = this.state;
    const listData = [
      { id: 'topic', value: _l('讨论') },
      { id: 'file', value: _l('文件') },
    ];
    return (
      <ul
        className="calendarTabList clearfix"
        ref={elem => {
          this.tab = elem;
        }}
      >
        {listData.map(item => (
          <li
            key={item.id}
            onClick={this.handleTabClick.bind(this, item)}
            className={cx('calendarTab', { 'colorPrimary active': item.id === activeTab })}
          >
            {item.value}
          </li>
        ))}
        <i className="bottomLine bgColorPrimary" />
      </ul>
    );
  }
}
