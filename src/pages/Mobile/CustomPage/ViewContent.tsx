import { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { SpinLoading } from 'antd-mobile';
import _ from 'lodash';
import { formatFiltersGroup } from 'src/pages/customPage/components/editWidget/filter/util';
import { View } from 'src/pages/customPage/components/editWidget/view/Preview';
import type { RootState } from 'src/redux/types';

const emptyArray: never[] = [];
type RefreshKey = `refresh-${string}`;
const refreshOwners = new Map<RefreshKey, Set<() => void>>();

function ViewContent(props: {
  setting: { id?: string; tabId?: string; config?: { objectId?: string } };
  filtersGroup: Parameters<typeof formatFiltersGroup>[1];
  loadFilterComponentCount: number;
  filterComponents: RootState['mobile']['filterComponents'];
  [key: string]: any;
}) {
  const { setting, filterComponents, loadFilterComponentCount } = props;
  const objectId = _.get(setting, 'config.objectId');
  const filtersGroup = formatFiltersGroup(objectId, props.filtersGroup);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const customPageContent = document.querySelector('#componentsWrap');
    const view = customPageContent?.querySelector(`.widgetContent .view-${setting.id}`);
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let active = true;

    const checkVisible = () => {
      if (refreshTimer !== undefined) return;
      if (!customPageContent || !view) {
        setVisible(true);
        return;
      }

      const pageRect = customPageContent.getBoundingClientRect();
      const rect = view.getBoundingClientRect();
      if (rect.top <= pageRect.bottom) setVisible(true);
    };

    customPageContent?.addEventListener('scroll', checkVisible, false);
    checkVisible();
    const refreshKey: RefreshKey = `refresh-${objectId}`;
    const host = window as Window & Partial<Record<RefreshKey, () => void>>;
    const owners = refreshOwners.get(refreshKey) ?? new Set<() => void>();
    const refresh = () => {
      if (!active) return;
      clearTimeout(refreshTimer);
      setVisible(false);
      refreshTimer = setTimeout(() => {
        refreshTimer = undefined;
        setVisible(true);
      }, 100);
    };
    owners.add(refresh);
    refreshOwners.set(refreshKey, owners);
    host[refreshKey] = refresh;

    return () => {
      active = false;
      clearTimeout(refreshTimer);
      customPageContent?.removeEventListener('scroll', checkVisible, false);
      owners.delete(refresh);
      if (!owners.size) refreshOwners.delete(refreshKey);
      if (host[refreshKey] !== refresh) return;
      const previous = Array.from(owners).at(-1);
      if (previous) host[refreshKey] = previous;
      else delete host[refreshKey];
    };
  }, [objectId, setting.id]);

  if (
    !_.get(window, 'shareState.shareId') &&
    !setting.tabId &&
    !_.get(window, 'shareState.shareId') &&
    filterComponents.length &&
    loadFilterComponentCount < filterComponents.length
  ) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 h100">
        <SpinLoading color="primary" />
      </div>
    );
  }

  const isClickSearch = !!filterComponents
    .map(data => {
      const { filters, advancedSetting } = data;
      const result = _.find(filters as { objectId?: string }[], { objectId });
      return result && (advancedSetting as { clicksearch?: string }).clicksearch === '1';
    })
    .filter(n => n).length;

  if (isClickSearch && !filtersGroup.length) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 h100">
        <span className="Font15 bold textTertiary">{_l('执行查询后显示结果')}</span>
      </div>
    );
  }

  if (!visible) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter w100 h100">
        <SpinLoading color="primary" />
      </div>
    );
  }

  return <View {...props} filtersGroup={filtersGroup.length ? filtersGroup : emptyArray} />;
}

export default connect((state: RootState) => ({
  filtersGroup: state.mobile.filtersGroup,
  filterComponents: state.mobile.filterComponents,
  loadFilterComponentCount: state.mobile.loadFilterComponentCount,
}))(ViewContent);
