import { Component } from 'react';

import _ from 'lodash';
import { LoadDiv } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import DraftList from './DraftList';
import OptionalRouter from 'src/router/OptionalRouter';
import type { RecordRow } from 'src/utils/controlTypes';

type DraftPageProps = { match?: { params: { appId?: string; worksheetId?: string } } };
type DraftPageState = {
  draftData: RecordRow[];
  loading: boolean;
  worksheetInfo: Partial<Omit<Awaited<ReturnType<typeof worksheetAjax.getWorksheetInfo>>, 'template'>> & { template?: Partial<HapApi.MD.Entity.Worksheet.ControlTemplateEntity> | undefined };
};

export default class MobileDraftList extends Component<DraftPageProps, DraftPageState> {
  constructor(props: DraftPageProps) {
    super(props);
    this.state = {
      draftData: [],
      loading: true,
      worksheetInfo: { template: {}, switches: [] },
    };
  }

  override componentDidMount() {
    this.getWorksheetInfo();
    this.getDraftData();
  }

  getWorksheetInfo = () => {
    const { worksheetId } = _.get(this.props, 'match.params')!;
    worksheetAjax
      .getWorksheetInfo({
        worksheetId: worksheetId,
        getRules: true,
        getSwitchPermit: true,
        getTemplate: true,
      })
      .then(data => {
        this.setState({ worksheetInfo: data });
      });
  };

  getDraftData = () => {
    const { appId, worksheetId } = _.get(this.props, 'match.params')!;
    worksheetAjax
      .getFilterRows({ appId, worksheetId: worksheetId, getType: 21 })
      .then(res => {
        this.setState({ draftData: res.data as RecordRow[], loading: false });
      })
      .catch(() => {
        this.setState({ draftData: [], loading: false });
      });
  };

  override render() {
    const { appId, worksheetId } = _.get(this.props, 'match.params')!;
    const { loading, draftData, worksheetInfo = {} } = this.state;

    if (loading) {
      return (
        <div className="w100 h100 valignWrapper justifyContentCenter">
          <LoadDiv />
        </div>
      );
    }

    return (
      <OptionalRouter>
        <div className="pTop20 flexColumn h100">
          <DraftList
            draftData={draftData}
            appId={appId}
            worksheetId={worksheetId}
            worksheetInfo={worksheetInfo}
            getDraftData={this.getDraftData}
            updateDraftList={(rowId: string, rowData?: RecordRow | null) => {
              let data = _.clone(draftData);

              if (!rowData) {
                data = data.filter(it => it.rowid !== rowId);
              } else {
                const index = _.findIndex(data, it => it.rowid === rowId);
                data[index] = rowData;
              }

              this.setState({ draftData: data });
            }}
          />
        </div>
      </OptionalRouter>
    );
  }
}
