import React, { Fragment, lazy, Suspense } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Tooltip } from 'ming-ui/antd-components';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { WORKFLOW_SYSTEM_CONTROL } from 'src/pages/widgetConfig/config/widget';
import { SYS } from 'src/pages/widgetConfig/config/widget.js';
import { browserIsMobile } from 'src/utils/common';
import { controlState } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import './worksheetListShare.less';

const hiddenIds = WORKFLOW_SYSTEM_CONTROL.map(c => c.controlId);
const FILTER_CONTROLS_TYPE = [43, 51, 52, 49, 22, 47];
const LoadableRecordCard = lazy(() => import('src/components/recordCard'));
const LoadableMobileRecordInfoModal = lazy(() =>
  import('mobile/Record').then(component => ({
    default: component.RecordInfoModal,
  })),
);
const LoadableRecordInfoWrapper = lazy(() => import('worksheet/common/recordInfo/RecordInfoWrapper'));

class WorksheetListShare extends React.Component<any, any> {
  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      rowId: undefined,
    };
  }

  getCardControlsForTitle = (list: FormControl[]) => {
    let controls: FormControl[] = list;
    let titleControl = _.find(controls, c => c.attribute === 1) || {};

    let athterControl = _.filter(controls, c => c.attribute !== 1);

    let allControls: FormControl[] = [titleControl].concat(athterControl);
    return allControls;
  }; //根据showControls排序

  getSortAndVisible = (showControls: ApiPayload[], controls: ApiPayload[]) => {
    let list = [];

    if (showControls.length > 0) {
      list = showControls.map((scid: string) => _.find(controls, c => c.controlId === scid));
    } else {
      let sys = controls.filter((it: { controlId: string; }) => SYS.includes(it.controlId));
      let noSys = controls.filter((it: { controlId: string; }) => !SYS.includes(it.controlId));
      list = noSys.sort((a: { row: number; col: number; }, b: { row: number; col: number; }) => (a.row * 10 + a.col > b.row * 10 + b.col ? 1 : -1)).concat(sys);
    }

    list = list.filter((c: FormControl|undefined) => c && controlState(c).visible);

    if (!list.find((o: { attribute: number; }) => o.attribute === 1)) {
      list = list.concat({ ...controls.find((o: { attribute: number; }) => o.attribute === 1), noShowForShare: true });
    }

    return list;
  };
  closeDetail = () => {
    this.setState({
      rowId: undefined,
    });
  };

  override render() {
    const {
      cardControls,
      rowsList = [],
      shareId,
      viewSet = {},
      dataTitle = '',
      sheetSwitchPermit = [],
      viewIdForPermit,
      appId,
      worksheetId,
      viewName,
      worksheetName,
    } = this.props;
    const { rowId } = this.state;
    const RecordInfo = browserIsMobile() ? LoadableMobileRecordInfoModal : LoadableRecordInfoWrapper;
    let Controls = this.getSortAndVisible(viewSet.showControls || [], cardControls);
    Controls = Controls.filter(
(      item: { controlId: string; type: number; }) => !['uaid', 'daid'].concat(hiddenIds).includes(item.controlId) && !FILTER_CONTROLS_TYPE.includes(item.type),
    );
    let coverCidData = Controls.filter((item: { type: number; }) => item.type === 14);
    let showControls = Controls.filter((item: FormControl|undefined) => controlState(item).visible); // 排除附件的数据

    let showControlsNoTitle = showControls.filter((it: { attribute: number; }) => it.attribute !== 1); // 排除标题的数据

    let showControlsData = showControls
      .filter((o: ApiPayload) => !o.noShowForShare)
      .slice(0, 7)
      .map((item: { controlId: string }) => item.controlId);
    let showControlsMin = coverCidData.length
      ? showControlsNoTitle.slice(0, 2).map((item: { controlId: string }) => item.controlId)
      : showControlsData; // 下载附件权限

    const recordAttachmentSwitch = viewIdForPermit
      ? isOpenPermit(permitList.recordAttachmentSwitch, sheetSwitchPermit, viewIdForPermit)
      : true;
    return (
      <Fragment>
        <DocumentTitle title={[viewName, worksheetName].filter(o => !!o).join('-')} />

        <div
          className="recordCardListBox isPublicquery"
          style={{
            minHeight: document.documentElement.clientHeight - 100,
          }}
        >
          <div className="recordCardListHeader">
            <div
              style={{
                width: '100%',
                padding: 'var(--space-5) 0 0',
              }}
            >
              {rowsList.length ? _l('查询到%0个结果', rowsList.length) : _l('没有查询结果')}
            </div>

            {rowsList.length > 0 && (
              <div
                className={cx('flexRow', {
                  minW: coverCidData.length,
                })}
              >
                {this.getCardControlsForTitle(Controls)
                  .filter(item => ![43, 51, 52].includes(item.type!) && controlState(item).visible)
                  .slice(0, 7)
                  .map((control, i) => {
                    return (
                      <div
                        className={cx('controlName flex Hand', {
                          title: control.attribute,
                        })}
                        key={i}
                      >
                        {control.attribute === 1 ? (
                          <Tooltip placement="bottom" title={dataTitle}>
                            <i className="icon icon-ic_title"></i>
                          </Tooltip>
                        ) : (
                          <span className="ellipsis Bold Font12 textSecondary controlNameValue">
                            {control.controlName}
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
          <div className="recordCardList">
            {rowsList.map((record: { rowid: string }, i: React.Key|null|undefined) => {
              return (
                <Suspense key={i} fallback={null}>
                  <LoadableRecordCard
                    disableDownload={!recordAttachmentSwitch}
                    key={i}
                    from={window.innerWidth > 600 ? 2 : 3}
                    disabled={true}
                    coverCid={coverCidData.length ? coverCidData[0].controlId : null}
                    showControls={window.innerWidth > 600 ? showControlsData : showControlsMin}
                    controls={Controls.filter((o: { controlId: string; }) => !['uaid', 'daid'].includes(o.controlId))}
                    data={record}
                    shareId={shareId}
                    selected={false}
                    onClick={() =>
                      this.setState({
                        rowId: record.rowid,
                      })
                    }
                  />
                </Suspense>
              );
            })}
          </div>
        </div>

        {rowId &&
          (browserIsMobile() ? (
            <Suspense fallback={null}>
              <RecordInfo
                className="full"
                visible
                appId={appId}
                worksheetId={worksheetId}
                viewId={viewIdForPermit}
                rowId={rowId}
                onClose={this.closeDetail}
                editable={false}
              />
            </Suspense>
          ) : (
            <Suspense fallback={null}>
              <RecordInfo
                sheetSwitchPermit={sheetSwitchPermit}
                viewId={viewIdForPermit}
                allowAdd={false}
                from={2}
                visible
                recordId={rowId}
                worksheetId={worksheetId}
                hideRecordInfo={this.closeDetail}
                appId={appId}
                allowEdit={false}
              />
            </Suspense>
          ))}
      </Fragment>
    );
  }
}

export default WorksheetListShare;
