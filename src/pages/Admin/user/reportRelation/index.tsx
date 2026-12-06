import React from 'react';
import { Provider } from 'react-redux';
import Config from '../../config';
import Root from './root';
import createReportRelationStore from './store';
import './style/index.less';

interface ReportRelationProps {
  from?: string | boolean | undefined;
  projectId?: string | undefined;
}

export default class App extends React.Component<ReportRelationProps> {
  declare projectId: string;
  declare store: ReturnType<typeof createReportRelationStore>;

  constructor(props: ReportRelationProps) {
    super(props);
    this.projectId = props.from && props.projectId ? props.projectId : Config.projectId!;
    this.store = createReportRelationStore(this.projectId);
    if (!(props.from && props.projectId)) {
      Config.setPageTitle(_l('用户 - 汇报关系'));
    }
  }

  override render() {
    const { from } = this.props;
    return (
      <Provider store={this.store}>
        <Root from={from} projectId={this.projectId} />
      </Provider>
    );
  }
}
