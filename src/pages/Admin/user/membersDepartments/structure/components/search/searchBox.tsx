import { Component } from 'react';
import { connect } from 'react-redux';
import { debounce } from 'lodash';
import { Icon } from 'ming-ui';
import { updateCursor, updateSelectedAccountIds, updateType, updateTypeCursor } from '../../actions/current';
import { expandedKeysUpdate, getFullTree, loadAllUsers, loadDepartments } from '../../actions/entities';
import { clearSearchKeywords, fetchSearchResult, getCustomList } from '../../actions/search';
import Result from './searchResult';

export interface SearchBoxState {
  showResult: boolean;
  searchValue: string | undefined;
}

class SearchBox extends Component<any, SearchBoxState> {
  declare input: HTMLInputElement | null | undefined;
  declare box: HTMLDivElement | null | undefined;

  constructor(props: Record<string, ApiPayload>) {
    super(props);
    this.handleFocus = this.handleFocus.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.handleClear = this.handleClear.bind(this);
    this.state = {
      showResult: false,
      searchValue: '',
    };
  }

  scheduleSearch = debounce((value: string) => {
    const { dispatch } = this.props;
    dispatch(fetchSearchResult(value));
    this.setState({ showResult: true });
  }, 600);

  override componentDidUpdate(prevProps: Readonly<typeof this.props>) {
    if (prevProps['projectId'] !== this.props['projectId']) {
      this.scheduleSearch.cancel();
      this.setState({ searchValue: '', showResult: false });
      if (this.input) this.input.value = '';
    }
  }

  override componentWillUnmount() {
    this.scheduleSearch.cancel();
    this.props['dispatch'](clearSearchKeywords());
  }

  handleClear = () => {
    const { dispatch, projectId } = this.props;
    this.scheduleSearch.cancel();
    dispatch(clearSearchKeywords());
    this.setState(
      {
        showResult: false,
        searchValue: '',
      },
      () => {
        if (projectId !== this.props['projectId'] || this.state.searchValue) return;
        dispatch(loadAllUsers(projectId, 1));
        dispatch(expandedKeysUpdate([]));
        const afterRequest = () => {
          if (projectId === this.props['projectId'] && !this.state.searchValue) {
            dispatch({ type: 'UPDATE_SEARCH_VALUYE', data: '' });
          }
        };

        dispatch(loadDepartments('', 1, afterRequest));
        this.handleReset();
        if (this.input) this.input.value = '';
      },
    );
  };

  handleFocus() {
    $(this.box!).addClass('borderColorPrimary').removeClass('borderSecondary');
    this.handleReset();
    const { result: { departments = [], users = [] } = {} } = this.props;

    if (departments.length || users.length) {
      this.setState({ showResult: true });
    }
  }

  handleReset() {
    const { dispatch, departmentId, projectId } = this.props;

    if (departmentId) {
      dispatch(updateType(0)); //设置当前部门/职位tab
      dispatch(updateCursor('')); //设置当前选中部门
      dispatch(updateTypeCursor(0)); //全公司0/未分配1/未审核2/待激活3
      dispatch(loadAllUsers(projectId, 1));
    }
  }

  handleBlur() {
    $(this.box!).addClass('borderSecondary').removeClass('borderColorPrimary');
  }

  renderResult = () => {
    const { result, keywords, isSearching = true, dispatch } = this.props;

    if (!this.state.showResult) {
      return '';
    }

    return (
      <Result
        onClickAway={() => {
          this.setState({ showResult: false });
        }}
        onClickAwayExceptions={['.searchInput']}
        isSearching={isSearching}
        showResult={this.state.showResult}
        data={result}
        keywords={keywords}
        onUserClick={(accountId: string) => {
          this.scheduleSearch.cancel();
          dispatch(clearSearchKeywords());
          this.setState(
            {
              showResult: false,
            },
            () => {
              dispatch(getCustomList([accountId]));
              dispatch(updateTypeCursor(0));
              dispatch(updateType(0));
              dispatch(updateSelectedAccountIds([]));
            },
          );
        }}
        onDepartmentClick={({ id: departmentId, name }: { name?: string; [key: string]: any }) => {
          this.scheduleSearch.cancel();
          dispatch(clearSearchKeywords());
          this.input!.value = name!;
          this.setState(
            {
              showResult: false,
              searchValue: name,
            },
            () => {
              dispatch(
                getFullTree({ departmentId, parentId: '', searchValue: name } as Parameters<typeof getFullTree>[0]),
              );
            },
          );
        }}
      />
    );
  };

  override render() {
    const { searchValue } = this.state;
    let clearBtn =
      searchValue !== '' ? (
        <Icon
          icon="cancel"
          className="Font14 textPlaceholder Hand Absolute"
          style={{
            top: '8px',
            right: '8px',
          }}
          onClick={this.handleClear}
        />
      ) : null;
    return (
      <div className="searchContainer Relative" ref={box => { this.box = box; }}>
        <Icon icon="search" className="btnSearch textSecondary" title={_l('搜索')} />
        <input
          name="searchSearchBox"
          autoComplete="off"
          defaultValue={searchValue}
          ref={input => { this.input = input; }}
          onChange={e => {
            const value = e.target.value;
            if (!value) {
              this.handleClear();
              return;
            }
            this.props['dispatch'](clearSearchKeywords());
            this.setState({ searchValue: value, showResult: false });
            this.scheduleSearch(value);
          }}
          onFocus={this.handleFocus}
          onBlur={this.handleBlur}
          type="text"
          className="searchInput textPrimary w100"
          placeholder={_l('搜索')}
        />
        {clearBtn}
        {this.renderResult()}
      </div>
    );
  }
}

const mapStateToProps = (state: {
  search: Record<string, ApiPayload>;
  current: { departmentId: string; projectId: string };
}) => {
  const {
    search,
    current: { departmentId, projectId },
  } = state;
  return {
    ...search,
    departmentId,
    projectId,
  };
};

const connectedSearchBox = connect(mapStateToProps)(SearchBox);

export default connectedSearchBox;
