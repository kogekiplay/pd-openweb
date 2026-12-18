interface SearchProps {
  updateFilters: (filters: Parameters<typeof actions.updateFilters>[0], view?: Parameters<typeof actions.updateFilters>[1]) => void;
  changePageIndex: typeof actions.changePageIndex;
  [key: string]: any;
}
import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { conditionAdapter, formatQuickFilter } from 'mobile/RecordList/QuickFilter/utils';
import * as actions from 'mobile/RecordList/redux/actions';
import {
  normalizeFuzzySpecCondition,
  parseFuzzySpecValues,
} from 'src/pages/worksheet/common/Sheet/QuickFilter/fuzzySpec';
import { FILTER_CONDITION_TYPE } from 'src/pages/worksheet/common/WorkSheetFilter/enum';
import type { RootState } from 'src/redux/types';
import { validate } from './utils';
import './index.less';

const SearchRowsWrapper = styled.div`
  background-color: var(--color-background-primary);
  border-radius: var(--radius-pill);
  padding: 2px 3px 2px 10px;
  input {
    height: 36px;
  }
  .cuttingLine {
    height: 16px;
    width: 1px;
    margin: 0 var(--space-3) 0 10px;
    background-color: var(--color-text-disabled);
  }
  .mobileQuickFilterTrigger {
    max-width: 35%;
  }
  form {
    padding: 0 5px;
  }
  .clearIconBtn {
    width: 36px;
    height: 36px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .caseSensitive {
    position: relative;
    width: 32px;
    height: 32px;
    background: var(--color-background-secondary);
    text-align: center;
    border-radius: var(--radius-circle);
    &::after {
      content: '';
      position: absolute;
      top: -4px;
      right: -4px;
      bottom: -4px;
      left: -4px;
    }
  }
`;

const Mask = styled.div`
  width: 100%;
  height: 100%;
  background: var(--color-background-overlay-light);
  position: fixed;
  top: 0;
  left: 0;
`;

export interface SearchState {
  visible: boolean;
  filterIndex: number;
}

