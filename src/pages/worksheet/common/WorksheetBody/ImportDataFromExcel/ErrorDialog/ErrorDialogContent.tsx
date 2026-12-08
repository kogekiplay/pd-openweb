import { Component, Fragment } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Dialog, Icon, ScrollView } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import worksheetApi from 'src/api/worksheet';
import WorksheetItem from 'src/pages/worksheet/components/DialogImportExcelCreate/SetImportExcelCreateWorksheetOrApp/WorksheetItem';
import './index.less';

export interface ErrorDialogProps {
  fileKey?: string | undefined;
  isBatch?: boolean | undefined;
  isAttachment?: boolean | undefined;
}

interface ExcelError {
  logLvl: number;
  rowNumber: number;
  columnName: string;
  describe: string;
}

interface ExcelReport {
  addCount: number;
  errorCount: number;
  repeatCount: number;
  skipCount: number;
  updateCount: number;
  repeated: number;
  excelLogs?: ExcelError[];
}

interface WorksheetLog extends ExcelReport {
  worksheetName: string;
  worksheetId: string;
}

interface WorksheetReport extends WorksheetLog {
  sheetName: string;
  sheetId: string;
}

interface AttachmentReport {
  createRowCount: number;
  updateRowCount: number;
  failAttachment: number;
  logs?: { fileName: string; errorMessage: string }[];
}

interface ErrorDialogState {
  complete: boolean;
  data: Partial<ExcelReport & AttachmentReport> | WorksheetReport[];
  currentSheetInfo: Partial<WorksheetReport>;
  selectedImportSheetIds?: string[];
  visible: boolean;
}

type ContentProps = ErrorDialogProps & { dismiss: () => void };

export default class ErrorDialogContent extends Component<ContentProps, ErrorDialogState> {
  static override propTypes = {
    fileKey: PropTypes.string,
    isBatch: PropTypes.bool,
    isAttachment: PropTypes.bool,
  };

  constructor(props: ContentProps) {
    super(props);
    this.state = {
      complete: false,
      data: {},
      currentSheetInfo: {},
      visible: true,
    };
  }

  override componentDidMount() {
    if (this.props.isBatch) {
      this.getBatchErrorLog();
    } else if (this.props.isAttachment) {
      this.getAttachmentErrorLog();
    } else {
      this.getSuccess();
    }
  }

  getSuccess() {
    const { fileKey } = this.props;
    const requestData = { randomKey: fileKey };

    window
      .mdyAPI('', '', requestData, {
        ajaxOptions: {
          type: 'GET',
          url: `${md.global.Config.WorksheetDownUrl}/ExportExcel/GetSuccessCount`,
        },
        customParseResponse: true,
      })
      .then((result: { data: ExcelReport }) => {
        this.setState({
          complete: true,
          data: result.data,
        });
      });
  }

  getBatchErrorLog = () => {
    const { fileKey } = this.props;
    const requestData = { randomKey: fileKey };

    window
      .mdyAPI('', '', requestData, {
        ajaxOptions: {
          type: 'GET',
          url: `${md.global.Config.WorksheetDownUrl}/ExportExcel/GetImportLogs`,
        },
        customParseResponse: true,
      })
      .then((result: { data: WorksheetLog[] }) => {
        const reports: WorksheetLog[] = result.data;
        const errorData = (reports || []).filter(it => it.errorCount);
        const firstError = errorData[0];
        this.setState({
          complete: true,
          data: reports.map(it => ({
            ...it,
            sheetName: it.worksheetName,
            sheetId: it.worksheetId,
          })),
          currentSheetInfo: firstError
            ? { ...firstError, sheetName: firstError.worksheetName, sheetId: firstError.worksheetId }
            : {},
          selectedImportSheetIds: errorData.map(it => it.worksheetId),
        });
      });
  };

  getAttachmentErrorLog = () => {
    const { fileKey } = this.props;

    worksheetApi.getImportByAttachmentsLog({ randomKey: fileKey }).then(res => {
      res && this.setState({ complete: true, data: res });
    });
  };

  renderTitle = () => {
    const { isBatch } = this.props;
    const { currentSheetInfo = {}, data: report } = this.state;
    const sheets = report as WorksheetReport[];
    const data = isBatch
      ? (_.isEmpty(currentSheetInfo) ? sheets[0] : sheets.find(it => it.worksheetId === currentSheetInfo.worksheetId))
      : (report as ExcelReport);
    if (!data) return '';
    const { addCount, errorCount, repeatCount, skipCount, updateCount, repeated } = data;

    const formatNum = (num: number) => {
      return num.toString().replace(/(\d{1,3})(?=(?:\d{3})+$)/g, '$1,');
    };

    const aCount = addCount;
    const eCount = errorCount;
    const rCount = repeatCount;
    const sCount = skipCount;
    const uCount = updateCount;
    const txt1 = [
      repeated !== 3 ? _l('新增%0行', formatNum(aCount)) : '',
      uCount || repeated === 3 ? _l('更新%0行', formatNum(uCount)) : '',
      eCount ? _l('其中%0行错误', formatNum(eCount)) : '',
    ]
      .filter(o => o)
      .join(', ');
    const txt2 =
      sCount && rCount && sCount - rCount
        ? '；' + _l('跳过%0行（%1行重复，%2行错误）', formatNum(sCount), formatNum(rCount), formatNum(sCount - rCount))
        : sCount && rCount
          ? '；' + _l('跳过%0行重复', formatNum(sCount))
          : sCount
            ? '；' + _l('跳过%0行错误', formatNum(sCount))
            : '';

    return txt1 + txt2;
  };

