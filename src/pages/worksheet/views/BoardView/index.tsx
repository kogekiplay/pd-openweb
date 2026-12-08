import { useEffect, useMemo, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import _ from 'lodash';
import * as baseAction from 'src/pages/worksheet/redux/actions';
import * as boardActions from 'src/pages/worksheet/redux/actions/boardView';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util';
import type { RootState } from 'src/redux/types';
import { getAdvanceSetting } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import CommonBoard from './CommonBoard';
import GroupBoard from './GroupBoard';
import { getViewSelectFields, hasSecondGroupControl } from './util';

type BoardProps = { controls?: FormControl[] | undefined; [key: string]: ApiPayload };

const BoardView = (props: BoardProps) => {
  const {
    viewId,
    worksheetId,
    view,
    initBoardViewData,
    cancelBoardRequests,
    navGroupFilters,
    controls: incomingControls,
    worksheetInfo,
    updateBoardViewSortedOptionKeys,
    sheetSwitchPermit,
  } = props;
  const controls = incomingControls!;
  const { viewControl } = view;
  const { groupsetting } = getAdvanceSetting(view);
  // 一级分组有字段，且未被删除
  const isFirstGroupValidField =
    viewControl &&
    _.find(setSysWorkflowTimeControlFormat(controls, sheetSwitchPermit), item => item.controlId === viewControl);
  // 二级分组字段id
  const controlId = useMemo(() => {
    return (safeParse(groupsetting)[0] || {}).controlId;
  }, [JSON.stringify(view.advancedSetting.groupsetting)]);
  // 二级分组的字段
  const control = _.find(controls, item => item.controlId === controlId) || {};
  const cache = useRef<{ prevColorId?: string | undefined }>({});
  // 二级分组字段是否有效
  const isValidField = !!control && getViewSelectFields(controls, worksheetInfo, view).find(o => o.value === controlId);
  // 是否有二级分组
  const hasSecondGroup = groupsetting && viewControl && isValidField && hasSecondGroupControl(groupsetting, controls);
  const [viewCardUpdateMap, setViewCardHeightMap] = useState<Record<string, number>>({});

  const updateBoardViewCard = (rowid: string, height: number) => {
    if (viewCardUpdateMap[rowid] === height) return;
    setViewCardHeightMap(prev => ({
      ...prev,
      [rowid]: height,
    }));
  };

  useEffect(() => () => cancelBoardRequests(), [viewId, worksheetId, cancelBoardRequests]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    if (
      cache.current.prevColorId &&
      view.advancedSetting.colorid &&
      view.advancedSetting.colorid !== cache.current.prevColorId
    ) {
      // 修改颜色字段时晚一点取, 不然返回的数据还是不包括新改的字段的值
      timeout = setTimeout(() => {
        initBoardViewData(view, hasSecondGroup);
      }, 200);
    } else {
      initBoardViewData(view, hasSecondGroup);
    }

    cache.current.prevColorId = view.advancedSetting.colorid;
    setViewCardHeightMap({});
    updateBoardViewSortedOptionKeys([]);
    return () => clearTimeout(timeout);
  }, [
    viewId,
    worksheetId,
    view.viewControl,
    view.coverCid,
    view.advancedSetting.navshow,
    JSON.stringify(view.advancedSetting.navfilters),
    view.advancedSetting.freezenav,
    view.advancedSetting.navempty,
    JSON.stringify(view.moreSort),
    view.advancedSetting.colorid,
    JSON.stringify(navGroupFilters),
    view.advancedSetting.navsorts,
    view.advancedSetting.customitems,
    view.advancedSetting.viewtitle,
    JSON.stringify(view.advancedSetting.groupsetting),
  ]);

  return isFirstGroupValidField && hasSecondGroup ? (
    <GroupBoard
      {...props}
      controlId={controlId}
      control={control}
      viewCardUpdateMap={viewCardUpdateMap}
      updateBoardViewCard={updateBoardViewCard}
    />
  ) : (
    <CommonBoard
      {...props}
      isFirstGroupValidField={isFirstGroupValidField}
      viewCardUpdateMap={viewCardUpdateMap}
      updateBoardViewCard={updateBoardViewCard}
    />
  );
};

const ConnectedBoardView = connect(
  (state: RootState) =>
    _.pick(state.sheet, [
      'boardView',
      'worksheetInfo',
      'filters',
      'controls',
      'sheetSwitchPermit',
      'sheetButtons',
      'navGroupFilters',
      'fieldShowCount',
      'updateBoardViewSortedOptionKeys',
    ]),
  dispatch => bindActionCreators({ ...boardActions, ...baseAction }, dispatch),
)(BoardView);

export default function Wrap(props: BoardProps) {
  return (
    <DndProvider key="board" context={window} backend={HTML5Backend}>
      <ConnectedBoardView {...props} />
    </DndProvider>
  );
}
