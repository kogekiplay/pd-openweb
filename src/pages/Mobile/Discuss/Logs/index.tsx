import type { FormControl } from 'src/utils/controlTypes';
import { Component, lazy, Suspense } from 'react';
import styled from 'styled-components';

const WorksheetRocordLog = lazy(() => import('src/pages/worksheet/components/WorksheetRecordLog/WorksheetRocordLog'));

const LogsContent = styled.div`
  width: 100%;
  height: 100%;
  background-color: var(--color-background-secondary);
`;

interface LogsProps {
  appId?: string | undefined;
  worksheetId?: string | undefined;
  rowId: string;
  originalData?: FormControl[] | undefined;
  refreshDiscussCount: () => void;
}

class Logs extends Component<LogsProps> {
  constructor(props: LogsProps) {
    super(props);
    this.state = {};
  }

  override render() {
    const { appId, worksheetId, rowId, originalData, refreshDiscussCount } = this.props;
    return (
      <LogsContent>
        <Suspense fallback={null}>
          <WorksheetRocordLog
            appId={appId}
            worksheetId={worksheetId}
            rowId={rowId}
            controls={originalData || []}
            refreshDiscussCount={refreshDiscussCount}
          />
        </Suspense>
      </LogsContent>
    );
  }
}

export default Logs;
