import { useState } from 'react';
import _ from 'lodash';
import { func, number, string } from 'prop-types';
import styled from 'styled-components';
import { Modal } from 'ming-ui';
import { CHILD_TABLE_ALLOW_IMPORT_CONTROL_TYPES } from 'worksheet/constants/enum';
import ImportData from './ImportData';
import PreviewData from './PreviewData';
import type { FormControl } from 'src/utils/controlTypes';

type SheetCells = any[];
type ParsedSheet = { name: string; id: string; index: number; [field: string]: any };
type ParsedRows = { rows: { cells: SheetCells }[] };

const Con = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

export default function ImportFileToChildTable(props: { controls?: FormControl[]; [prop: string]: any }) {
  const { maxCount = 1000, dataCount, appId, projectId, worksheetId, controlId, onClose, onAddRows } = props;
  const controls: FormControl[] = (props.controls || []).filter(c => _.includes(CHILD_TABLE_ALLOW_IMPORT_CONTROL_TYPES, c.type));
  const [sheets, setSheets] = useState<{ text: string; value: number }[]>([]);
  const [cellsData, setCellsData] = useState<SheetCells[]>([]);
  const [excelUrl, setExcelUrl] = useState<string>();
  const [importDataActiveType, setImportDataActiveType] = useState(0);
  const [step, setStep] = useState('upload');
  const dialogHeight = window.innerHeight - 32 > 600 ? 600 : window.innerHeight - 32;
  return (
    <Modal
      visible
      verticalAlign="bottom"
      width={1000}
      closeSize={50}
      onCancel={onClose}
      bodyStyle={{
        padding: 0,
        position: 'relative',
        height: dialogHeight,
        flex: 'none',
      }}
    >
      <Con>
        {step === 'upload' && (
          <ImportData
            dialogHeight={dialogHeight}
            importDataActiveType={importDataActiveType}
            setImportDataActiveType={setImportDataActiveType}
            appId={appId}
            projectId={projectId}
            worksheetId={worksheetId}
            controls={controls}
            onParseExcel={(data: ParsedRows & { sheets: ParsedSheet[] }, url: string) => {
              setCellsData(data.rows.map(r => r.cells));
              setSheets(
                data.sheets.map(sheet => ({
                  value: sheet.index,
                  text: sheet.name,
                })),
              );
              if (url) {
                setExcelUrl(url);
              }

              setStep('preview');
            }}
            onParsePaste={(data: SheetCells[]) => {
              setCellsData(data);
              setStep('preview');
            }}
          />
        )}
        {step === 'preview' && (
          <PreviewData
            dialogHeight={dialogHeight}
            maxCount={maxCount}
            dataFrom={importDataActiveType === 0 ? 'excel' : 'paste'}
            dataCount={dataCount}
            projectId={projectId}
            controlId={controlId}
            worksheetId={worksheetId}
            excelUrl={excelUrl}
            sheets={sheets}
            cellsData={cellsData}
            controls={controls}
            setStep={setStep}
            onClose={onClose}
            onAddRows={onAddRows}
          />
        )}
      </Con>
    </Modal>
  );
}

ImportFileToChildTable.propTypes = {
  dataCount: number,
  maxCount: number,
  appId: string,
  projectId: string,
  worksheetId: string,
  controlId: string,
  onClose: func,
  onAddRows: func,
};
