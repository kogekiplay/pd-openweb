import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import { Popover } from 'antd';
import _ from 'lodash';
import moment from 'moment';
import SheetContext from 'worksheet/common/Sheet/SheetContext';
import { RECORD_COLOR_SHOW_TYPE } from 'worksheet/constants/enum';
import { getEmbedValue } from 'src/components/Form/core/formUtils/helper';
import { permitList } from 'src/pages/FormSet/config';
import { isOpenPermit } from 'src/pages/FormSet/util';
import { SYS_CONTROLS_WORKFLOW } from 'src/pages/widgetConfig/config/widget.js';
import { transferValue } from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/util';
import EditableCard from 'src/pages/worksheet/views/components/EditableCard.jsx';
import { embedUrlSegment } from 'src/pages/worksheet/views/CustomWidgetView/valueBoundary';
import { getRecordAttachments } from 'src/pages/worksheet/views/util.js';
import { RENDER_RECORD_NECESSARY_ATTR } from 'src/pages/worksheet/views/util.js';
import { getAdvanceSetting, isTimeStyle } from 'src/utils/control';
import type { FormControl, RecordRow } from 'src/utils/controlTypes';
import type { WorksheetBase, WorksheetInfo, WorksheetView } from 'src/pages/worksheet/types';
import { getRecordColorConfig } from 'src/utils/record';
import { CARD_WIDTH } from './constants';
import { isEmojiCharacter } from './util';

type CalendarRow = RecordRow & {
  allowdelete?: boolean | undefined;
  info?: { begin?: string; end?: string; startData?: FormControl; endData?: FormControl } | undefined;
};

interface EventMountArg {
  el: HTMLElement;
  event: { allDay: boolean; extendedProps?: unknown; _def?: { extendedProps?: CalendarRow } };
}

interface CalendarEventColors {
  stringColor?: string | undefined;
  backgroundColor?: string | undefined;
  borderColor?: string | undefined;
  textColor?: string | undefined;
  recordColor?: unknown;
}

type CalendarRecordView = WorksheetView & { coverCid?: string | undefined };

interface CalendarCardContext {
  info: EventMountArg;
  currentView: CalendarRecordView;
  controls: FormControl[];
  worksheetInfo: WorksheetInfo;
  base: WorksheetBase;
  sheetSwitchPermit: Parameters<typeof isOpenPermit>[1];
  isCharge: boolean;
  eventClick: () => void;
  getButtonsCheckStatus: () => unknown;
}

interface CalendarCardActions {
  sheetButtons?: unknown[] | undefined;
  printList?: unknown[] | undefined;
  views?: WorksheetView[] | undefined;
  refresh: () => void;
  refreshEventList: () => void;
}

type CalendarCardProps = CalendarCardContext & CalendarCardActions & { isMove?: boolean | undefined };

