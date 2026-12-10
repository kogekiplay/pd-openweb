import React from 'react';
import { connect } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Dropdown, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import DateFilter from 'src/components/DateFilter';
import type { RootState } from 'src/redux/types';
import { setCaretPosition } from 'src/utils/common';
import postEnum from '../../../constants/postEnum';
import { changeFontSize, changeListType, changeSearchKeywords, filter } from '../../../redux/postActions';
import { Tab, Tabs } from '../../common/tabs/tabs';
import './postFilter.css';

/**
 * 首页动态列表的头部筛选器
 */
class HomePostFilter extends React.Component<any, any> {
  declare startDate: string | undefined;
  declare endDate: string | undefined;
  declare searchInput: HTMLInputElement | null | undefined;

  static override propTypes = {
    dispatch: PropTypes.func,
    fontSize: PropTypes.number,
    searchKeywords: PropTypes.string,
    title: PropTypes.string,
    options: PropTypes.shape({
      postType: PropTypes.number,
      listType: PropTypes.string,
      projectId: PropTypes.string,
      groupId: PropTypes.string,
      accountId: PropTypes.string,
      startDate: PropTypes.string,
      endDate: PropTypes.string,
    }),
  };

  override state = {
    isSearchInputExpand: !_.isNull(this.props['searchKeywords']),
  };

  _isMounted = false;

  override componentDidMount() {
    this._isMounted = true;
    this.postType = this.props['options'].postType;
    if (this.state.isSearchInputExpand) {
      const searchInput = this.searchInput;
      setCaretPosition(searchInput, searchInput!.value.length);
    }
  }

  override componentDidUpdate() {
    if (this.searchInput && this.props['searchKeywords'] !== this.searchInput.value) {
      this.searchInput.value = this.props['searchKeywords'];
    }
  }

  setFontSize = (step: number) => {
    const fontSize = this.props['fontSize'] + step;
    this.props['dispatch'](changeFontSize(fontSize));
  };

  handleGroupMenuChange = (state: { groupMenuVisibility: ApiPayload; }) => {
    if (_.isBoolean(state.groupMenuVisibility)) {
      this.setState({ groupMenuVisibility: state.groupMenuVisibility });
    }
  };

  postType: number | undefined = undefined;

  handleSelectMy = () => {
    this.props['dispatch'](changeListType({ listType: postEnum.LIST_TYPE.user, accountId: md.global.Account.accountId }));
  };

  handleSelectIReply = () => {
    this.props['dispatch'](
      changeListType({ listType: postEnum.LIST_TYPE.ireply, accountId: md.global.Account.accountId }),
    );
  };

  focusSearchInput = () => {
    this.setState({ isSearchInputExpand: true });
    this.searchInput!.focus();
  };

  blurSearchInput = (evt: React.FocusEvent<HTMLInputElement, Element>) => {
    if (!evt.target.value) {
      this.setState({ isSearchInputExpand: false });
    }
  };

  keyupSearchInput = (evt: React.KeyboardEvent<HTMLInputElement>) => {
    if (evt.which === 13) {
      this.searchPost();
    }
  };

  changeSearchKeywords = (e: React.ChangeEvent<HTMLInputElement, HTMLInputElement>) => {
    this.props['dispatch'](changeSearchKeywords(e.target.value));
  };

  searchPost = () => {
    const searchInput = this.searchInput;

    if (!searchInput) {
      return;
    }

    const keywords = searchInput.value;
    this.props['dispatch'](
      filter({
        keywords: keywords || null,
        postType: this.postType,
        startDate: this.startDate,
        endDate: this.endDate,
      }),
    );
  };

