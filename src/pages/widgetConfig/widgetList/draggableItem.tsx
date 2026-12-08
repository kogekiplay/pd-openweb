import { useEffect } from 'react';
import { getEmptyImage } from 'react-dnd-html5-backend';
import { useDrag } from 'react-dnd';
import cx from 'classnames';
import _ from 'lodash';
import { v4 as uuidv4 } from 'uuid';
import { Icon } from 'ming-ui';
import { buriedUpgradeVersionDialog } from 'src/components/upgradeVersion';
import { DRAG_ITEMS } from '../config/Drag';
import { DEFAULT_DATA, WIDGETS_TO_API_TYPE_ENUM } from '../config/widget';
import { checkWidgetMaxNumErr, enumWidgetType } from '../util';
import addTabWidget from './addTabWidget';
import type { FormControl } from 'src/utils/controlTypes';

interface DraggableItemProps {
  item: { widgetName: string; icon: string; enumType: string; featureType?: string; featureId?: number };
  addWidget: (data: { controlId: string; type: number }, drop?: unknown, onAdded?: () => void) => void;
  allControls: FormControl[];
  setStyleInfo: (patch: { activeStatus: boolean; info: Record<string, unknown> }) => void;
  styleInfo?: { info?: { tabposition?: string } };
  globalSheetInfo: { projectId: string };
}

export default function DraggableItem(props: DraggableItemProps) {
  const { item, addWidget, allControls, setStyleInfo, styleInfo: { info = {} } = {}, globalSheetInfo } = props;
  const { widgetName, icon, enumType, featureType } = item;
  const isCustomWidget = enumType === 'CUSTOM';

  const handleAdd = (para?: unknown) => {
    if (featureType === '2') {
      buriedUpgradeVersionDialog(globalSheetInfo.projectId, item.featureId);
      return;
    }

    let data = {
      ...DEFAULT_DATA[enumType as keyof typeof DEFAULT_DATA],
      type: enumWidgetType[enumType],
      controlId: uuidv4(),
    };

    const needGuide = !_.find(allControls, i => i.type === 52) && _.get(data, 'type') === 52;

    if (needGuide) {
      addTabWidget({
        tabposition: info.tabposition,
        handleOk: (tempPosition, onClose) => {
          const callback = () => {
            setStyleInfo({
              activeStatus: false,
              info: Object.assign({}, info, { tabposition: tempPosition }),
            });
          };

          addWidget(data, para, callback);
          onClose();
        },
      });
      return;
    }

    const err = checkWidgetMaxNumErr(data, allControls);

    if (err) {
      alert(err, 3);
      return;
    }

    addWidget(data, para);
  };

  const [, drag, preview] = useDrag({
    type: _.includes(['SECTION'], enumType) ? DRAG_ITEMS.LIST_TAB : DRAG_ITEMS.LIST_ITEM,
    item: {
      enumType: enumType,
      type: _.includes(['SECTION'], enumType) ? DRAG_ITEMS.LIST_TAB : DRAG_ITEMS.LIST_ITEM,
      widgetType: WIDGETS_TO_API_TYPE_ENUM[enumType as keyof typeof WIDGETS_TO_API_TYPE_ENUM],
    },
    canDrag: () => {
      return !_.includes(['SECTION'], enumType);
    },

    previewOptions: { captureDraggingState: true },

    end(_obj, monitor) {
      const dropResult = monitor.getDropResult();
      if (!dropResult) return;
      handleAdd(dropResult);
    },
  });

  useEffect(() => {
    preview(getEmptyImage());
  }, [preview]);

  return (
    <li className={cx('widgetLi', { widgetCustom: isCustomWidget })} ref={el => { drag(el); }} onClick={handleAdd}>
      <div className="widgetItem">
        <i className={`icon-${icon}`}></i>
        <span>{widgetName}</span>
        {isCustomWidget && <Icon icon="ai-l" className="betaIcon" />}
      </div>
    </li>
  );
}
