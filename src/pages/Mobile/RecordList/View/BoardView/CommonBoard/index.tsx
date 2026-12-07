import { Fragment, useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { ScrollView } from 'ming-ui';
import GroupByControl from 'mobile/components/GroupByControl';
import { dealBoardViewData } from 'worksheet/views/BoardView/util';
import { getCardWidth } from 'src/utils/worksheet';
import RecordList from './RecordList';
import './index.less';

const GroupBoardWrap = styled.div`
  .groupHeaderItemWrap,
  .commonGroupItemWrap {
    width: ${props => `${props.width}px`};
  }
`;

type BoardRecordProps = import('react').ComponentProps<typeof RecordList>;

interface CommonBoardProps {
  appId: BoardRecordProps['appId'];
  controls: import('src/utils/controlTypes').FormControl[];
  view: BoardRecordProps['view'];
  boardView: { boardData: BoardRecordProps['boardData']; boardViewRecordCount: Record<string, number | undefined> };
  worksheetInfo?: BoardRecordProps['worksheetInfo'];
  sheetSwitchPermit: BoardRecordProps['sheetSwitchPermit'];
  worksheetId?: string | undefined;
  viewId?: string | undefined;
  getSingleBoardGroup: BoardRecordProps['getSingleBoardGroup'];
  openRecord: BoardRecordProps['openRecord'];
  addBoardViewRecord: BoardRecordProps['addBoardViewRecord'];
  delBoardViewRecord: BoardRecordProps['delBoardViewRecord'];
  loadBoardViewNextGroup: (options: { callback: () => void }) => void;
}

const CommonBoard = (props: CommonBoardProps) => {
  const {
    appId,
    controls,
    view,
    boardView,
    worksheetInfo = {},
    sheetSwitchPermit,
    worksheetId,
    viewId,
    getSingleBoardGroup,
    openRecord,
    addBoardViewRecord,
    loadBoardViewNextGroup,
  } = props;
  const scrollViewRef = useRef<import('react').ElementRef<typeof ScrollView>>(null);

  const { boardData, boardViewRecordCount } = boardView;
  const viewData = dealBoardViewData({ view, controls, data: boardData });

  // 一级分组字段ids
  const { viewControl } = view;

  const [pending, setPending] = useState(false);
  const [viewport, setViewport] = useState<HTMLElement | object | null>(null);

  const selectControl = () => {
    return _.find(controls, item => item.controlId === viewControl);
  };

  const onReachHorizontalEdge = ({ direction }: { direction: string }) => {
    if (direction === 'right' && !pending) {
      setPending(true);
      loadBoardViewNextGroup({
        callback: () => setPending(false),
      });
    }
  };

  const renderBoardTitle = () => {
    return (
      <Fragment>
        {(viewData as Array<BoardRecordProps['itemFirstGroup'] & { name?: string }>).map(item => {
          if (item.key === '-1' && !item.rows?.length) return undefined;
          return (
            <div key={item.key} className="groupHeaderItemWrap">
              <GroupByControl
                canFold={false}
                appId={appId}
                worksheetId={worksheetId}
                viewId={viewId}
                control={selectControl()}
                groupKey={item.key}
                count={boardViewRecordCount[item.key] || 0}
                customEmptyName={item.key === '-1' ? _l('未指定') : ''}
                {..._.pick(item, ['name'])}
              />
            </div>
          );
        })}
      </Fragment>
    );
  };

  const renderGroupBoardContent = () => {
    return (
      <Fragment>
        {(viewData as Array<BoardRecordProps['itemFirstGroup'] & { name?: string }>).map(item => {
          if (item.key === '-1' && !item.rows?.length) return undefined;
          return (
            <RecordList
              key={`recordItem-${item.key}`}
              itemFirstGroup={item}
              view={view}
              appId={appId}
              worksheetId={worksheetId}
              controls={controls}
              sheetSwitchPermit={sheetSwitchPermit}
              worksheetInfo={worksheetInfo}
              getSingleBoardGroup={getSingleBoardGroup}
              openRecord={openRecord}
              boardData={boardData}
              addBoardViewRecord={addBoardViewRecord}
              viewData={viewData}
              viewRootEl={viewport as BoardRecordProps['viewRootEl']}
              {..._.pick(props, ['delBoardViewRecord'])}
            />
          );
        })}
      </Fragment>
    );
  };

  useEffect(() => {
    if (scrollViewRef.current) {
      const viewport = scrollViewRef.current.getScrollInfo()!.viewport || {};
      setViewport(viewport);
    }
  }, []);

  return (
    <GroupBoardWrap
      className="mobileCommonBoardWrap"
      width={(view as BoardRecordProps['view'] & { advancedSetting?: { cardwidth?: string } })?.advancedSetting?.cardwidth ? getCardWidth(view) : 280}
    >
      <ScrollView
        className="commonBoardScroll"
        ref={scrollViewRef}
        enableSwipeBack={false}
        allowance={50}
        options={{ overflow: { y: 'hidden' } }}
        springBackMode="disableSpringBackX"
        onReachHorizontalEdge={onReachHorizontalEdge}
      >
        <div className="scaleContainer">
          <div className="scaleContent">
            <div className="commonBoardHeader">{renderBoardTitle()}</div>
            <div className="commonBoardContent">{renderGroupBoardContent()}</div>
          </div>
        </div>
      </ScrollView>
    </GroupBoardWrap>
  );
};

export default CommonBoard;
