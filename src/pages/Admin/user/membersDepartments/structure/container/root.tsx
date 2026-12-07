import React, { Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import * as currentActions from '../actions/current';
import * as actions from '../actions/entities';
import SearchBox from '../components/search/searchBox';
import StructureContent from '../components/structureContent';
import ImportAndExport from '../components/structureContent/ImportAndExport';
import ImportDepAndPosition from '../components/structureContent/ImportDepAndPosition';
import TabList from '../components/tabList';

type RootProps = {
  isShowExport?: boolean;
  updateShowExport: typeof actions.updateShowExport;
  handleShowHeader: (visible: boolean) => void;
} & Record<string, ApiPayload>;

class Root extends React.Component<RootProps, any> {
  constructor(props: RootProps) {
    super(props);
    this.state = {};
  }

  override componentDidMount() {
    if (location.href.indexOf('importusers') > -1) {
      this.props.updateShowExport(true);
    }
  }

  override componentDidUpdate(prevProps: Readonly<typeof this.props>) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.isShowExport !== prevProps.isShowExport) {
        this.props.handleShowHeader(!this.props.isShowExport);
      }
    }
  }

  override render() {
    const { isShowExport, importExportType, authority = [] } = this.props;

    return (
      <Fragment>
        <div className="adminStructureBox">
          {!isShowExport && (
            <div className="adminStructureContent flexRow">
              <div className="structureNavigator">
                {/* 搜索成员 */}
                <SearchBox />
                {/* 创建职位/创建部门及固定分类*/}
                <TabList />
              </div>
              <div className="structureContent flex">
                <StructureContent authority={authority} />
              </div>
            </div>
          )}

          {isShowExport && (importExportType ? <ImportDepAndPosition /> : <ImportAndExport />)}
        </div>
      </Fragment>
    );
  }
}

const mapStateToProps = (state: {
  current: { projectId: string };
  entities: { isShowExport: boolean; importExportType: number };
}) => {
  const { current, entities } = state;
  const { projectId } = current;
  const { isShowExport, importExportType } = entities;
  return {
    projectId,
    isShowExport,
    importExportType,
  };
};

const connectedJopList = connect(mapStateToProps, dispatch =>
  bindActionCreators(
    {
      ...(_.pick({ ...actions, ...currentActions }, ['updateShowExport', 'updateType']) as Pick<
        typeof actions & typeof currentActions,
        'updateShowExport' | 'updateType'
      >),
    },
    dispatch,
  ),
)(Root);

export default connectedJopList;
