import type { RecordRow } from 'src/utils/controlTypes';
import RecordCardIO from 'mobile/RecordList/RecordCard/RecordCardIO';
import { isShowAddRecord } from 'worksheet/views/BoardView/util';
import AddRecordBtn from '../components/AddRecordBtn';

type GroupItemProps = Omit<React.ComponentProps<typeof AddRecordBtn>, 'itemFirstGroup' | 'secondGroupControl'> & {
  viewControl: Parameters<typeof isShowAddRecord>[2];
  items: { rawRow: string }[];
  groupKey: string;
  mapRowKey: string;
  openRecord: (position: { key: string; preRow: RecordRow }, row: RecordRow) => void;
  control: React.ComponentProps<typeof AddRecordBtn>['secondGroupControl'];
  list: React.ComponentProps<typeof AddRecordBtn>['itemFirstGroup'];
  allowOperation?: boolean | undefined;
  viewRootEl?: HTMLElement | null | undefined;
  delBoardViewRecord?: ((position: { key: string; rowId: RecordRow['rowid'] }) => void) | undefined;
};

const SecondGroupItem = (props: GroupItemProps) => {
  const {
    viewControl,
    items,
    groupKey,
    mapRowKey,
    view,
    worksheetInfo,
    sheetSwitchPermit,
    appId,
    controls,
    openRecord,
    control,
    boardData,
    secondGroupOpt,
    secondGroupControlId,
    list,
    addBoardViewRecord,
    viewData,
    allowOperation,
    viewRootEl,
    delBoardViewRecord,
  } = props;

  return (
    <div className="secondGroupItemWrap">
      {items.map((item, idx) => {
        const _row = safeParse(item.rawRow);
        return (
          <RecordCardIO
            key={`recordItem-${mapRowKey}-${idx}`}
            data={_row}
            view={view}
            appId={appId}
            projectId={worksheetInfo.projectId}
            controls={controls}
            allowAdd={worksheetInfo.allowAdd}
            sheetSwitchPermit={sheetSwitchPermit}
            viewRootEl={viewRootEl}
            onDeleteSuccess={() => delBoardViewRecord!({ key: groupKey, rowId: _row.rowid })}
            onClick={() =>
              openRecord(
                {
                  key: groupKey,
                  preRow: _row,
                },
                _row,
              )
            }
          />
        );
      })}
      {allowOperation && isShowAddRecord(worksheetInfo, list, viewControl, sheetSwitchPermit) && (
        <AddRecordBtn
          view={view}
          appId={appId}
          worksheetInfo={worksheetInfo}
          sheetSwitchPermit={sheetSwitchPermit}
          secondGroupControl={control}
          boardData={boardData}
          itemFirstGroup={list}
          secondGroupControlId={secondGroupControlId}
          secondGroupOpt={secondGroupOpt}
          addBoardViewRecord={addBoardViewRecord}
          viewData={viewData}
        />
      )}
    </div>
  );
};

export default SecondGroupItem;
