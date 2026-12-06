import { Component } from 'react';
import PropTypes from 'prop-types';
import { antNotification } from 'ming-ui';
import ConfigControl from './ConfigControl';
import ImportConfig from './ImportConfig';
import ImportExcel from './ImportExcel';

export { wsexcelSocketInit } from './wsexcelSocket';

type ExcelSheet = { rows: unknown[]; [key: string]: unknown };
type ExcelFileInfo = { fileName?: string; filePath?: string; token?: string };

function getInitialImportState() {
  return {
    showImportConfigDialog: false,
    showConfigControl: false,
    fileList: [] as ExcelSheet[], // 上传文件的预览数据
    fileInfo: {} as ExcelFileInfo, // fileName、filePath、token
    fileKey: '', // 预览返回的 randomKey
    importSheetInfo: {},
    selectRow: {},
  };
}

export default class ImportDataFromExcel extends Component<any, any> {
  static override propTypes = {
    isCharge: PropTypes.bool,
    hideImportDataFromExcel: PropTypes.func,
    appId: PropTypes.string,
    worksheetId: PropTypes.string,
    worksheetName: PropTypes.string,
    hideControlIds: PropTypes.array,
    extendOptions: PropTypes.object,
  };
  override state = getInitialImportState();

  resetImport = () => this.setState(getInitialImportState());

  override render() {
    const {
      isCharge,
      isFromRelateRecord = false,
      appId,
      worksheetId,
      worksheetName,
      hideImportDataFromExcel,
      hideControlIds = [],
      extendOptions = {},
    } = this.props;
    const { showImportConfigDialog, showConfigControl, fileList, fileInfo, fileKey, importSheetInfo, selectRow } =
      this.state;

    if (showImportConfigDialog) {
      return (
        <ImportConfig
          hideImportConfig={hideImportDataFromExcel}
          fileName={fileInfo.fileName}
          fileList={fileList}
          nextStep={(selectRow: object, importSheetInfo: object) => {
            this.setState({ showImportConfigDialog: false, showConfigControl: true, selectRow, importSheetInfo });
          }}
        />
      );
    } else if (showConfigControl) {
      return (
        <ConfigControl
          isCharge={isCharge}
          isFromRelateRecord={isFromRelateRecord}
          appId={appId}
          worksheetId={worksheetId}
          token={fileInfo.token}
          filePath={fileInfo.filePath}
          fileKey={fileKey}
          onSave={(key: string) => {
            antNotification.info({
              key,
              loading: true,
              message: _l('正在导入数据“%0”', worksheetName),
              description: _l('这可能需要一段时间。现在您可以进行其他操作，全部导入完成后将会通知您'),
            });
          }}
          onCancel={hideImportDataFromExcel}
          onReset={this.resetImport}
          selectRow={selectRow}
          importSheetInfo={importSheetInfo}
          hideControlIds={hideControlIds}
          extendOptions={extendOptions}
          onPrevious={() => {
            this.setState({ showConfigControl: false, showImportConfigDialog: true });
          }}
        />
      );
    }

    return (
      <ImportExcel
        hideUploadExcel={(fileList?: ExcelSheet[], fileInfo?: ExcelFileInfo, fileKey?: string) => {
          if (!fileList) {
            hideImportDataFromExcel();
            return;
          }

          this.setState({
            showImportConfigDialog: true,
            fileList: fileList.filter(item => item.rows.length),
            fileInfo,
            fileKey,
          });
        }}
        worksheetId={worksheetId}
        extendOptions={extendOptions}
      />
    );
  }
}