  renderBatch = () => {
    const { data, currentSheetInfo, selectedImportSheetIds = [] } = this.state;
    const sheets = data as WorksheetReport[];
    const current = sheets.find(it => it.worksheetId === currentSheetInfo.worksheetId);
    return (
      <div className="flexColumn h100">
        <WorksheetItem
          excelDetailData={data}
          currentSheetInfo={currentSheetInfo}
          selectedImportSheetIds={selectedImportSheetIds}
          updateCurrentSheetInfo={(data: WorksheetReport) => {
            this.setState({ currentSheetInfo: data });
          }}
          updateSelectedImportSheetIds={(data: string[]) => {
            this.setState({ selectedImportSheetIds: data });
          }}
          disabled={true}
        />
        {this.renderErrorContent(current?.excelLogs)}
      </div>
    );
  };

  renderErrorContent = (errorLogs: ExcelError[] = []) => {
    const { fileKey, isBatch, isAttachment } = this.props;
    const { currentSheetInfo, data } = this.state;
    const { createRowCount, updateRowCount, failAttachment, logs = [] } = data as AttachmentReport;

    if (isAttachment) {
      const onDownload = () => {
        worksheetApi.downImportByAttachmentsLog({ randomKey: fileKey }).then(res => {
          res && window.open(res);
        });
      };

      return (
        <Fragment>
          <div className="flexRow justifyContentBetween">
            <div>
              {_l('新增%0行记录，更新%1行记录，其中%2个附件导入失败', createRowCount, updateRowCount, failAttachment)}
            </div>
            <div className="colorPrimary hoverColorPrimaryDark pointer" onClick={onDownload}>
              {_l('下载错误报告')}
            </div>
          </div>
          <ScrollView className="importErrorBox flex mTop15">
            {logs.map((item, index: number) => {
              return (
                <div key={index} className="mBottom10 pLeft12 pRight12">
                  <span className="Bold mRight8 textPrimary">{item.fileName}</span>
                  <span>{item.errorMessage}</span>
                </div>
              );
            })}
          </ScrollView>
        </Fragment>
      );
    }

    return (
      <Fragment>
        <div className={cx('flexRow', { pTop15: isBatch })}>
          <div>{this.renderTitle()}</div>
          <Tooltip
            title={_l('错误单元格分两种，非留白和留白类错误，留白类错误在错误报告中红字提示')}
            placement="bottom"
          >
            <div className="successText">
              <Icon icon="help" className="Font14 pointer textTertiary mLeft5" />
            </div>
          </Tooltip>
          <div className="flex" />
          <a
            className="colorPrimary hoverColorPrimaryDark pointer"
            href={`${md.global.Config.WorksheetDownUrl}/ExportExcel/LoadErrorLog?randomKey=${fileKey}${
              isBatch ? '&worksheetId=' + currentSheetInfo.sheetId : ''
            }`}
            target="_blank"
          >
            {_l('下载错误报告')}
          </a>
        </div>
        <ScrollView className="importErrorBox flex mTop15">
          {errorLogs.map((item, index) => {
            return (
              <div key={index} className="mBottom10 pLeft12 pRight12">
                <span className={cx('mRight5', item.logLvl !== 1 ? 'Red' : 'textTertiary')}>
                  ({_l('第%0行', item.rowNumber)})
                </span>
                <span className={cx('Bold mRight8', item.logLvl !== 1 ? 'Red' : 'textPrimary')}>{item.columnName}</span>
                <span className={item.logLvl !== 1 ? 'Red' : undefined}>{item.describe}</span>
              </div>
            );
          })}
        </ScrollView>
      </Fragment>
    );
  };

  override render() {
    const { isBatch } = this.props;
    const { complete, data, visible } = this.state;
    if (!complete) return null;

    if (isBatch) {
      return (
        <Dialog
          className="importErrorDialog"
          visible={visible}
          width="640"
          title={_l('错误报告')}
          footer={null}
          onCancel={() => {
            this.setState({ visible: false });
          }}
        >
          {this.renderBatch()}
        </Dialog>
      );
    }

    // 原来这里写的是 <Dialog.confirm …>：Dialog.confirm 是命令式函数（自己 createRoot 画一个弹窗、返回关闭函数），
    // 当 JSX 组件用等于在 render 里调它 —— 每渲染一次就另起一个弹窗，组件本身还把一个函数当渲染结果交给 React。
    // 现在和上面批量那一支一样直接画 Dialog（原版就是这样；这一支只在数据到了之后渲染一次，所以生产上没叠出多个）
    return (
      <Dialog
        className="importErrorDialog"
        visible={visible}
        width="640"
        title={_l('错误报告')}
        footer={null}
        anim={false}
        onCancel={() => {
          this.setState({ visible: false });
        }}
      >
        <div className="flexColumn h100">{this.renderErrorContent((data as ExcelReport).excelLogs)}</div>
      </Dialog>
    );
  }
}