const EventCardContent = ({
  info,
  currentView = {},
  controls,
  worksheetInfo,
  base,
  sheetSwitchPermit,
  isCharge,
  sheetButtons = [],
  printList = [],
  eventClick,
  getButtonsCheckStatus,
  ...props
}: CalendarCardProps) => {
  // 准备卡片数据
  const item = _.cloneDeep(_.get(info, 'event.extendedProps')) as unknown as CalendarRow;

  if (item?.info?.begin && item[item.info.begin]) {
    item[item.info.begin] = isTimeStyle(_.get(item, 'info.startData'))
      ? moment(item[item.info.begin])
      : item[item.info.begin];
  }

  if (item?.info?.end && item[item.info.end]) {
    item[item.info.end] = isTimeStyle(_.get(item, 'info.endData')) ? moment(item[item.info.end]) : item[item.info.end];
  }

  const coverCid = currentView.coverCid || _.get(worksheetInfo, 'advancedSetting.coverid');
  let formData = controls.map((o: FormControl) => ({ ...o, value: item[o.controlId!] }));
  const { coverImage, allAttachments } = getRecordAttachments(item[coverCid!]);
  const { viewId, appId, worksheetId, groupId } = base;
  let coverData = { ...(controls.find((it: FormControl) => it.controlId === coverCid) || {}), value: item[coverCid!] };

  if (coverData.type === 45) {
    let dataSource = transferValue(coverData.value);
    let urlList: string[] = [];
    dataSource.forEach(o => {
      if (o.staticValue) {
        urlList.push(o.staticValue);
      } else {
        urlList.push(
          embedUrlSegment(
            getEmbedValue(
              {
                projectId: worksheetInfo.projectId,
                appId,
                groupId,
                worksheetId,
                viewId,
                recordId: item.rowid,
              },
              o.cid,
            ),
          ),
        );
      }
    });
    coverData = { ...coverData, value: urlList.join('') };
  }

  const formDataForCard = (row: RecordRow) => {
    const { displayControls = [] } = currentView;
    const parsedRow = row;
    const arr = [];

    const titleControl = controls.find((o: FormControl) => o.attribute === 1);

    if (titleControl) {
      arr.push({
        ..._.pick(titleControl, RENDER_RECORD_NECESSARY_ATTR),
        value: parsedRow[titleControl.controlId!],
      });
    }

    const isShowWorkflowSys = isOpenPermit(permitList.sysControlSwitch, sheetSwitchPermit);
    let displayControlsCopy = !isShowWorkflowSys
      ? displayControls.filter(it => !_.includes(SYS_CONTROLS_WORKFLOW, it))
      : displayControls;

    displayControlsCopy.forEach(id => {
      const currentControl = _.find(controls, ({ controlId }) => controlId === id);

      if (currentControl) {
        const value = parsedRow[id];
        arr.push({ ..._.pick(currentControl, RENDER_RECORD_NECESSARY_ATTR), value });
      }
    });
    return arr;
  };

  const data = {
    coverData,
    coverImage,
    allAttachments,
    allowEdit: false,
    allowDelete: item.allowdelete,
    rawRow: item,
    recordColorConfig: getRecordColorConfig(currentView as Parameters<typeof getRecordColorConfig>[0]),
    fields: formDataForCard(item),
    formData,
    rowId: item.rowid,
  };

  return (
    <div className="cardCon" style={{ width: '300px' }} onClick={eventClick}>
      <SheetContext.Provider
        value={{
          isCharge,
          projectId: worksheetInfo.projectId,
          appId,
          groupId,
          worksheetId,
          config: { props },
          isRequestingRelationControls: worksheetInfo.isRequestingRelationControls,
          controls,
          view: currentView,
          sheetButtons,
          printList,
          sheetSwitchPermit,
        }}
      >
        <EditableCard
          type="board"
          showNull={true}
          data={data}
          hoverShowAll
          canDrag={false}
          isCharge={isCharge}
          currentView={{ ...currentView, appId, worksheetId, groupId, projectId: worksheetInfo.projectId }}
          buttonsCheckStatus={getButtonsCheckStatus()}
          allowCopy={worksheetInfo.allowAdd}
          allowRecreate={worksheetInfo.allowAdd}
          sheetSwitchPermit={sheetSwitchPermit}
          editTitle={() => {}}
          onCopySuccess={() => {
            props.refresh();
            props.refreshEventList();
          }}
          onDelete={() => {
            props.refresh();
            props.refreshEventList();
          }}
        />
      </SheetContext.Provider>
    </div>
  );
};

