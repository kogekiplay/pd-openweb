import React from 'react';
import { createRoot } from 'react-dom/client';
import _ from 'lodash';
import styled from 'styled-components';
import worksheetAjax from 'src/api/worksheet';
import preall from 'src/common/preall';
import WorksheetRocordLog from 'src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog';
import { getRequest } from 'src/utils/common';
import { mdAppResponse } from 'src/utils/project';

const { appId, worksheetId, rowId, getLogParams } = getRequest();

const LogContent = styled.div`
  width: 100%;
  height: 100%;
  color: var(--color-text-primary);
  background-color: var(--color-background-secondary);
`;

class MobileLog extends React.Component<any, any> {
  constructor(props: object) {
    super(props);
    this.state = {
      loading: true,
      filters: [],
      filterUniqueIds: [],
    };
  }

  override componentDidMount() {
    this.getControls();
    if (getLogParams === 'true') {
      mdAppResponse({ type: 'getLogParams' }).then(data => {
        const { value } = data;
        this.setState({
          filterUniqueIds: _.isArray(value) && value.length ? value : [],
        });
      });
    }
  }

  getControls = () => {
    worksheetAjax
      .getWorksheetInfo({
        appId,
        getTemplate: true,
        worksheetId,
      })
      .then(res => {
        this.setState({ controls: _.get(res, 'template.controls') });
      });
  };

  override render() {
    const { controls = [], filterUniqueIds } = this.state;
    let param = getLogParams === 'true' ? { filterUniqueIds: filterUniqueIds, showFilter: false } : {};
    return (
      <LogContent>
        {getLogParams === 'true' ? (
          !!filterUniqueIds.length && (
            <WorksheetRocordLog controls={controls} worksheetId={worksheetId} rowId={rowId} {...param} />
          )
        ) : (
          <WorksheetRocordLog controls={controls} worksheetId={worksheetId} rowId={rowId} {...param} />
        )}
      </LogContent>
    );
  }
}

const Comp = preall(MobileLog, { allowNotLogin: false });
const root = createRoot(document.getElementById('app')!);

root.render(<Comp />);
