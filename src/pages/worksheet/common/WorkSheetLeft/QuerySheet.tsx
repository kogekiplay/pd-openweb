import { Component } from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import ClickAway from 'ming-ui/components/ClickAway';
import LoadDiv from 'ming-ui/components/LoadDiv';
import sheetAjax from 'src/api/worksheet';
import WorkSheetItem from './WorkSheetItem';

type SearchGroup = { projectId?: string; name?: string; worksheets: { name: string; count: number }[] };
interface QueryState {
  workSheetList: SearchGroup[];
  keyWords: string;
  isLoading: boolean;
  listVisible: boolean;
}

const ClickAwayable = ClickAway;
export default class QuerySheet extends Component<{ sheetActions?: object }, QueryState> {
  declare searchSheet: _.DebouncedFunc<() => void>;
  private searchRequestId = 0;

  static override propTypes = {
    sheetActions: PropTypes.object,
  };
  constructor(props: { sheetActions?: object }) {
    super(props);
    this.state = {
      keyWords: '',
      workSheetList: [],
      isLoading: false,
      listVisible: false,
    };
    this.searchSheet = _.debounce(this.getSearchData, 500);
  }
  hideSearchList = () => {
    this.setState({ listVisible: false });
  };
  renderSheetList() {
    const { workSheetList } = this.state;
    return workSheetList.map(
      (project, i) =>
        project.worksheets.length > 0 && (
          <div className="projectSheetList" key={i}>
            <div className="title textDisabled"> {project.projectId ? project.name : _l('个人')} </div>
            {project.worksheets.map((sheet, index: number) => (
              <WorkSheetItem
                className="hoverBgColorPrimaryDark"
                showRight={false}
                key={index}
                sheetInfo={sheet}
                name={sheet.name}
                count={sheet.count}
                sheetActions={this.props['sheetActions']}
                hideSearchList={this.hideSearchList}
              />
            ))}
          </div>
        ),
    );
  }
  override componentWillUnmount() {
    this.searchRequestId++;
    this.searchSheet.cancel();
  }

  getSearchData = (showListWhileLoading = true) => {
    const requestId = ++this.searchRequestId;
    const { keyWords } = this.state;
    this.setState<'listVisible' | 'isLoading'>((showListWhileLoading ? { listVisible: !!keyWords, isLoading: true } : { isLoading: true }) as Pick<QueryState, 'listVisible' | 'isLoading'>);
    sheetAjax.getWorksheets({ keyWords }).then((data: SearchGroup[]) => {
      if (requestId !== this.searchRequestId) return;

      this.setState({
        listVisible: !!keyWords,
        workSheetList: data,
        isLoading: false,
      });
    });
  };
  override render() {
    const { workSheetList, isLoading, listVisible } = this.state;
    return (
      <div className="querySheet Relative">
        <div className="search borderSecondary">
          <i className="icon icon-search pointer textSecondary" onClick={() => this.getSearchData(false)} />
          <input
            name="workSheetLeftQuerySheet"
            autoComplete="off"
            className="ming Input textPrimary flex"
            placeholder={_l('搜索工作表')}
            value={this.state['keyWords']}
            onChange={event => {
              this.searchRequestId++;
              this.setState({
                keyWords: event.target.value,
                isLoading: true,
              });
            }}
            onFocus={() => {
              $('.worksheet .workSheetLeft .querySheet .search')
                .removeClass('borderSecondary')
                .addClass('borderColorPrimary');
            }}
            onBlur={() => {
              $('.worksheet .workSheetLeft .querySheet .search')
                .removeClass('borderColorPrimary')
                .addClass('borderSecondary');
            }}
            onKeyUp={() => {
              this.setState({ isLoading: true });
              this.searchSheet();
            }}
          />
          {this.state['keyWords'] && (
            <span
              className="clean Right LineHeight36 pointer"
              onClick={() => {
                this.searchRequestId++;
                this.searchSheet.cancel();
                this.setState({ listVisible: false, keyWords: '' });
              }}
            >
              <Icon icon="cancel textTertiary Font14" />
            </span>
          )}
        </div>
        {listVisible && (
          <ClickAwayable
            className="searchList"
            onClickAwayExceptions={['.querySheet input']}
            onClickAway={() => {
              this.setState({
                listVisible: false,
              });
            }}
          >
            {isLoading && <LoadDiv className="mTop12 mBottom12" />}
            {!isLoading &&
              (workSheetList.filter(item => item.worksheets.length > 0).length > 0 ? (
                <div className="sheetList">{this.renderSheetList()}</div>
              ) : (
                <div className="empty textTertiary">{_l('无匹配的工作表')}</div>
              ))}
          </ClickAwayable>
        )}
      </div>
    );
  }
}
