import { forwardRef, useState } from 'react';
import en_US from 'antd/es/date-picker/locale/en_US';
import ja_JP from 'antd/es/date-picker/locale/ja_JP';
import zh_CN from 'antd/es/date-picker/locale/zh_CN';
import zh_TW from 'antd/es/date-picker/locale/zh_TW';
import { Dropdown } from 'antd';
import moment from 'moment';
import { DatePicker } from 'src/ming-ui/components/mdAntPickers';

const lang = getCookie('i18n_langtag') || window.getDefaultLangKey();
const datePickerLocale = { en: en_US, ja: ja_JP, 'zh-Hans': zh_CN, 'zh-Hant': zh_TW }[lang] || en_US;

const { RangePicker } = DatePicker;
const DROPDOWN_MENU_STYLE = { width: 180 };
const RANGE_PICKER_STYLES = {
  root: {
    pointerEvents: 'none' as const,
    opacity: 0,
    position: 'absolute' as const,
    bottom: 0,
    insetInlineStart: 0,
  },
};

export interface DateMenuItem {
  id: number | 'custom' | 'clear';
  name: string;
  getDate?: (() => [moment.Moment, moment.Moment]) | undefined;
}

export const dateMenu: DateMenuItem[] = [
  {
    id: 1,
    name: _l('今天'),
    getDate: () => [moment(), moment()],
  },
  {
    id: 2,
    name: _l('本月'),
    getDate: () => [moment().startOf('month'), moment().endOf('month')],
  },
  {
    id: 3,
    name: _l('上月'),
    getDate: () => [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')],
  },
  {
    id: 4,
    name: _l('最近七天'),
    getDate: () => [moment().subtract(6, 'days'), moment()],
  },
  {
    id: 'custom',
    name: _l('自定义时间'),
  },
  {
    id: 'clear',
    name: _l('清除'),
  },
];

declare global {
  interface Window {
    feedCustomDate?: moment.Moment[] | undefined;
  }
}

const updateFeedDateCache = (selectId: DateMenuItem['id'], customDate?: moment.Moment[]) => {
  window.feedSelectDate = selectId;
  if (customDate !== undefined) {
    window.feedCustomDate = customDate;
  }
};

const DateFilter = forwardRef<any, any>((props, ref) => {
  const { children, noClear, onChange = () => {}, popupContainer, ...triggerProps } = props;
  const [open, setOpen] = useState(false);
  const [panelVisible, setPanelVisible] = useState(false);
  const [selectId, setSelectId] = useState<string | number | null>(window.feedSelectDate ?? null);
  const [customDate, setCustomDate] = useState<[moment.Moment, moment.Moment] | null>(
    Array.isArray(window.feedCustomDate) && window.feedCustomDate.length === 2
      ? (window.feedCustomDate as [moment.Moment, moment.Moment])
      : null,
  );

  const updateOpen = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setPanelVisible(false);
    }
  };

  const handlePresetChange = (item: DateMenuItem) => {
    const date = item.getDate ? item.getDate() : ([null, null] as [null, null]);

    updateFeedDateCache(item.id);
    setSelectId(item.id);
    onChange(...date);
    updateOpen(false);
  };

  const handleCustomChange = (date: [moment.Moment | null, moment.Moment | null] | null) => {
    if (!date || date.length !== 2 || date.some(value => !value)) return;
    const validDate = date as [moment.Moment, moment.Moment];

    updateFeedDateCache('custom', validDate);
    setSelectId('custom');
    setCustomDate(validDate);
    onChange(...validDate);
    updateOpen(false);
  };

  const menuItems = dateMenu
    .filter(item => !noClear || item.id !== 'clear')
    .map(item => {
      if (item.id !== 'custom') {
        return {
          key: String(item.id),
          label: item.name,
          danger: item.id === 'clear',
          onClick: () => handlePresetChange(item),
        };
      }

      return {
        key: item.id,
        label: (
          <div
            onClick={event => {
              event.stopPropagation();
              updateFeedDateCache(item.id);
              setSelectId(item.id);
              setPanelVisible(true);
            }}
          >
            <span>{item.name}</span>
            <div onClick={event => event.stopPropagation()}>
              <RangePicker
                open={panelVisible}
                allowClear={false}
                locale={datePickerLocale}
                format="YYYY/MM/DD"
                placement="bottomRight"
                styles={RANGE_PICKER_STYLES}
                value={customDate}
                onOpenChange={nextOpen => {
                  if (!nextOpen) {
                    setPanelVisible(false);
                  }
                }}
                onChange={handleCustomChange}
              />
            </div>
          </div>
        ),
      };
    });

  return (
    <Dropdown
      {...triggerProps}
      ref={ref}
      open={open}
      onOpenChange={updateOpen}
      placement="bottomRight"
      trigger={['click']}
      getPopupContainer={popupContainer ? () => popupContainer : (triggerProps as { getPopupContainer: (trigger: HTMLElement) => HTMLElement }).getPopupContainer}
      menu={{
        items: menuItems,
        selectable: true,
        selectedKeys: selectId === null || selectId === 'clear' ? [] : [String(selectId)],
        style: DROPDOWN_MENU_STYLE,
      }}
    >
      {children}
    </Dropdown>
  );
});

DateFilter.displayName = 'DateFilter';

export default DateFilter;