  override render() {
    const allowDecreaseFontSize = (md.cheat && md.cheat['unlimitFontSize']) || this.props['fontSize'] > 12;
    const allowIncreaseFontSize = (md.cheat && md.cheat['unlimitFontSize']) || this.props['fontSize'] < 14;
    const postTypes = [
      { text: _l('全部动态'), value: -1 },
      { text: _l('链接动态'), value: 1 },
      { text: _l('图片动态'), value: 2 },
      { text: _l('文档动态'), value: 3 },
      { text: _l('投票动态'), value: 7 },
      { text: _l('问答动态'), value: 4 },
    ];

    const typeSelect = (
      <div className={cx('mRight5 InlineBlock', { hide: this.props['options'].listType === postEnum.LIST_TYPE.ireply })}>
        <Dropdown
          className="Font12"
          menuStyle={{ minWidth: 180 }}
          data={postTypes}
          value={this.props['options'].postType}
          isAppendToBody
          onChange={value => {
            this.postType = parseInt(value, 10);
            this.searchPost();
          }}
        />
      </div>
    );

    let left, typeSelectAtLeft;

    if (this.props['options'].accountId !== md.global.Account.accountId) {
      // 群组或个人首页
      left = <div className="left postListTitle">{this.props['title'] || _l('动态墙')}</div>;
    } else if (this.props['options'].accountId) {
      // 我的主页
      left = (
        <div className="left listTypeFilter">
          <Tabs>
            <Tab focused={this.props['options'].listType === postEnum.LIST_TYPE.user} onClick={this.handleSelectMy}>
              <span className="tabItemContent">{_l('我发布的')}</span>
            </Tab>
            <Tab focused={this.props['options'].listType === postEnum.LIST_TYPE.ireply} onClick={this.handleSelectIReply}>
              <span className="tabItemContent">{_l('我回复的')}</span>
            </Tab>
          </Tabs>
        </div>
      );
    } else {
      typeSelectAtLeft = true;
      left = (
        <div className="left postListTitle">
          {this.props['options'].listType === postEnum.LIST_TYPE.ireply ? _l('我回复的') : typeSelect}
        </div>
      );
    }

    return (
      <div className="postHeader homePostFilter clearfix">
        {left}
        <div className="searchFilter Right mRight15">
          <div className="InlineBlock">
            <a
              className={cx('fontAdd', { textDisabled: !allowDecreaseFontSize })}
              onClick={allowDecreaseFontSize ? () => this.setFontSize(-1) : undefined}
            >
              A-
            </a>
            <a
              className={cx('fontAdd', { textDisabled: !allowIncreaseFontSize })}
              onClick={allowIncreaseFontSize ? () => this.setFontSize(1) : undefined}
            >
              A+
            </a>
          </div>
          <Tooltip title={_l('搜索动态')}>
            <div className="mLeft10 InlineBlock searchFilterKeyword">
              <input
                name="postListHeadPostFilter"
                autoComplete="off"
                ref={searchInput => {
                  this.searchInput = searchInput;
                }}
                placeholder={_l('回车搜索')}
                defaultValue={this.props['searchKeywords']}
                className={cx({ expand: this.state.isSearchInputExpand })}
                onBlur={this.blurSearchInput}
                onKeyUp={this.keyupSearchInput}
                onChange={this.changeSearchKeywords}
              />
              <Icon icon="search" className="Font16 textTertiary" onClick={this.focusSearchInput} />
            </div>
          </Tooltip>
          <DateFilter
            popupContainer={document.querySelector('.feedAppScrollContent')}
            onChange={(startDate: { format: (arg0: string) => ApiPayload; }, endDate: { format: (arg0: string) => ApiPayload; }) => {
              _.assign(this, {
                startDate: startDate ? startDate.format('YYYY-MM-DD') : null,
                endDate: endDate ? endDate.format('YYYY-MM-DD') : null,
              });
              this.searchPost();
            }}
          >
            <Tooltip
              title={
                this.props['options'].startDate
                  ? this.props['options'].startDate + ' 至 ' + this.props['options'].endDate
                  : _l('通过时间筛选')
              }
            >
              <div
                className={cx('mLeft10 InlineBlock Hand', {
                  hide: this.props['options'].listType === postEnum.LIST_TYPE.ireply,
                })}
              >
                <Icon
                  icon="calander"
                  className={cx('Font16', this.props['options'].startDate ? 'colorPrimary' : 'textTertiary')}
                />
              </div>
            </Tooltip>
          </DateFilter>
        </div>
        <div className="selectContainer Right">{!typeSelectAtLeft && typeSelect}</div>
      </div>
    );
  }
}

export default connect((state: RootState) => state.post)(HomePostFilter);
