import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { LoadDiv } from 'ming-ui';
import fixedDataController from 'src/api/fixedData';
import { COMMON_DEFAULT_COUNTRY } from 'src/pages/widgetConfig/config/setting';
import { browserIsMobile } from 'src/utils/common';
import 'rc-trigger/assets/index.css';
import '../less/CityPicker.less';

const DesktopCityPickerPanel = lazy(() => import('./DesktopCityPickerPanel'));
const MobileCityPicker = lazy(() => import('./MobileCityPciker'));

const particularlyCity = ['110000', '120000', '310000', '500000', '810000', '820000'];

const activeItemScrollView = () => {
  setTimeout(() => {
    const items = document.querySelectorAll('.CascaderSelectWrap-List-Item.active');

    if (items.length > 0) {
      const lastActiveItem = items[items.length - 1];
      lastActiveItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, 500);
};
const activeItemsScrollView = () => {
  setTimeout(() => {
    const items = document.querySelectorAll('.CascaderSelectWrap-List-Item.active');

    if (items.length > 0) {
      items.forEach(item => {
        item.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }, 0);
};

export default function CityPicker(props) {
  const {
    id = 'CityPicker',
    level = 3,
    chooserange = 'CN',
    commcountries,
    projectId,
    search,
    placeholder = _l('选择地区'),
    defaultValue = '',
    selectCode = '',
    popupParentNode = document.body,
    className = '',
    children,
    autoDestroy,
    disabled,
    popupClassName = '',
    popupAlign,
    popupVisible = false,
    hasContentContainer = true,
    manual = false,
    mustLast = false,
    callback = () => {},
    handleClose = () => {},
    onClear = () => {},
    showConfirmBtn,
    handleVisible = () => {},
  } = props;
  const countrySortData = _.isUndefined(commcountries) ? COMMON_DEFAULT_COUNTRY : safeParse(commcountries || '[]');

  const isMobile = browserIsMobile();
  const cityPickerRef = useRef<HTMLInputElement | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);

  const [visible, setVisible] = useState(popupVisible);
  const [mobileOpened, setMobileOpened] = useState(false);
  const mobilePicker = useRef<InstanceType<typeof import('./MobileCityPciker').default> | null>(null);
  const [data, setData] = useState([]);
  const [select, setSelect] = useState(Array.isArray(defaultValue) ? defaultValue : []);
  const [loadingId, setLoadingId] = useState<string | false>(false);
  const [searchSelect, setSearchSelect] = useState(undefined);

  useEffect(() => {
    !isMobile && window.addEventListener('keydown', handleKeydown);

    return () => {
      !isMobile && window.removeEventListener('keydown', handleKeydown);
    };
  }, [data, select, searchSelect]);

  useEffect(() => {
    if (!defaultValue && !isMobile && data.length > 0) {
      init();
    }
  }, [defaultValue]);

  useEffect(() => {
    if (data.length > 0) {
      init();
    }
  }, [id]);

  useEffect(() => {
    if (visible && !search) {
      if (selectCode) {
        getAllPathCitysByID();
      } else {
        if (!data.length || !_.isArray(data[0])) {
          getCitys({ parentId: chooserange || '' });
        }
      }
    }
  }, [visible]);

  useEffect(() => {
    visible && getCitys({ keywords: search, parentId: chooserange || '' });
  }, [search]);

  useEffect(() => {
    onChangeVisible(popupVisible);
  }, [popupVisible]);

  useEffect(() => {
    if (data.length) {
      setData(data.slice(0, level));
    }
  }, [level]);

  const init = () => {
    setSelect([]);
    setData(_.isArray(data[0]) ? data[0] : [data[0]]);
  };

  const onChangeVisible = value => {
    setVisible(value);
    handleVisible(value);
  };

  const getSortCitys = citys => {
    if (!chooserange) {
      const orderMap = new Map();
      countrySortData.forEach((id, index: number) => orderMap.set(id, index));
      return _.sortBy(citys || [], s => orderMap.get(s.id));
    }

    return citys;
  };

  const isParticularlyCityChild = item => {
    const id = String(_.get(item, 'id') || '');

    if (level !== 2 || !/^\d{6}$/.test(id) || particularlyCity.includes(id)) return false;

    return particularlyCity.some(cityId => id.startsWith(cityId.slice(0, 2)));
  };

  const getAllPathCitysByID = () => {
    if (loadingId) return;

    setLoadingId('all');
    fixedDataController
      .getAllPathCitysByID({
        cityId: selectCode,
        textSplit: '/',
        projectId: projectId,
        isGetCounty: !chooserange,
        langType: getCurrentLangCode(),
        isChooseCounty: !chooserange,
      })
      .then(res => {
        setLoadingId(false);

        if (_.isEmpty(res)) {
          getCitys({ parentId: chooserange || '' });
          return;
        }

        function transformArray(arr, selectData = [], result = [], index = 0) {
          (arr || []).forEach(item => {
            const { childs, ...rest } = item;

            if (!result[index]) {
              result[index] = [];
            }

            result[index].push(rest);

            if (item.id === selectCode) {
              selectData.push(rest);
              return;
            }

            if (childs && childs.length > 0) {
              selectData.push(rest);
              transformArray(item.childs, selectData, result, index + 1);
            }
          });
          return { result, selectData };
        }

        const sortData = getSortCitys(res);
        const { result, selectData } = transformArray(sortData);
        setData(result);
        setSelect(selectData);
        activeItemsScrollView();
      });
  };

  const getCitys = (param = {}, key = 0) => {
    const { parentId = 'CN', keywords = '' } = param;

    setLoadingId(parentId || 'all');
    fixedDataController
      .getCitysByParentID({
        parentId: parentId,
        keywords: keywords,
        layer: !chooserange && keywords ? level - 1 : level,
        textSplit: '/',
        isLast: mustLast,
        projectId: projectId,
        isGetCounty: !chooserange,
        langType: getCurrentLangCode(),
      })
      .then(res => {
        setLoadingId(false);
        keywords
          ? setData((res.citys || []).filter(item => !isParticularlyCityChild(item)))
          : setData(data.slice(0, key).concat([getSortCitys(res.citys)]));
      });
  };

  // 37: left 38: up 39: right 40: down 13: enter
  const handleKeydown = (e: KeyboardEvent) => {
    if (![37, 38, 39, 40, 13].includes(e.keyCode) || !data.length || !popupRef.current) return;
    if (search && [37, 39].includes(e.keyCode)) return;

    let levelIndex = select.length;
    const currentItem = _.last(select);

    if (search && [38, 40].includes(e.keyCode)) {
      const currentIndex = _.findIndex(data, l => l.id === (searchSelect || {}).id);
      const nextIndex =
        currentIndex > -1
          ? e.keyCode === 38
            ? Math.max(0, currentIndex - 1)
            : Math.min(currentIndex + 1, data.length - 1)
          : e.keyCode === 38
            ? data.length - 1
            : 0;
      setSearchSelect(data[nextIndex]);
      activeItemScrollView();
      return;
    }

    if (e.keyCode === 13 && (levelIndex > 0 || searchSelect)) {
      searchSelect && callback([searchSelect], searchSelect.path.split('/').length);
      onChangeVisible(false);
      handleClose(searchSelect ? [searchSelect] : select);
      searchSelect && setSearchSelect(undefined);
      activeItemScrollView();
      return;
    }

    const itemIndex = currentItem ? _.findIndex(data[levelIndex - 1], l => l.id === currentItem.id) : 0;
    let nextItem = undefined;
    let nextLevel = 0;

    if ([38, 40].includes(e.keyCode)) {
      nextItem = !currentItem
        ? _.get(data, `[0][${e.keyCode === 40 ? 0 : data[0].length - 1}]`)
        : data[levelIndex - 1][
            e.keyCode === 40 ? Math.min(itemIndex + 1, data[levelIndex - 1].length) : Math.max(0, itemIndex - 1)
          ];
      nextLevel = levelIndex || 1;
    } else {
      const nextIndex = e.keyCode === 39 ? levelIndex : Math.max(0, levelIndex - 2);
      nextItem = e.keyCode === 39 ? _.get(data[nextIndex], '[0]') : select[nextIndex];
      nextLevel = nextIndex + 1;
    }

    if (!nextItem) return;

    nextItem.last = nextLevel === 2 && particularlyCity.includes(nextItem.id) ? true : nextItem.last;
    handleClick(nextItem, nextLevel, false);
    activeItemScrollView();
  };

  const handleClick = (item, key: number, autoClose = true) => {
    let value = key > select.length ? select.concat(item) : select.slice(0, key - 1).concat(item);

    setSelect(value);
    callback(value, item.last || key === level ? level : value.length, autoClose);

    if (item.last || key === level) {
      key <= select.length && setData(data.slice(0, key));
      autoClose && onChangeVisible(false);
      autoClose && handleClose(value);
      return;
    }

    getCitys({ parentId: item.id }, key);
  };

  const handleClear = (flag = true) => {
    setData([data[0]]);
    setSelect([]);
    flag && onClear();
  };

  const renderContent = () => {
    let content = children ? (
      children
    ) : (
      <input
        name="cityPicker"
        autoComplete="off"
        readOnly
        autoFocus
        value={select.length === 0 ? defaultValue : _.last(select).path}
        placeholder={placeholder}
        className="CityPicker-input"
        ref={cityPickerRef}
      />
    );

    if (hasContentContainer) {
      return (
        <span className={cx('CityPicker-input-container', { editable: visible })} ref={triggerRef}>
          {content}
        </span>
      );
    }

    return content;
  };

  if (isMobile) {
    return (
      <>
        <span
          className="Block"
          onClick={() => {
            if (disabled) return;
            if (mobilePicker.current) mobilePicker.current.open();
            else setMobileOpened(true);
          }}
        >
          {renderContent()}
        </span>
        {mobileOpened && (
          <Suspense fallback={null}>
            <MobileCityPicker
              ref={mobilePicker}
              hideTrigger
              initialVisible
              data={data}
              defaultValue={defaultValue}
              select={select}
              level={level}
              disabled={disabled}
              mustLast={mustLast}
              callback={callback}
              onClear={handleClear}
              showConfirmBtn={showConfirmBtn}
              onClose={handleClose}
              getCitys={({ keywords = '' } = {}) => getCitys({ keywords, parentId: chooserange || '' })}
              handleClick={handleClick}
            />
          </Suspense>
        )}
      </>
    );
  }

  return (
    <span
      className={cx('ming CityPicker-wrapper', className)}
      onClick={() => {
        if (disabled || (manual && !visible)) return;

        onChangeVisible(true);
      }}
    >
      <Trigger
        action={['click']}
        popupVisible={disabled ? false : visible}
        autoDestroy={autoDestroy}
        onPopupVisibleChange={visible => {
          if (disabled || (manual && visible)) return;

          onChangeVisible(visible);
          if (!visible) {
            handleClose(select);
          }
        }}
        popupClassName={cx('CityPickerPanelTrigger', popupClassName)}
        popupAlign={
          popupAlign
            ? popupAlign
            : {
                points: ['tl', 'bl'],
                overflow: { adjustX: true, adjustY: true },
              }
        }
        getPopupContainer={() => popupParentNode}
        popup={visible && !disabled ? (
          <Suspense fallback={<LoadDiv size="small" />}>
            <DesktopCityPickerPanel
              popupRef={popupRef}
              search={search}
              searchSelect={searchSelect}
              data={data}
              select={select}
              level={level}
              loadingId={loadingId}
              callback={callback}
              onChangeVisible={onChangeVisible}
              handleClose={handleClose}
              handleClick={handleClick}
              particularlyCity={particularlyCity}
            />
          </Suspense>
        ) : null}
      >
        {renderContent()}
      </Trigger>
    </span>
  );
}

CityPicker.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  /**
   * 搜索
   */
  search: PropTypes.string,
  /**
   * 移动端属性
   */
  showConfirmBtn: PropTypes.bool,
  /**
   * 是都需要CityPicker-input-container，默认true
   */
  hasContentContainer: PropTypes.bool,
  /**
   * 默认显示的地址，可以是 string 和 object，如果是 object 组件会检测 id 定位到指定的城市
   */
  defaultValue: PropTypes.any,
  /**
   * 默认选中的城市code, 根据code展开面板并定位制定城市
   */
  selectCode: PropTypes.string,
  /**
   * 是否禁用
   */
  disabled: PropTypes.bool,
  /**
   * 是否必须选择到最后一级，默认false
   */
  mustLast: PropTypes.bool,
  /**
   * 默认值3：表示省-市-县；2：表示省-市；1：省
   */
  level: PropTypes.number,
  placeholder: PropTypes.string,
  /**
   * 指定弹层创建的位置，默认是body下
   */
  popupParentNode: PropTypes.any,
  autoDestroy: PropTypes.bool,
  popupAlign: PropTypes.object,
  popupVisible: PropTypes.bool,
  /**
   * 回调函数，返回选择的城市数据 { id, name }
   */
  callback: PropTypes.func.isRequired,
  /**
   * 关闭回调函数
   */
  handleClose: PropTypes.func,
  /**
   * 移动端清楚回掉
   */
  onClear: PropTypes.func,
};
