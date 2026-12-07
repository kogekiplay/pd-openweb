import { Component } from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import publicWorksheetAjax from 'src/api/publicWorksheet';
import sheetAjax from 'src/api/worksheet';
import { getCurrentValue } from 'src/components/Form/core/formUtils';
import { compatibleMDJS } from 'src/utils/project';
import ScanQRCode from './ScanQRCode';

interface ScanRelationResponse {
  enumDefault?: number | undefined;
  controlId?: string | undefined;
  controlName?: string | undefined;
  title: unknown;
  rowId?: string | undefined;
  type?: string | undefined;
  msg?: string | undefined;
}

interface Props {
  onChange: (value: ApiPayload) => void;
  worksheetId?: string | undefined;
  onOpenRecordCardListDialog: (value: string) => void;
  [key: string]: any;
}

export default class Widgets extends Component<Props> {
  static override propTypes = {
    projectId: PropTypes.string,
    onChange: PropTypes.func,
    children: PropTypes.element,
  };

  // 关联记录关联成功将当前关联数据通过js sdk返回给APP
  handleScanRelationLoaded = ({
    enumDefault,
    controlId,
    controlName,
    title,
    rowId,
    type,
    msg,
  }: ScanRelationResponse) => {
    if (enumDefault !== 2) {
      return;
    }

    compatibleMDJS('scanRelationLoaded', {
      cid: controlId,
      cname: controlName,
      relation: _.includes(['2', '3'], type)
        ? {}
        : {
            title: title, //关联记录的标题, 注意转换为纯文本提供
            rowId: rowId, //关联记录的Id
          },
      error: !type
        ? undefined
        : {
            type, //"1": 无数据, "2": 不在关联范围内,
            msg, // 对应描述
          },
    });
  };

  getRowById = ({
    appId,
    worksheetId,
    rowId,
  }: {
    appId?: string;
    worksheetId?: string;
    rowId?: string;
    /** 调用点会带上，但这个函数本身用不到 */
    viewId?: string;
  }) => {
    const { filterControls = [], parentWorksheetId, control = {}, relateRecordIds = [] } = this.props;
    const { controlId, controlName, enumDefault } = control;

    const getFilterRowsPromise = window.isPublicWorksheet
      ? publicWorksheetAjax.getRelationRows
      : sheetAjax.getFilterRows;
    getFilterRowsPromise({
      appId,
      worksheetId,
      filterControls: [
        ...filterControls,
        {
          controlId: 'rowid',
          dataType: 2,
          spliceType: 1,
          filterType: 2,
          dynamicSource: [],
          values: [rowId],
        },
      ],
      relationWorksheetId: parentWorksheetId,
      getType: 7,
      status: 1,
      searchType: 1,
      controlId,
    }).then(result => {
      const row = _.find(result.data, { rowid: rowId });

      if (row) {
        const titleControl = _.find(_.get(control, 'relationControls'), i => i.attribute === 1) || {};
        const nameValue = titleControl ? row[titleControl.controlId] : undefined;

        if (!_.includes(relateRecordIds, row.rowid)) {
          this.props.onChange(row);
        }

        this.handleScanRelationLoaded({
          controlId,
          controlName,
          enumDefault,
          title: getCurrentValue(titleControl, nameValue, { type: 2 }),
          rowId: row.rowid,
          type: _.includes(relateRecordIds, row.rowid) ? '3' : undefined,
          msg: _.includes(relateRecordIds, row.rowid) ? _l('此记录已关联') : undefined,
        });
      } else {
        if (window.isMingDaoApp) {
          this.handleScanRelationLoaded({
            controlId,
            controlName,
            enumDefault,
            title: '',
            rowId: '',
            type: '2',
            msg: _l('无法关联，此记录不在可关联的范围内'),
          });
          return;
        }

        alert(_l('无法关联，此记录不在可关联的范围内'), 3);
      }
    });
  };
  handleRelateRow = (content: string) => {
    const currentWorksheetId = this.props.worksheetId;
    const { controlId, controlName, enumDefault } = _.get(this.props, 'control') || {};

    if (content.includes('worksheetshare') || content.includes('public/record')) {
      const shareId = (content.match(/\/worksheetshare\/(.*)/) || content.match(/\/public\/record\/(.*)/))![1];
      sheetAjax
        .getShareInfoByShareId({
          shareId,
        })
        .then(result => {
          result = result.data || {};
          if (currentWorksheetId === result.worksheetId) {
            this.getRowById(result);
          } else {
            if (window.isMingDaoApp) {
              this.handleScanRelationLoaded({
                controlId,
                controlName,
                enumDefault,
                title: '',
                rowId: '',
                type: '2',
                msg: _l('无法关联，此记录不在可关联的范围内'),
              });
              return;
            }

            alert(_l('无法关联，此记录不在可关联的范围内'), 3);
          }
        });
      return;
    } else {
      const result = content.match(/(?:^|\/)app\/([^/?#]+)\/([^/?#]+)\/(?:([^/?#]+)\/)?row\/([^/?#]+)\/?(?:[?#].*)?$/);

      if (result) {
        const [, appId, worksheetId, viewId, rowId] = result;
        const { scanlink } = _.get(this.props, 'control.advancedSetting') || {};

        if (appId && worksheetId && rowId) {
          if (scanlink !== '1') {
            return;
          }

          if (currentWorksheetId === worksheetId) {
            this.getRowById({
              appId,
              worksheetId,
              viewId,
              rowId,
            } as Parameters<Widgets['getRowById']>[0]);
          } else {
            if (window.isMingDaoApp) {
              this.handleScanRelationLoaded({
                controlId,
                controlName,
                enumDefault,
                title: '',
                rowId: '',
                type: '2',
                msg: _l('无法关联，此记录不在可关联的范围内'),
              });
              return;
            }

            alert(_l('无法关联，此记录不在可关联的范围内'), 3);
          }
        } else {
          this.props.onOpenRecordCardListDialog(content);
        }
      } else {
        this.props.onOpenRecordCardListDialog(content);
      }
    }
  };
  override render() {
    const { className, projectId, children, control } = this.props;
    return (
      <ScanQRCode
        className={className}
        projectId={projectId}
        control={control}
        disablePhoto={control.strDefault.split('')[1] === '1'}
        onScanQRCodeResult={this.handleRelateRow}
      >
        {children}
      </ScanQRCode>
    );
  }
}
