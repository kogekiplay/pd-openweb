import React from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import sheetAjax from 'src/api/worksheet';
import { getRowDetail } from 'worksheet/api';

interface RecordProviderOptions {
  loadWorksheetInfo?: boolean | undefined;
  loadWorksheetRecord?: boolean | undefined;
  worksheetId?: string | undefined;
  appId?: string | undefined;
  rowId?: string | undefined;
  viewId?: string | undefined;
}

type WorksheetInfo = Partial<Pick<HapApi.MD.Web.Ajax.ResultModel.Worksheet.WorksheetModel,
  'appId' | 'projectId' | 'entityName' | 'allowAdd' | 'template'>> & { formData?: unknown };

type RecordProviderProps<P> = Omit<P, keyof WorksheetInfo | keyof RecordProviderOptions> & RecordProviderOptions;

export default <P extends object>(Component: React.ComponentType<P>) =>
  class WorksheetRecordProvider extends React.Component<RecordProviderProps<P>, { loading: boolean; worksheetinfo: WorksheetInfo }> {
    static override propTypes = {
      loadWorksheetInfo: PropTypes.bool,
      loadWorksheetRecord: PropTypes.bool,
      worksheetId: PropTypes.string,
      appId: PropTypes.string,
      rowId: PropTypes.string,
      viewId: PropTypes.string,
    };
    private requestVersion = 0;

    constructor(props: RecordProviderProps<P>) {
      super(props);
      this.state = {
        loading: true,
        worksheetinfo: {},
      };
    }

    override componentDidMount() {
      const { loadWorksheetInfo, loadWorksheetRecord, worksheetId, appId, rowId, viewId } = this.props;
      const requestVersion = ++this.requestVersion;

      if (loadWorksheetInfo) {
        sheetAjax.getWorksheetInfo({ worksheetId: worksheetId, getTemplate: true }).then(data => {
          if (requestVersion !== this.requestVersion) return;
          this.setState({
            loading: false,
            worksheetinfo: _.pick(data, ['appId', 'projectId', 'entityName', 'allowAdd', 'template']),
          });
        });
      } else if (loadWorksheetRecord) {
        getRowDetail({
          getType: 1,
          appId,
          rowId,
          viewId,
          worksheetId,
        }).then(data => {
          if (requestVersion !== this.requestVersion) return;
          this.setState({
            loading: false,
            worksheetinfo: {
              formData: data.formData,
              ..._.pick(data, ['appId', 'projectId', 'entityName', 'allowAdd', 'template']),
            },
          });
        });
      }
    }

    override componentWillUnmount() {
      this.requestVersion++;
    }

    override render() {
      const { loadWorksheetInfo, loadWorksheetRecord, ...rest } = this.props;
      const { loading, worksheetinfo } = this.state;
      return (!(loadWorksheetInfo || loadWorksheetRecord) || !loading) && <Component {...(rest as unknown as P)} {...worksheetinfo} />;
    }
  };
