import { Fragment, useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, ScrollView } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { RecordInfoModal } from 'mobile/Record';
import { SHEET_VIEW_HIDDEN_TYPES } from 'worksheet/constants/enum';
import { SYSTEM_ENUM } from 'src/components/Form/core/config';
import CellControl from 'src/pages/worksheet/components/CellControls';
import { controlState, getTitleTextFromControls } from 'src/utils/control';

import type { RecordRow } from 'src/utils/controlTypes';

import type { FormControl } from 'src/utils/controlTypes';

type DraftRow = RecordRow;

const Wrap = styled.div`
  &.recordCardContent {
    padding: 5px var(--space-3);
    margin: 0 10px 10px;
    background-color: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-sm);
    position: relative;
    overflow: hidden;
    .controlWrapper {
      margin-bottom: 5px;
      display: flex;
      flex-direction: row;
      align-items: center;
    }
    .deleteRecord {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      color: var(--color-error-text);
      font-size: 22px;
      right: 3px;
      bottom: 3px;
    }
    .emptyTag {
      border-radius: var(--radius-sm);
      display: inline-block;
      width: 12px;
      height: 3px;
      background-color: var(--color-border-secondary);
    }
  }
`;

export default function DraftList(props: { draftData?: DraftRow[]; [prop: string]: any }) {
  const {
    draftData = [],
    appId,
    worksheetId,
    worksheetInfo = {},
    addNewRecord = () => {},
    updateDraftList = () => {},
    getDraftData = () => {},
  } = props;
  const {
    template: { controls = [] },
    switches,
  } = worksheetInfo;
  const [currentRowId, setCurrentRowId] = useState('');

  const handleDelete = (e: import('react').MouseEvent, data: DraftRow) => {
    e.stopPropagation();
    worksheetAjax
      .deleteWorksheetRows({
        appId,
        worksheetId,
        rowIds: [data.rowid],
        deleteType: 21,
      })
      .then(res => {
        if (res.successCount === 1) {
          alert(_l('删除草稿成功'));
          updateDraftList(data.rowid);
        } else {
          alert(_l('删除草稿失败'), 2);
        }
      });
  };

  const renderRecordItem = (data: DraftRow) => {
    const titleText = getTitleTextFromControls(controls, data);
    const displayControls = controls.filter(
      (item: FormControl) =>
        !_.includes([...SHEET_VIEW_HIDDEN_TYPES, 47], item.type) &&
        !_.includes(SYSTEM_ENUM, item.controlId) &&
        controlState(item, 2).visible,
    );
    const utimeControl = controls.find((v: FormControl) => _.includes(['utime'], v.controlId));
    const showControls = displayControls
      .filter((it: FormControl) => !it.attribute)
      .filter((it: FormControl) => !_.includes(['utime'], it.controlId))
      .slice(0, 2)
      .concat(utimeControl ? utimeControl : []);

    return (
      <Wrap key={data.rowid} className="recordCardContent" onClick={() => setCurrentRowId(data.rowid!)}>
        <div className="flexRow valignWrapper mBottom5">
          <div className="textPrimary Blod Font14 ellipsis">{titleText}</div>
        </div>
        {showControls.map((control: FormControl) => {
          return (
            <div className="controlWrapper" key={`${data.rowid}-${control.controlId}`}>
              <div className="controlName ellipsis textTertiary mRight10">{control.controlName}</div>
              <div className="controlContent ellipsis">
                {data[control.controlId!] ? (
                  <CellControl
                    rowHeight={34}
                    cell={Object.assign({}, control, { value: data[control.controlId!] })}
                    row={data}
                    worksheetId={worksheetId}
                    sheetSwitchPermit={switches}
                    from={21}
                    className={'w100'}
                    appId={appId}
                    disableDownload={true}
                  />
                ) : (
                  <div className="emptyTag"></div>
                )}
              </div>
            </div>
          );
        })}
        <div className="deleteRecord" onClick={e => handleDelete(e, data)}>
          <Icon icon="trash" />
        </div>

        {!!currentRowId && (
          <RecordInfoModal
            className="full"
            allowEmptySubmit
            visible={!!currentRowId}
            appId={appId}
            worksheetId={worksheetId}
            rowId={currentRowId}
            sheetSwitchPermit={switches}
            worksheetInfo={worksheetInfo}
            getDataType={21}
            from={21}
            onClose={() => {
              getDraftData();
              setCurrentRowId('');
            }}
            updateDraftList={updateDraftList}
            addNewRecord={addNewRecord}
          />
        )}
      </Wrap>
    );
  };

  return (
    <Fragment>
      {_.isEmpty(draftData) ? (
        <div className="withoutRows flexColumn alignItemsCenter justifyContentCenter">
          <Icon icon="drafts_approval" />
          <div className="text">{_l('暂无记录')}</div>
        </div>
      ) : (
        <ScrollView className="flex" onScrollEnd={() => {}}>
          {draftData.map(item => renderRecordItem(item))}
        </ScrollView>
      )}
    </Fragment>
  );
}
