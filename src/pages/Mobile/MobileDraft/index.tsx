import { Fragment, useEffect, useState } from 'react';

import { Popup } from 'antd-mobile';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import worksheetAjax from 'src/api/worksheet';
import { openMobileRecordInfo } from 'src/pages/Mobile/Record';
import { updateDraftTotalInfo } from 'src/pages/worksheet/common/WorksheetDraft/utils';
import DraftList from './DraftList';
import type { FormControl } from 'src/utils/controlTypes';
import OptionalRouter from 'src/router/OptionalRouter';

const ModalWrap = styled(Popup)`
  .mobileContainer {
    padding-top: 25px;
  }
  .adm-popup-body {
    color: var(--color-text-title) !important;
    background-color: var(--color-background-secondary);
    padding-bottom: env(safe-area-inset-bottom, 0px);
    box-sizing: border-box;
  }
`;

const DraftEntry = styled.div`
  position: relative;
  margin-right: 18px;
  padding-top: 3px;
`;

const TotalNumWrap = styled.span`
  background-color: var(--color-border-secondary);
  padding: 2px 6px;
  border-radius: var(--radius-pill);
`;

type DraftEntry = { rowid: string; [key: string]: any };
type DraftTotal = { updateDraftTotal?: ((total: number) => void) | undefined };
type MobileDraftProps = {
  appId: string;
  controls?: FormControl[] | undefined;
  worksheetInfo?: any;
  worksheetId: string;
  sheetSwitchPermit?: any;
  mobileFilledByAiMap?: any;
  [key: string]: any;
};

function MobileDraftList(props: MobileDraftProps & DraftTotal) {
  const {
    visible,
    onCancel = () => {},
    appId,
    worksheetId,
    addNewRecord, // 提交草稿新增记录
    worksheetInfo = {},
    updateDraftTotal = () => {},
  } = props;
  const [draftData, setDraftDataList] = useState<DraftEntry[]>([]);

  const getDraftData = () => {
    worksheetAjax
      .getFilterRows({
        appId,
        worksheetId: worksheetId || worksheetInfo.worksheetId,
        getType: 21,
      })
      .then(res => {
        setDraftDataList(res.data as DraftEntry[]);
        updateDraftTotal!(res.data!.length);
      });
  };

  useEffect(() => {
    getDraftData();
  }, []);

  return (
    <OptionalRouter>
      <ModalWrap onClose={onCancel} visible={visible} className="mobileModal full">
        <div className="flexColumn h100">
          <div className="flexRow valignWrapper pTop15 pLeft20 pRight20 pBottom8">
            <div className="flex Font15 textTertiary leftAlign ellipsis">{_l('共%0条', draftData.length)}</div>
            <Icon
              icon="cancel"
              className="Font22 textTertiary"
              style={{
                minWidth: 36,
                minHeight: 36,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '-6px -6px -6px 0',
              }}
              onClick={onCancel}
            />
          </div>
          <DraftList
            draftData={draftData}
            appId={appId}
            worksheetId={worksheetId}
            worksheetInfo={worksheetInfo}
            addNewRecord={addNewRecord}
            getDraftData={getDraftData}
            updateDraftList={(rowId: string, rowData: DraftEntry | undefined) => {
              let data = _.clone(draftData);

              if (!rowData) {
                data = data.filter(it => it.rowid !== rowId);
              } else {
                const index = _.findIndex(data, it => it.rowid === rowId);
                data[index] = rowData!;
              }

              updateDraftTotal(data.length);
              setDraftDataList(data);

              if (rowId && _.get(worksheetInfo, 'advancedSetting.subafter') === '3') {
                openMobileRecordInfo({
                  className: 'full',
                  appId: appId,
                  worksheetId: worksheetId,
                  rowId: rowId,
                  viewId: _.get(worksheetInfo, 'advancedSetting.subview'),
                  from: 3,
                  enablePayment: worksheetInfo.enablePayment,
                  filledByAiMap: props.mobileFilledByAiMap,
                });
              }
            }}
          />
        </div>
      </ModalWrap>
    </OptionalRouter>
  );
}

export default function MobileDraft(props: MobileDraftProps) {
  const { appId, controls = [], worksheetInfo, worksheetId, sheetSwitchPermit, ...rest }: { controls?: FormControl[] | undefined; [key: string]: any } = props;
  const [visible, setVisible] = useState(false);
  const [total, setTotal] = useState(_.get(window, `draftTotalNumInfo[${worksheetId}]`));

  // 获取草稿箱计数
  const loadDraftDataCount = () => {
    if (window.draftTotalNumInfo && window.draftTotalNumInfo[worksheetId]) return;

    // 【不能用 getFilterRowsTotalNum】服务端那个接口不认 getType，
    // 返回的是整张表的记录数 —— 详见 WorksheetDraft/index.tsx 同一处的实测记录。
    worksheetAjax
      .getFilterRows({
        appId,
        worksheetId,
        getType: 21,
        pageIndex: 1,
        pageSize: 1,
      })
      .then(res => {
        const total = Number(_.get(res, 'count')) || 0;
        updateDraftTotalInfo({ worksheetId, total });
        setTotal(total);
      });
  };

  useEffect(() => {
    loadDraftDataCount();
  }, []);

  if (_.get(worksheetInfo, 'advancedSetting.closedrafts') === '1' && !Number(total)) {
    return null;
  }

  return (
    <Fragment>
      {total ? (
        <DraftEntry
          onClick={() => {
            setVisible(true);
          }}
        >
          <Icon icon="drafts_approval" className="Font20 textTertiary pointer mTop4" />
          <span className="TxtTop mLeft5 Font13 textSecondary">{_l('草稿箱')}</span>
          {total ? <TotalNumWrap className="TxtTop mLeft5 textPrimary Font13">{total}</TotalNumWrap> : ''}
        </DraftEntry>
      ) : (
        ''
      )}

      <MobileDraftList
        {...rest}
        visible={visible}
        appId={appId}
        worksheetId={worksheetInfo.worksheetId}
        controls={controls}
        worksheetInfo={worksheetInfo}
        onCancel={() => setVisible(false)}
        sheetSwitchPermit={sheetSwitchPermit}
        updateDraftTotal={(total: number) => {
          setTotal(total);
          updateDraftTotalInfo({ worksheetId, total });
        }}
      />
    </Fragment>
  );
}
