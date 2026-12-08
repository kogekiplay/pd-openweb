import { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { antNotification } from 'ming-ui';
import appManagementController from 'src/api/appManagement';
import homeAppAjax from 'src/api/homeApp';
import { checkPermission } from 'src/components/checkPermission';
import { PERMISSION_ENUM } from 'src/pages/Admin/enum';
import SelectDBInstance from 'src/pages/AppHomepage/AppCenter/components/SelectDBInstance';
import { DEFAULT_DATA } from 'src/pages/widgetConfig/config/widget.js';
import { enumWidgetType } from 'src/pages/widgetConfig/util';
import {
  changeCreateAppLoading,
  changeDialogCreateAppVisible,
  changeDialogUploadVisible,
  changeSetDataDialogVisible,
  updateAppInfo,
  updateCurrentSheetInfo,
  updateExcelDetailData,
  updateSelectedImportSheetIds,
} from 'src/pages/worksheet/redux/actions/excelCreateAppAndSheet';
import type { RootState } from 'src/redux/types';
import type { ControlAdvancedSetting, FormControl } from 'src/utils/controlTypes';
import { VersionProductType } from 'src/utils/enum';
import { getFeatureStatus } from 'src/utils/project';
import DialogCreateApp from './DialogCreateApp';
import DialogUpload from './DialogUpload';
import SetImportExcelCreateWorksheetOrApp from './SetImportExcelCreateWorksheetOrApp';

type ImportCell = { columnNumber: number; value: string };
type ImportRow = { cells?: ImportCell[] };
type MatchControl = FormControl & { row: number };
type PreviewSheet = {
  matchControl?: Record<string, MatchControl>;
  rows: ImportRow[];
  sheetId: string;
  sheetName: string;
  sheetNumber: number;
  type: number;
  advancedSetting?: ControlAdvancedSetting;
  isMerge?: boolean;
  total: number;
};
type ImportSheet = PreviewSheet & {
  rowNum: number;
  disabled: boolean;
  selectCells?: number[];
};
type PreviewData = {
  data?: PreviewSheet[];
  id: string;
  versionLimitSheetCount: number;
  currentSheetCount: number;
  freeRowCount: number;
};
type UploadParams = { filePath: string; fileType: string; fileName: string };
type Props = {
  projectId?: string | undefined;
  appId?: string | undefined;
  groupId?: string | undefined;
  appGroupId?: string | undefined;
  appGroupType?: number | undefined;
  createType: string;
  onCancel: () => void;
  refreshPage?: (() => void) | undefined;
  appInfo?: (Parameters<typeof updateAppInfo>[0] & { appId?: string }) | undefined;
  excelDetailData?: ImportSheet[];
  currentSheetInfo?: Partial<ImportSheet>;
  selectedImportSheetIds?: string[];
  dialogUploadVisible?: boolean | undefined;
  setDataDialogVisible?: boolean | undefined;
  dialogCreateAppVisible?: boolean | undefined;
  changeDialogUploadVisible: (visible: boolean) => void;
  changeSetDataDialogVisible: (visible: boolean) => void;
  changeDialogCreateAppVisible: (visible: boolean) => void;
  updateAppInfo: (info: NonNullable<Props['appInfo']>, projectId?: string) => void;
  updateExcelDetailData: (sheets: ImportSheet[]) => void;
  updateSelectedImportSheetIds: (ids: string[]) => void;
  updateCurrentSheetInfo: (sheet: Partial<ImportSheet>) => void;
};
type State = {
  DBInstances: { id: string; name: string }[];
  DBInstancesDialog: boolean;
  id?: string;
  filePath?: string;
  token?: string;
  versionLimitSheetCount?: number;
  currentSheetCount?: number;
  freeRowCount?: number;
  socketId?: string;
  importLoading?: boolean;
  createAppStatus?: number;
};

class DialogImportExcelCreate extends Component<Props, State> {
  static override propTypes = {
    createType: PropTypes.string,
    appId: PropTypes.string,
    projectId: PropTypes.string,
  };
  private uploadOperation = 0;
  private acceptingUploads = false;

  constructor(props: Props) {
    super(props);
    this.state = {
      DBInstances: [],
      DBInstancesDialog: false,
    };
  }
  override componentDidMount() {
    this.acceptingUploads = true;
    this.props.changeDialogUploadVisible(true);
  }
  override componentWillUnmount() {
    this.invalidateUpload();
    this.props.onCancel();
    this.props.changeDialogUploadVisible(false);
    this.props.changeSetDataDialogVisible(false);
    this.props.changeDialogCreateAppVisible(false);
  }
  private invalidateUpload() {
    this.acceptingUploads = false;
    ++this.uploadOperation;
  }

  getToken = (params: UploadParams, operation: number) => {
    const { projectId, createType, appId, groupId, appGroupId, appGroupType } = this.props;
    return appManagementController
      .getToken({
        tokenType: createType === 'app' ? 6 : 4,
        projectId,
        filePath: params.filePath,
        ...(createType === 'app' ? { groupId: appGroupId, groupType: appGroupType } : { appId, sectionId: groupId }),
      })
      .then((token: string) => {
        if (operation !== this.uploadOperation) return;
        this.setState({ token });
        return this.getPreviewData({ token, ...params }, operation);
      });
  };
  getPreviewData = (params: UploadParams & { token: string }, operation: number) => {
    const { projectId, appId } = this.props;
    const { filePath, fileType, fileName, token } = params;
    const worksheetExcelImportDataLimitCount =
      window.platformENV.isOverseas || window.platformENV.isLocal
        ? md.global.SysSettings.worksheetExcelImportDataLimitCount
        : 20000;

    const questParams = {
      accountId: md.global.Account.accountId,
      projectId,
      appId,
      csvName:
        _.includes(fileType, 'csv') || (window.isFirefox && fileType === 'application/vnd.ms-excel')
          ? fileName
          : undefined, // 兼容windows火狐浏览器获取csv文件类型‘application/vnd.ms-excel’
      filePath,
      token,
    };

    return window
      .mdyAPI('', '', questParams, {
        ajaxOptions: {
          type: 'GET',
          url: md.global.Config.WorksheetDownUrl + '/Import/Preview',
        },
        customParseResponse: true,
      })
      .then((res: { data?: PreviewData; message: string }) => {
        if (operation !== this.uploadOperation) return;
        this.props.changeSetDataDialogVisible(true);
        this.props.changeDialogUploadVisible(false);
        const {
          data: sheetList,
          id,
          versionLimitSheetCount,
          currentSheetCount,
          freeRowCount,
        } = res.data || ({} as PreviewData);
        const overImportLength = versionLimitSheetCount - currentSheetCount;
        let data: ImportSheet[] = (sheetList || []).map(item => {
          const temp =
            item.matchControl &&
            Object.values(item.matchControl).map(it => {
              const cells = item.rows[0]?.cells;

              const controlName = _.get(
                _.find(cells, v => v.columnNumber === it.row),
                'value',
              );
              const widget = enumWidgetType[item.type] as keyof typeof DEFAULT_DATA;
              const defaultData = _.omit(DEFAULT_DATA[widget], ['controlName']) as Omit<FormControl, 'controlName'> & {
                controlName?: string;
              };

              if (item.advancedSetting) {
                defaultData.advancedSetting = _.defaults(item.advancedSetting, defaultData.advancedSetting || {});
              }

              if (controlName) {
                defaultData.controlName = controlName;
              }

              return { ...it, ...defaultData };
            });
          return {
            ...item,
            matchControl: temp ? Object.assign({}, temp) : {},
            rowNum: 1,
            disabled:
              !item.rows ||
              !item.rows.length ||
              item.total - 1 > worksheetExcelImportDataLimitCount ||
              item.rows.some(v => v.cells && v.cells.length > 200),
          };
        });
        const selectedSheetIds: string[] = [];
        const filterSheets = data.filter(item => !item.isMerge && !item.disabled);

        if (versionLimitSheetCount !== 0) {
          _.reduce(
            filterSheets || [],
            (result, current, index) => {
              if (index < overImportLength) {
                selectedSheetIds.push(current.sheetId);
              }

              return result + current.total;
            },
            0,
          );
        } else {
          _.reduce(
            filterSheets || [],
            (result, current) => {
              selectedSheetIds.push(current.sheetId);
              return result + current.total;
            },
            0,
          );
        }

        data =
          versionLimitSheetCount !== 0
            ? data.map(it => {
                if (!_.includes(selectedSheetIds, it.sheetId)) {
                  return { ...it, disabled: true };
                }

                return it;
              })
            : data;

        const sheetInfo = data.find(it => !it.disabled);
        this.props.updateExcelDetailData(data);
        this.props.updateSelectedImportSheetIds(selectedSheetIds);
        this.props.updateCurrentSheetInfo({
          ...sheetInfo,
          selectCells: (sheetInfo?.rows[0]?.cells || []).map(it => it.columnNumber),
        });
        this.setState({ id, versionLimitSheetCount, currentSheetCount, freeRowCount, socketId: res.message });
      });
  };
  fileUploaded = (file: { name: string; key: string; type: string; serverName?: string }) => {
    if (!this.acceptingUploads) return;
    const operation = ++this.uploadOperation;
    const { appInfo, projectId } = this.props;
    const { name, key, type, serverName } = file;
    let temp = name.split('.');
    temp.splice(temp.length - 1);
    let appName = temp.join('.');

    this.props.updateAppInfo({ ...appInfo, appName }, projectId);
    const filePath = serverName + key;
    this.setState({ filePath });
    this.getToken({ filePath, fileType: type, fileName: appName }, operation).catch(() => {
      if (operation === this.uploadOperation) alert(_l('上传失败，请重试'), 2);
    });
  };
  cancelDialogUpload = () => {
    this.invalidateUpload();
    this.props.onCancel();
    this.props.changeDialogUploadVisible(false);
  };
  handleLast = () => {
    this.props.changeSetDataDialogVisible(true);
    this.props.changeDialogCreateAppVisible(false);
  };

  getCells = (rows: ImportRow[] = [], matchControl: Record<string, MatchControl> = {}, selectCells: number[] = []) => {
    const cells = rows[0]?.cells || [];
    return _.filter(cells, it => _.includes(selectCells, it.columnNumber)).map(item => {
      return {
        ...item,
        control: _.find(matchControl, v => v.row === item.columnNumber) || {},
      };
    });
  };

  getParams = (isMore?: boolean | undefined) => {
    const { id, filePath, freeRowCount, token } = this.state;
    const {
      createType,
      projectId,
      appId,
      groupId,
      excelDetailData = [],
      selectedImportSheetIds,
      appInfo,
      appGroupId,
      appGroupType,
    } = this.props;
    const importSheets = excelDetailData.filter(it => _.includes(selectedImportSheetIds, it.sheetId));
    const extra =
      createType === 'app'
        ? { ...appInfo, groupId: appGroupId, groupType: appGroupType }
        : { appId, sectionId: groupId };
    let hasEmptyRows = importSheets.some(it => !it.rows || !it.rows.length);
    let hasEmptyCells = importSheets.some(
      it => it.rows && it.rows.length && it.rows.some(v => !v.cells || !v.cells.length),
    );
    let noRowNum = importSheets.some(it => !it.rowNum);
    const licenseType = _.get(
      _.find(md.global.Account.projects, project => project.projectId === projectId) || {},
      'licenseType',
    );
    let totalRows = _.reduce(
      importSheets,
      (result, current) => {
        return result + (current.total - current.rowNum);
      },
      0,
    );
    const worksheetExcelImportDataLimitCount =
      window.platformENV.isOverseas || window.platformENV.isLocal
        ? md.global.SysSettings.worksheetExcelImportDataLimitCount
        : 20000; // Sass2w,私有部署取配置

    if (licenseType === 0 && totalRows + freeRowCount! > 50000 && createType !== 'app') {
      alert(_l('超过导入上限(上限 50000 行)，请调整导入数据'), 3);
      return;
    }

    // 最多20个Sheet，单个Sheet最多20000行，最多200列、免费版本总行数不得超过5w行
    if (importSheets.length > 20) {
      alert(_l('当前版本最多支持20个Sheet'), 3);
      return;
    } else if (importSheets.some(item => item.total - 1 > worksheetExcelImportDataLimitCount)) {
      alert(_l('当前版本单个sheet最多支持%0行', worksheetExcelImportDataLimitCount), 3);
      return;
    } else if (importSheets.some(item => item.rows && item.rows.some(it => it.cells && it.cells.length > 200))) {
      alert(_l('当前版本单个sheet最多支持200列'), 3);
      return;
    } else if (noRowNum || hasEmptyRows || hasEmptyCells) {
      return alert(_l('表头第一列不得为空'), 3);
    }

    const sheetList = importSheets.map(item => {
      return {
        sheetNumber: item.sheetNumber,
        sheetName: item.sheetName.slice(0, 100),
        sheetId: item.sheetId,
        titleNumber: item.rowNum - 1,
        cells: this.getCells(item.rows, item.matchControl, item.selectCells),
      };
    });
    const configs = isMore ? sheetList.slice(10) : sheetList.slice(0, 10);
    const params = isMore
      ? { id, configs }
      : {
          id,
          projectId,
          accountId: md.global.Account.accountId,
          filePath,
          importType: createType === 'worksheet' ? 1 : 2,
          importDataed: true,
          total: selectedImportSheetIds!.length,
          configs,
          ...extra,
        };
    return { ...params, token };
  };

  handleNext = () => {
    if (!this.getParams()) return;
    const { createType, excelDetailData = [], selectedImportSheetIds, refreshPage = () => {} } = this.props;
    const importSheets = excelDetailData.filter(it => _.includes(selectedImportSheetIds, it.sheetId));
    const isMore = importSheets.length > 10;

    if (createType === 'worksheet') {
      antNotification.info({
        key: this.state.socketId,
        loading: true,
        message: _l('正在导入表数据'),
        description: _l('数据将在后台持续导入，导入完成后会给您发送系统通知。'),
      });
      this.setState({ importLoading: true });

      window
        .mdyAPI('', '', this.getParams(), {
          ajaxOptions: {
            url: md.global.Config.WorksheetDownUrl + '/Import/Create',
          },
          customParseResponse: true,
        })
        .then(() => {
          this.props.onCancel();
          if (isMore) {
            this.importMore();
          } else {
            refreshPage();
            this.setState({ importLoading: false });
          }
        });
    } else if (createType === 'app') {
      this.props.changeSetDataDialogVisible(false);
      this.props.changeDialogCreateAppVisible(true);
    }
  };
  createApp = (dbInstanceId?: string) => {
    const { excelDetailData = [], selectedImportSheetIds } = this.props;
    const importSheets = excelDetailData.filter(it => _.includes(selectedImportSheetIds, it.sheetId));
    const isMore = importSheets.length > 10;
    antNotification.info({
      key: this.state.socketId,
      loading: true,
      message: _l('正在导入表数据'),
      description: _l('数据将在后台持续导入，导入完成后会给您发送系统通知。'),
    });
    this.setState({ importLoading: true });

    window
      .mdyAPI(
        '',
        '',
        { ...this.getParams(), dbInstanceId },
        {
          ajaxOptions: {
            url: md.global.Config.WorksheetDownUrl + '/Import/Create',
          },
          customParseResponse: true,
        },
      )
      .then((res: { data: string }) => {
        this.props.updateAppInfo({ ...this.props.appInfo, appId: res.data });
        if (isMore) {
          this.importMore();
        } else {
          this.setState({ importLoading: false, createAppStatus: 1 });
        }
      });
  };
  importMore = () => {
    const { createType, refreshPage = () => {} } = this.props;

    window
      .mdyAPI('', '', this.getParams(true), {
        ajaxOptions: {
          url: md.global.Config.WorksheetDownUrl + '/Import/CreateSheet',
        },
        customParseResponse: true,
      })
      .then((res: { data: string }) => {
        if (createType === 'app') {
          this.setState({ importLoading: false, createAppStatus: 1 });
          this.props.updateAppInfo({ ...this.props.appInfo, appId: res.data });
        } else {
          this.setState({ importLoading: false });
          this.props.onCancel();
          refreshPage();
        }
      });
  };

  handleCreate = () => {
    const { projectId } = this.props;
    const hasDataBase =
      getFeatureStatus(projectId!, VersionProductType.dataBase) === '1' &&
      (!window.platformENV.isPlatform || (!window.platformENV.isOverseas && !window.platformENV.isLocal));
    const hasAppResourceAuth = checkPermission(projectId!, PERMISSION_ENUM.APP_RESOURCE_SERVICE);

    if (hasDataBase && hasAppResourceAuth) {
      homeAppAjax
        .getMyDbInstances({
          projectId: this.props.projectId,
        })
        .then(res => {
          if (res && res.length) {
            this.props.changeDialogCreateAppVisible(false);
            this.setState({ DBInstances: res, DBInstancesDialog: true });
          } else {
            this.createApp();
          }
        });
      return;
    }

    this.createApp();
  };

  renderDBInstances = () => {
    const { DBInstancesDialog, DBInstances = [] } = this.state;

    const options = [{ value: '', label: _l('系统默认数据库') }].concat(
      DBInstances.map(l => {
        return {
          value: l.id,
          label: l.name,
        };
      }),
    );

    return (
      <SelectDBInstance
        visible={DBInstancesDialog}
        options={options}
        onOk={(id: string) => this.createApp(id)}
        onCancel={() => this.setState({ DBInstancesDialog: false })}
      />
    );
  };

  override render() {
    const { createAppStatus, importLoading, versionLimitSheetCount, currentSheetCount, freeRowCount } = this.state;
    const {
      projectId,
      dialogUploadVisible,
      setDataDialogVisible,
      dialogCreateAppVisible,
      excelDetailData = [],
      currentSheetInfo = {},
      selectedImportSheetIds = [],
      appInfo,
      appId,
    } = this.props;

    return (
      <Fragment>
        <DialogUpload
          visible={dialogUploadVisible}
          onCancel={this.cancelDialogUpload}
          fileUploaded={this.fileUploaded}
        />
        <SetImportExcelCreateWorksheetOrApp
          visible={setDataDialogVisible}
          appId={appId}
          createType={this.props.createType}
          excelDetailData={excelDetailData}
          currentSheetInfo={currentSheetInfo}
          versionLimitSheetCount={versionLimitSheetCount}
          currentSheetCount={currentSheetCount}
          selectedImportSheetIds={selectedImportSheetIds}
          updateCurrentSheetInfo={this.props.updateCurrentSheetInfo}
          updateSelectedImportSheetIds={this.props.updateSelectedImportSheetIds}
          updateExcelDetailData={this.props.updateExcelDetailData}
          importLoading={importLoading}
          handleNext={this.handleNext}
          onCancel={() => {
            this.invalidateUpload();
            this.props.changeSetDataDialogVisible(false);
            this.props.onCancel();
          }}
        />
        {dialogCreateAppVisible && (
          <DialogCreateApp
            visible={dialogCreateAppVisible}
            createAppStatus={createAppStatus}
            createAppLoading={importLoading}
            excelDetailData={excelDetailData}
            importSheets={excelDetailData.filter(it => _.includes(selectedImportSheetIds, it.sheetId))}
            appInfo={appInfo}
            projectId={projectId}
            updateExcelDetailData={this.props.updateExcelDetailData}
            updateAppInfo={this.props.updateAppInfo}
            handleLast={this.handleLast}
            createApp={this.handleCreate}
            freeRowCount={freeRowCount}
            onCancel={() => {
              this.invalidateUpload();
              this.props.changeDialogCreateAppVisible(false);
              this.props.onCancel();
            }}
          />
        )}
        {this.renderDBInstances()}
      </Fragment>
    );
  }
}

export default connect(
  (state: RootState) => {
    const { excelCreateAppAndSheet = {} } = state.sheet;
    return excelCreateAppAndSheet;
  },
  dispatch =>
    bindActionCreators(
      {
        changeDialogUploadVisible,
        changeSetDataDialogVisible,
        changeDialogCreateAppVisible,
        changeCreateAppLoading,
        updateExcelDetailData,
        updateCurrentSheetInfo,
        updateSelectedImportSheetIds,
        updateAppInfo,
      },
      dispatch,
    ),
)(DialogImportExcelCreate);
