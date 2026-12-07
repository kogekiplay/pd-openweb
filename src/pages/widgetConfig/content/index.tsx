import type { FormControl } from 'src/utils/controlTypes';

interface ContentProps {
  allControls: FormControl[];
  globalSheetInfo?: any;
  isRecycle?: boolean | undefined;
  activeWidget?: FormControl | undefined;
  setActiveWidget: (widget: FormControl) => void;
  styleInfo?: { activeStatus?: boolean | undefined } | undefined;
  setStyleInfo: (style: { activeStatus: boolean }) => void;
  [key: string]: any;
}

import { useEffect } from 'react';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { DndProvider } from 'react-dnd';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import ClickAway from 'ming-ui/components/ClickAway';
import { useGlobalStore } from 'src/common/GlobalStore';
import WidgetDisplay from '../widgetDisplay';
import WidgetList from '../widgetList';
import WidgetSetting from '../widgetSetting';
import { DrawerWrap } from '../widgetSetting/content/styled';

const ClickAwayable = ClickAway;
const originFixedInfo = {
  widgetPanelFixed: true,
  settingPanelFixed: true,
};

export default function Content(props: ContentProps) {
  const { globalSheetInfo = {}, isRecycle, activeWidget = {}, setActiveWidget, styleInfo = {}, setStyleInfo } = props;
  const { store: { mingoCreateWorksheetAction, mingoIsCreatingWorksheetStatus } = {} } = useGlobalStore({ optional: true }) || {};
  const [fixedInfo, setPanelFixed] = useSetState(originFixedInfo);
  const [{ widgetVisible, settingVisible }, setVisible] = useSetState({
    widgetVisible: false,
    settingVisible: false,
  });

  const { widgetPanelFixed, settingPanelFixed } = fixedInfo;

  useEffect(() => {
    if (mingoCreateWorksheetAction) {
      setPanelFixed({ widgetPanelFixed: false, settingPanelFixed: false });
      setVisible({ widgetVisible: false, settingVisible: false });
      return;
    }

    const tempInfo = safeParse(
      window.localStorage.getItem(`worksheetPanelFixed-${globalSheetInfo.worksheetId}`) || '{}',
    );
    const newInfo = !_.isEmpty(tempInfo) ? tempInfo : originFixedInfo;
    setPanelFixed({ ...newInfo });
    if (newInfo.settingPanelFixed) setVisible({ settingVisible: true });
  }, [globalSheetInfo.worksheetId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { key, metaKey, ctrlKey } = e;

      if (!widgetPanelFixed && (window.isMacOs ? metaKey : ctrlKey) && key === '/') {
        e.preventDefault();
        setVisible({ widgetVisible: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [widgetPanelFixed]);

  useEffect(() => {
    setTimeout(() => {
      if (!_.isEmpty(activeWidget) && !settingVisible && !window.lastAddWidgetsTriggerByMingo) {
        setVisible({ settingVisible: true });
      }

      delete window.lastAddWidgetsTriggerByMingo;
    }, 100);
  }, [activeWidget.controlId]);

  useEffect(() => {
    if (mingoCreateWorksheetAction) {
      setPanelFixed({ widgetPanelFixed: false, settingPanelFixed: false });
      setVisible({ widgetVisible: false, settingVisible: false });
    }
  }, [mingoCreateWorksheetAction]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { code, metaKey, ctrlKey } = e;

      if (!fixedInfo.widgetPanelFixed && (window.isMacOs ? metaKey : ctrlKey) && code === 'Slash') {
        setVisible({ widgetVisible: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const baseProps = {
    ...props,
    ...fixedInfo,
    listPanelVisible: widgetVisible,
    settingPanelVisible: settingVisible,
    setPanelVisible: (value: Partial<{ widgetVisible: boolean; settingVisible: boolean }>) => {
      setVisible(value);
    },
    setPanelFixed: (key: keyof typeof originFixedInfo) => {
      const obj = { [key]: !fixedInfo[key] };
      setPanelFixed(obj);
      safeLocalStorageSetItem(
        `worksheetPanelFixed-${globalSheetInfo.worksheetId}`,
        JSON.stringify({ ...fixedInfo, ...obj }),
      );

      if (key === 'settingPanelFixed' && !obj[key] && !settingVisible) {
        setTimeout(() => {
          setVisible({ settingVisible: true });
        }, 100);
      }
    },
  };

  const renderWidgetList = () => {
    if (!widgetPanelFixed) {
      return (
        <ClickAwayable
          onClickAway={() => setVisible({ widgetVisible: false })}
          onClickAwayExceptions={['.WidgetListPanelDraw']}
        >
          <DrawerWrap
            width={300}
            className="WidgetListPanelDraw"
            title={null}
            placement="left"
            mask={false}
            zIndex={9}
            visible={widgetVisible}
            getContainer={false}
            closeIcon={null}
            footer={null}
          >
            <WidgetList {...baseProps} />
          </DrawerWrap>
        </ClickAwayable>
      );
    }

    return <WidgetList {...baseProps} />;
  };

  const renderWidgetSetting = () => {
    function handleClose(target: EventTarget | null) {
      const $el = $(target as Element);

      if (
        $el &&
        ($el.closest('.displayHeader').length || $el.closest('.worksheetConfigHeader').length) &&
        settingVisible
      ) {
        setVisible({ settingVisible: false });
        setActiveWidget({});
        if (styleInfo.activeStatus) {
          setStyleInfo({ activeStatus: false });
        }
      }
    }

    if (!settingPanelFixed && !isRecycle) {
      return (
        <ClickAwayable onClickAway={handleClose}>
          <DrawerWrap
            width={350}
            title={null}
            className="WidgetSettingPanelDraw"
            placement="right"
            zIndex={9}
            mask={false}
            visible={settingVisible}
            getContainer={false}
            closeIcon={null}
            footer={null}
          >
            <WidgetSetting {...baseProps} />
          </DrawerWrap>
        </ClickAwayable>
      );
    }

    return (
      <ClickAwayable
        onClickAway={handleClose}
        onClickAwayExceptions={[
          '.fieldRecycleBinText',
          '.addWidgetIcon',
          '.closeConfigPage',
          '.saveConfigPage',
          '.goback',
          '.configPageName',
          '.worksheetConfigHeader .tabs',
          '.widgetColumnRulesDrawer',
        ]}
      >
        <WidgetSetting {...baseProps} />
      </ClickAwayable>
    );
  };

  return (
    <DndProvider key="config" context={window} backend={HTML5Backend}>
      <div className={cx('customWidgetContainer', { isGenerating: mingoIsCreatingWorksheetStatus })}>
        {renderWidgetList()}
        <WidgetDisplay {...baseProps} isGenerating={mingoIsCreatingWorksheetStatus} />
        {renderWidgetSetting()}
      </div>
    </DndProvider>
  );
}
