import { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import _ from 'lodash';
import { LoadDiv } from 'ming-ui';
import { formatFiltersGroup } from 'src/pages/customPage/components/editWidget/filter/util';
import type { RootState } from 'src/redux/types';
import { View } from '../editWidget/view/Preview';

const emptyArray = [];

const ViewDisplay = props => {
  const { setting, filterComponents, loadFilterComponentCount } = props;
  const objectId = _.get(setting, 'config.objectId');
  const filtersGroup = formatFiltersGroup(objectId, props.filtersGroup);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const customPageContent = document.querySelector('#componentsWrap');

    const refreshKey = `refresh-${objectId}`;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      setVisible(false);
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        setVisible(true);
      }, 100);
    };
    window[refreshKey] = refresh;

    const cleanupRefresh = () => {
      clearTimeout(refreshTimer);
      if (window[refreshKey] === refresh) delete window[refreshKey];
    };

    if (!customPageContent || customPageContent.classList.contains('adjustScreen')) {
      setVisible(true);
      return cleanupRefresh;
    }

    const view = customPageContent.querySelector(`.widgetContent .view-${setting.id}`);

    const checkVisible = () => {
      if (!view) {
        setVisible(true);
        return;
      }

      if (!visible) {
        const pageRect = customPageContent.getBoundingClientRect();
        const rect = view.getBoundingClientRect();
        const value = rect.top <= pageRect.bottom;
        value && setVisible(value);
      }
    };

    customPageContent.addEventListener('scroll', checkVisible, false);
    checkVisible();
    return () => {
      customPageContent.removeEventListener('scroll', checkVisible, false);
      cleanupRefresh();
    };
  }, [objectId, setting.id]);

  if (
    !_.get(window, 'shareState.shareId') &&
    filterComponents.length &&
    loadFilterComponentCount < filterComponents.length
  ) {
    return (
      <div className="w100 h100 flexRow alignItemsCenter justifyContentCenter">
        <LoadDiv />
      </div>
    );
  }

  const isClickSearch = !!filterComponents
    .map(data => {
      const { filters, advancedSetting = {} } = data;
      const result = _.find(filters, { objectId });
      return result && advancedSetting.clicksearch === '1';
    })
    .filter(n => n).length;

  if (isClickSearch && !filtersGroup.length) {
    return (
      <div className="w100 h100 flexRow alignItemsCenter justifyContentCenter">
        <span className="Font15 bold textTertiary">{_l('执行查询后显示结果')}</span>
      </div>
    );
  }

  if (!visible) {
    return (
      <div className="w100 h100 flexRow alignItemsCenter justifyContentCenter">
        <LoadDiv />
      </div>
    );
  }

  return <View {...props} filtersGroup={filtersGroup.length ? filtersGroup : emptyArray} />;
};

export default connect((state: RootState, ownProps) => ({
  filtersGroup: state.customPage.filtersGroup,
  filterComponents: state.customPage.filterComponents.filter(n =>
    ownProps.layoutType === 'mobile' ? n.mobileVisible : true,
  ),
  loadFilterComponentCount: state.customPage.loadFilterComponentCount,
}))(ViewDisplay);
