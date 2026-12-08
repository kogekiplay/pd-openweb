import { useEffect, useMemo, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon, SvgIcon } from 'ming-ui';
import { getAdvanceSetting } from 'src/pages/widgetConfig/util/setting';
import WidgetStatus from 'src/pages/widgetConfig/widgetDisplay/components/WidgetStatus.jsx';
import { browserIsMobile } from 'src/utils/common';
import { normalizeLegacyNeutralTextColor } from 'src/utils/controlCommon';
import { getExpandWidgetIds } from './config';
import { SectionItemWrap } from './style';

const getFormItemMap = (container: Element | null | undefined, widgetIds: (string | undefined)[], worksheetId: string) => {
  if (!container) return {};

  const prefix = `formItem-${worksheetId}-`;
  const idSet = new Set(widgetIds.map(id => `${prefix}${id}`));
  const itemMap: Record<string, HTMLElement> = {};

  container.querySelectorAll<HTMLElement>('.customFormItem').forEach(item => {
    if (idSet.has(item.id)) {
      itemMap[item.id.slice(prefix.length)] = item;
    }
  });

  return itemMap;
};

type SectionControl = import('src/utils/controlTypes').FormControl;
interface SplitLineProps {
  data: object;
  row?: number | undefined;
  sectionstyle?: unknown;
  widgets?: (SectionControl | SectionControl[])[] | undefined;
  activeWidget?: SectionControl | undefined;
  from?: number | string | undefined;
  fromType?: string | undefined;
  expandWidgetIds?: (string | undefined)[] | undefined;
  setNavVisible?: (() => void) | undefined;
  worksheetId?: string | undefined;
  registerCell?: ((cell: { handleExpand(visible?: boolean): void }) => void) | undefined;
}

export default function SplitLineSection(props: SplitLineProps) {
  // fromType = 'display' 表单详情
  const {
    data,
    sectionstyle,
    widgets = [],
    activeWidget = {},
    from,
    fromType,
    expandWidgetIds: propsExpandWidgetIds,
    setNavVisible,
    worksheetId,
  } = props;
  const { enumDefault2 = 0, controlName, controlId, sectionId } = data as SectionControl;
  const { theme = 'var(--color-primary)', color, icon = '', hidetitle } = getAdvanceSetting(data);
  const isMobile = browserIsMobile();
  const [visible, setVisible] = useState(enumDefault2 !== 2);
  const expandWidgetIds = useMemo(() => {
    return _.isArray(propsExpandWidgetIds)
      ? propsExpandWidgetIds
      : getExpandWidgetIds(_.flatten(widgets || []), { controlId: controlId!, sectionId: sectionId! }, from as number | undefined);
  }, [propsExpandWidgetIds, widgets, controlId, sectionId, from]);
  const $ref = useRef<any>(undefined);
  let $originIds = useRef<(string | undefined)[]>([]);
  const expandTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const navTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    handleExpand(enumDefault2 !== 2);
    $originIds.current = expandWidgetIds;

    if (_.isFunction(props.registerCell)) {
      props.registerCell({ handleExpand: value => handleExpand(value) });
    }
  }, [controlId]);

  useEffect(() => {
    if (!_.isEqual($originIds.current, expandWidgetIds)) {
      $originIds.current = expandWidgetIds;
      handleExpand(visible);
    }
  }, [expandWidgetIds]);

  useEffect(() => {
    return () => {
      clearTimeout(expandTimerRef.current);
      clearTimeout(navTimerRef.current);
    };
  }, []);

  const handleExpand = (tempVisible?: boolean) => {
    if (hidetitle === '1' && enumDefault2 == 0) return;
    // 不折叠不能点击
    if (enumDefault2 === 0) return;
    const currentVisible = _.isUndefined(tempVisible) ? !visible : tempVisible;

    if (expandWidgetIds.length > 0) {
      setVisible(currentVisible);
      const tempIds = currentVisible ? expandWidgetIds : expandWidgetIds.slice().reverse();

      clearTimeout(expandTimerRef.current);
      expandTimerRef.current = setTimeout(() => {
        const customFieldsContainer =
          fromType === 'display' ? $ref.current && $ref.current.closest('.customFieldsContainer') : null;
        const formItemMap = fromType === 'display' ? getFormItemMap(customFieldsContainer, tempIds, worksheetId!) : {};

        for (let i = 0; i < tempIds.length; i++) {
          const listItem =
            fromType === 'display' ? formItemMap[tempIds[i]!] : document.getElementById(`widget-${tempIds[i]}`);

          if (listItem) {
            const $listItem = $(listItem).stop(true, true);

            if (currentVisible) {
              $listItem.slideDown(80, 'swing', () => (listItem.style.overflow = 'unset'));
            } else {
              $listItem.slideUp(80, 'swing', () => (listItem.style.overflow = 'unset'));
            }

            if (listItem.nextElementSibling && listItem.nextElementSibling.className === 'customFormLine') {
              (listItem.nextElementSibling as HTMLElement).style.display = currentVisible ? 'flex' : 'none';
            }
          }
        }
      }, 100);

      if (_.isFunction(setNavVisible)) {
        clearTimeout(navTimerRef.current);
        navTimerRef.current = setTimeout(() => {
          setNavVisible();
        }, 300);
      }
    }
  };

  const renderIcon = () => {
    // 隐藏标题+不折叠
    if (hidetitle === '1' && enumDefault2 == 0) return null;

    if (sectionstyle === '1') {
      return <div className="rangeIcon"></div>;
    }

    if (sectionstyle === '2' && enumDefault2 !== 0) {
      return (
        <span className="headerArrowIcon">
          <Icon icon="play_circle_filled" />
        </span>
      );
    }

    if (icon) {
      const { iconUrl } = safeParse(icon || '{}');
      return (
        <SvgIcon
          url={iconUrl}
          fill={theme}
          size={isMobile ? 18 : 20}
          className={cx('Width20', { mRight5: !isMobile, mRight3: isMobile })}
          style={{ flexShrink: 0 }}
        />
      );
    }

    return null;
  };

  return (
    <SectionItemWrap
      theme={theme}
      color={normalizeLegacyNeutralTextColor(color, 'var(--color-text-primary)')}
      visible={visible}
      ref={$ref}
      sectionstyle={sectionstyle}
      enumDefault2={enumDefault2}
      hidetitle={hidetitle === '1'}
      className={isMobile ? 'mobileSectionItemWrap' : ''}
      onClick={() => {
        //先激活在折叠
        if (fromType !== 'display' && _.get(activeWidget, 'controlId') !== controlId) return;
        handleExpand();
      }}
    >
      <div className={cx('titleBox', { alignItemsCenter: isMobile })}>
        {renderIcon()}
        <div className="titleText">
          {hidetitle !== '1' && controlName}
          {fromType !== 'display' && (
            <WidgetStatus
              data={data}
              showTitle={hidetitle !== '1'}
              style={{ display: 'inline-block', verticalAlign: 'middle', marginTop: '-2px' }}
            />
          )}
        </div>
      </div>

      {enumDefault2 !== 0 && sectionstyle !== '2' && expandWidgetIds.length > 0 && (
        <div className="headerArrow">
          <div className="iconBox">
            <Icon icon="arrow-down-border" />
          </div>
        </div>
      )}
    </SectionItemWrap>
  );
}