const EventCard = ({
  info,
  currentView,
  controls,
  worksheetInfo,
  base,
  sheetSwitchPermit,
  isCharge,
  sheetButtons = [],
  printList = [],
  views,
  eventClick,
  isMove,
  getButtonsCheckStatus,
  ...props
}: CalendarCardProps) => {
  const { event, el } = info;
  const eventEl = el;
  const [visible, setVisible] = useState(false);
  const [offsetX, setOffsetX] = useState(0);
  const hoverRef = useRef<HTMLDivElement | null>(null);

  const { stringColor, backgroundColor, borderColor, textColor, recordColor } = _.get(event, 'extendedProps', {}) as CalendarEventColors;
  const colortype = getAdvanceSetting(currentView).colortype || RECORD_COLOR_SHOW_TYPE.BG;

  useEffect(() => {
    if (!_.get(event, ['extendedProps', 'editable'])) {
      eventEl.style.cursor = 'not-allowed';
    }

    const titleEl = eventEl.querySelector<HTMLElement>('.fc-event-title');

    if (titleEl) {
      titleEl.style.setProperty('color', textColor!, 'important');
      const mark = _.get(event, ['extendedProps', 'mark']);
      const title = _.get(event, 'title', '');

      if (mark) {
        const markSpan = document.createElement('span');
        markSpan.className = `mLeft10 Normal markTxt ${isEmojiCharacter(mark) ? '' : 'Alpha4'}`;
        markSpan.textContent = mark;

        titleEl.innerHTML = '';
        titleEl.appendChild(document.createTextNode(title));
        titleEl.appendChild(markSpan);
      } else {
        titleEl.textContent = title;
      }

      if (event.allDay) {
        titleEl.style.fontWeight = 'bold';
      }
    }

    /* 【列表视图不铺底、不描边】这里是行内 `!important`，CSS 那边盖不住，只能在源头分叉。
       月/周/日里事件是一张张卡片，整块铺浅色底、四周描边是对的；
       但列表是一行接一行的密集清单，每行都铺底会连成一大片色块，行与行的边界反而没了
       （考勤这类表一天 90 行，实测就是一整屏浅蓝）。
       列表按惯例（FullCalendar 自己的列表视图也是这么做的）把颜色收成左侧一根色条，
       行背景交给 index.less 的斑马/hover。 */
    const isListView = String(_.get(info, ['view', 'type'], '')).indexOf('list') === 0;

    if (isListView) {
      ['Top', 'Bottom', 'Right'].forEach(side => {
        eventEl.style.removeProperty(`border-${side.toLowerCase()}`);
      });
      eventEl.style.removeProperty('background-image');
      eventEl.style.removeProperty('background-color');
      // 没配记录颜色时也留 3px 透明占位，否则有色/无色两种行的文字会差 3px，一列字看着是歪的
      eventEl.style.borderLeft = recordColor ? `3px solid ${stringColor}` : '3px solid transparent';
      return;
    }

    ['Top', 'Bottom', 'Left', 'Right'].forEach(side => {
      eventEl.style[`border${side}` as 'borderTop' | 'borderBottom' | 'borderLeft' | 'borderRight'] = `1px solid ${borderColor}`;
    });
    eventEl.style.setProperty('background-color', 'var(--color-background-primary)', 'important');
    if (colortype !== RECORD_COLOR_SHOW_TYPE.LINE || !recordColor) {
      eventEl.style.setProperty(
        'background-image',
        `linear-gradient(${backgroundColor}, ${backgroundColor})`,
        'important',
      );
    } else {
      eventEl.style.removeProperty('background-image');
    }

    if ([RECORD_COLOR_SHOW_TYPE.LINE, RECORD_COLOR_SHOW_TYPE.LINE_BG].includes(colortype) && recordColor) {
      eventEl.style.borderLeft = `4px solid ${stringColor}`;
    }
  }, [eventEl, event, currentView, info, stringColor, backgroundColor, borderColor, colortype, recordColor]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!hoverRef.current) return;

    const timebarRect = hoverRef.current.getBoundingClientRect();
    const timebarWidth = timebarRect.width;

    if (timebarWidth > CARD_WIDTH) {
      const mouseX = e.clientX - timebarRect.left;
      let cardLeft = mouseX - CARD_WIDTH / 2;

      if (cardLeft < 0) {
        cardLeft = 0;
      } else if (cardLeft + CARD_WIDTH > timebarWidth) {
        cardLeft = timebarWidth - CARD_WIDTH;
      }

      setOffsetX(cardLeft);
    } else {
      setOffsetX(0);
    }
  };

  return (
    <Popover
      content={
        <EventCardContent
          info={info}
          currentView={{
            ...currentView,
            displayControls: _.uniq([
              _.get(info, 'event._def.extendedProps.info.begin')!,
              _.get(info, 'event._def.extendedProps.info.end')!,
              ...currentView.displayControls!,
            ]),
          }}
          controls={controls}
          worksheetInfo={worksheetInfo}
          base={base}
          sheetSwitchPermit={sheetSwitchPermit}
          isCharge={isCharge}
          sheetButtons={sheetButtons}
          printList={printList}
          views={views}
          {...props}
          eventClick={eventClick}
          getButtonsCheckStatus={getButtonsCheckStatus}
        />
      }
      align={{
        offset: [offsetX, 5],
      }}
      zIndex={100}
      arrow={false}
      title={undefined}
      trigger="hover"
      // trigger="click"
      placement="topLeft"
      classNames={{ root: 'event-card-popover calendarPopoverWrap' }}
      open={visible && !isMove}
      onOpenChange={visible => {
        setVisible(visible);
      }}
      destroyOnHidden
    >
      <div
        ref={hoverRef}
        className="event-hover-area"
        style={{
          width: '100%',
          height: '100%',
          position: 'absolute',
          top: 0,
          left: 0,
          pointerEvents: 'auto',
        }}
        onMouseMove={_.throttle(handleMouseMove, 50)}
      />
    </Popover>
  );
};

export const eventDidMount = (
  info: EventMountArg,
  currentView: CalendarRecordView,
  controls: FormControl[],
  worksheetInfo: WorksheetInfo,
  base: WorksheetBase,
  sheetSwitchPermit: CalendarCardContext['sheetSwitchPermit'],
  isCharge: boolean,
  props: CalendarCardActions,
  eventClick: () => void,
  isMove: boolean | undefined,
  getButtonsCheckStatus: CalendarCardContext['getButtonsCheckStatus'],
) => {
  const container = document.createElement('div');
  container.className = `custom-card-container_${_.get(info, 'event.extendedProps.rowid')}`;
  info.el.appendChild(container);

  const root = createRootWithAntdConfig(container);

  root.render(
    <EventCard
      key={`custom-card_${_.get(info, 'event.extendedProps.rowid')}`}
      isMove={isMove}
      info={info}
      currentView={currentView}
      controls={controls}
      worksheetInfo={worksheetInfo}
      base={base}
      sheetSwitchPermit={sheetSwitchPermit}
      getButtonsCheckStatus={getButtonsCheckStatus}
      isCharge={isCharge}
      eventClick={eventClick}
      {...props}
    />,
  );

  return () => {
    root.unmount();
    container.remove();
  };
};