class Search extends Component<SearchProps, SearchState> {
  constructor(props: SearchProps) {
    super(props);
    this.state = {
      visible: false,
      filterIndex: 0,
    };
  }
  override componentWillUnmount() {
    this.props.updateFilters({ keyWords: '', quickFilterKeyWords: '', requestParams: {} });
  }
  handleVisibleChange = () => {
    const { visible } = this.state;
    this.setState({
      visible: !visible,
    });
  };
  handleSearch = () => {
    const { filterIndex } = this.state;
    const { filters, textFilters, updateQuickFilter } = this.props;

    if (textFilters.length) {
      // 快速搜索
      const filter = textFilters[filterIndex];
      const condition = {
        ...filter,
        filterType: filter.filterType || FILTER_CONDITION_TYPE.LIKE,
        spliceType: filter.spliceType || 1,
      };
      const searchCondition =
        condition.filterType === FILTER_CONDITION_TYPE.LIKE && parseFuzzySpecValues(filters.quickFilterKeyWords || '')
          ? normalizeFuzzySpecCondition({ ...condition, dataType: filter.dataType || filter.control?.type }, [
              filters.quickFilterKeyWords.trim(),
            ])
          : { ...condition, values: filters.quickFilterKeyWords.split(' ') };
      const quickFilter = [searchCondition].filter(validate).map(conditionAdapter);
      updateQuickFilter(formatQuickFilter(quickFilter));
    } else {
      // 普通搜索
      this.props.changePageIndex(1);
    }
  };
  renderPopup() {
    const { filterIndex } = this.state;
    const { textFilters } = this.props;
    return (
      <Fragment>
        <Mask onClick={this.handleVisibleChange}></Mask>
        <div style={{ width: document.body.clientWidth }} className="pLeft10 pRight10">
          <div className="bgPrimary card pLeft15 pRight15 pTop10 pBottom10">
            {textFilters.map((item: { control: { controlId?: string; controlName?: string }; [key: string]: any }, index: number) => (
              <div
                key={item.control.controlId}
                style={{ color: index === filterIndex ? 'var(--color-primary-text)' : (null as unknown as undefined) }}
                className="pTop5 pBottom5 Font14 ellipsis"
                onClick={() => {
                  this.setState({
                    filterIndex: index,
                    visible: false,
                  });
                }}
              >
                {item.control.controlName}
              </div>
            ))}
          </div>
        </div>
      </Fragment>
    );
  }
  override render() {
    const { filterIndex } = this.state;
    const { updateFilters, updateQuickFilter, filters, sheetView, textFilters, viewType, base, inputPlaceholder } =
      this.props;
    const searchValue = textFilters.length ? filters.quickFilterKeyWords : filters.keyWords;
    const { ignorecase } = filters.requestParams || {};
    return (
      <SearchRowsWrapper className="search flex flexRow valignWrapper">
        {!_.isEmpty(textFilters) && (
          <Trigger
            // 原来这里写的是 placement="bottom"（正确名是 popupPlacement），
            // rc-trigger 不认。而且下面已经显式给了 popupAlign，
            // popupPlacement 在有 popupAlign 时也不起作用，所以是双重无效。
            action={['click']}
            popupClassName="moibleFilterPopup"
            popupVisible={this.state.visible}
            onPopupVisibleChange={this.handleVisibleChange}
            popup={this.renderPopup()}
            popupAlign={{
              points: ['tl', 'bl'],
              offset: [-20, 10],
            }}
          >
            <div className="flexRow valignWrapper mobileQuickFilterTrigger">
              <span className="Font14 mLeft5 mRight5 ellipsis">
                {textFilters[filterIndex] && textFilters[filterIndex].control.controlName}
              </span>
              <Icon className="Font12 textSecondary" icon="arrow-down" />
              <div className="cuttingLine"></div>
            </div>
          </Trigger>
        )}
        <div className="flexRow valignWrapper flex">
          <Icon icon="h5_search" className="textTertiary Font17" />
          <form
            action="#"
            className="flex"
            onSubmit={e => {
              e.preventDefault();
            }}
          >
            <input
              name="quickFilterSearch"
              autoComplete="off"
              type="search"
              className="pAll0 Border0 w100"
              placeholder={
                inputPlaceholder
                  ? inputPlaceholder
                  : _.includes([1, 7], viewType)
                    ? _l('搜索')
                    : _l('搜索共%0条', sheetView.count)
              }
              value={searchValue}
              onChange={e => {
                const { value } = e.target;

                if (textFilters.length) {
                  updateFilters({ quickFilterKeyWords: value });
                } else {
                  updateFilters({ keyWords: value });
                  if (_.isEmpty(value)) {
                    this.handleSearch();
                  }
                }
              }}
              onKeyDown={event => {
                if (event.which === 13) {
                  this.handleSearch();
                }
              }}
            />
          </form>

          {searchValue && (
            <Icon
              className="textDisabled Font16 clearIconBtn"
              icon="workflow_cancel"
              onClick={() => {
                if (textFilters.length) {
                  updateFilters({ quickFilterKeyWords: '' });
                  updateQuickFilter([]);
                } else {
                  updateFilters({ keyWords: '' });
                  this.props.changePageIndex(1);
                }
              }}
            />
          )}
          {base.type !== 'single' && (
            <div
              className="caseSensitive"
              onClick={() => {
                const newIgnorecase = ignorecase === '0' ? '1' : '0';
                updateFilters({ requestParams: { ignorecase: newIgnorecase } });
                if (newIgnorecase === '0') {
                  alert(_l('已开启区分大小写'));
                }

                this.handleSearch();
              }}
            >
              <Icon
                icon="case"
                className={cx('LineHeight32 Font24', {
                  textSecondary: !ignorecase || ignorecase === '1',
                  colorPrimary: ignorecase === '0',
                })}
              />
            </div>
          )}
        </div>
      </SearchRowsWrapper>
    );
  }
}

export default connect(
  (state: RootState) => ({
    filters: state.mobile.filters,
    sheetView: state.mobile.sheetView,
    base: state.mobile.base,
  }),
  dispatch =>
    bindActionCreators(
      _.pick(actions, ['updateFilters', 'resetSheetView', 'changePageIndex', 'updateQuickFilter']),
      dispatch,
    ),
)(Search);
