import { useEffect, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { Popup, SpinLoading } from 'antd-mobile';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import worksheetApi from 'src/api/worksheet';
import { formatFilterValues } from 'worksheet/common/Sheet/QuickFilter/utils';
import { formatFilters } from 'src/pages/customPage/components/editWidget/filter/util';
import { updateFiltersGroup, updatePageInfo } from 'src/pages/customPage/redux/action';
import store from 'src/redux/configureStore';
import type { RootState } from 'src/redux/types';
import { getTranslateInfo } from 'src/utils/app';
import { replaceControlsTranslateInfo } from 'src/utils/translate';
import * as actions from '../redux/actions';
import Filters from './Filters';

const Wrap = styled.div`
  &.disableFiltersGroup {
    pointer-events: none;
  }
  &.filterStepListWrapper {
    position: inherit;
  }
`;

const FilterEntry = styled.div`
  background-color: transparent;
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-sm);
  padding: 0 7px 0 10px;
  height: 100%;
  &.big {
    width: 100%;
  }
  .highlight {
    color: var(--color-primary-text);
  }
  .name {
    color: var(--title-color);
  }
  .filterContent {
    border-top: 1px solid var(--color-background-disabled);
    overflow-x: auto;
    overflow-y: hidden;
  }
`;

type FilterControl = { worksheetId?: string; control?: any; [key: string]: any };
type WidgetFilter = {
  filterId: string;
  dataType: number;
  name?: string;
  values?: any;
  className: string;
  objectControls: FilterControl[];
  control?: any;
  [key: string]: any;
};
type FilterGroup = { advancedSetting?: any; filters?: WidgetFilter[] };
type FilterContentProps = {
  ids?: any;
  apk?: any;
  widget: any;
  className?: string | undefined;
  updateLoadFilterComponentCount: (count: number) => void;
  updateFiltersGroup: (id: string, filters: any[]) => void;
  updateFilterComponents: (data: any) => void;
  [key: string]: any;
};

function FilterContent(props: FilterContentProps) {
  const { ids = {}, apk = {}, widget, className = '' } = props;
  const { id, value, mobile } = widget;
  const [loading, setLoading] = useState(true);
  const [filtersGroup, setFiltersGroup] = useState<FilterGroup>({});
  const [visible, setVisible] = useState(false);
  const [otherFiltersGroup, setOtherFiltersGroup] = useState<any[]>([]);
  const [filtersText, setFiltersText] = useState<any[]>([]);
  const isEdit = className.includes('disableFiltersGroup');
  const translateInfo = getTranslateInfo(ids.appId, null, id);
  const height = _.get(mobile, 'layout.h') || 1;
  const clicksearch = _.get(filtersGroup.advancedSetting, 'clicksearch');

  const filters = (formatFilters(filtersGroup.filters || []) as WidgetFilter[]).filter(c => !c.className.includes('disable'));

  useEffect(() => {
    return () => {
      props.updateLoadFilterComponentCount(0);
      props.updateFiltersGroup(value, []);
    };
  }, []);

  useEffect(() => {
    if (value) {
      worksheetApi
        .getFiltersGroupByIds({
          appId: ids.appId,
          filtersGroupIds: [value],
        })
        .then(data => {
          setLoading(false);
          const filtersGroup: FilterGroup & { filters: WidgetFilter[] } = data[0];
          const result = {
            ...filtersGroup,
            filters: filtersGroup.filters.map(f => {
              f.objectControls.forEach(item => {
                item.control = replaceControlsTranslateInfo(
                  ids.appId,
                  item.worksheetId,
                  item.control ? [item.control] : [],
                )[0];
              });
              return {
                ...f,
                name: translateInfo[f.filterId] || f.name,
                values: formatFilterValues(f.dataType, f.values),
              };
            }),
          };
          setFiltersGroup(widget.filter ? widget.filter : result);
          const { filterComponents, loadFilterComponentCount } = store.getState().mobile;
          props.updateFilterComponents(
            filterComponents.map(item => {
              if (item.value === value) {
                const { advancedSetting, filters } = filtersGroup;
                return {
                  value,
                  advancedSetting,
                  filters: _.flatten(filters.map(item => item.objectControls)),
                };
              } else {
                return item;
              }
            }),
          );
          if (isEdit) {
            const { loadFilterComponentCount } = store.getState().customPage;
            store.dispatch(updatePageInfo({ loadFilterComponentCount: loadFilterComponentCount + 1 }));
          } else {
            props.updateLoadFilterComponentCount(loadFilterComponentCount + 1);
          }
        });
    } else {
      const { loadFilterComponentCount } = store.getState().customPage;
      store.dispatch(updatePageInfo({ loadFilterComponentCount: loadFilterComponentCount + 1 }));
      setLoading(false);
    }
  }, [value]);

  useEffect(() => {
    if (isEdit) {
      store.dispatch(
        updateFiltersGroup({
          value,
          filters: otherFiltersGroup,
        }),
      );
    } else {
      props.updateFiltersGroup(value, otherFiltersGroup);
    }
  }, [otherFiltersGroup]);

  if (loading) {
    return (
      <div className="flexRow justifyContentCenter alignItemsCenter h100">
        <SpinLoading color="primary" />
      </div>
    );
  }

  return (
    <Wrap className={cx('w100 h100', className)}>
      <FilterEntry className="flexColumn valignWrapper big">
        <div
          className={cx('flexRow valignWrapper flex w100', { highlight: otherFiltersGroup.length })}
          onClick={() => {
            setVisible(true);
          }}
        >
          <Icon className="Font20 textTertiary" icon="filter" />
          <div className="flexRow valignWrapper w100">
            <span className="Font15 flex mLeft5 name">{_l('筛选')}</span>
            {!!otherFiltersGroup.length && (
              <span className="mLeft5 mRight6">{_l('已筛%0项', otherFiltersGroup.length)}</span>
            )}
            <Icon className="Font18 textTertiary" icon="arrow-right-border" />
          </div>
        </div>
        {height > 1 && (
          <div
            className={cx('flexRow flex alignItemsCenter w100 filterContent', {
              justifyContentCenter: !otherFiltersGroup.length,
            })}
          >
            {otherFiltersGroup.length ? (
              <div className="nowrap Font13 bold">{filtersText.join('; ')}</div>
            ) : (
              <span className="textTertiary">{_l('无筛选内容')}</span>
            )}
          </div>
        )}
      </FilterEntry>
      <Popup
        className={cx('filterStepListWrapper', {
          open: visible,
        })}
        forceRender={true}
        bodyStyle={{
          width: '80%',
          borderRadius: 'var(--radius-lg) 0 0 var(--radius-lg)',
          overflow: 'hidden',
          backgroundColor: 'var(--color-background-card)',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
        position="right"
        visible={visible}
        onMaskClick={() => setVisible(false)}
        onClose={() => setVisible(false)}
      >
        <Filters
          appId={ids.appId}
          // worksheetId={ids.worksheetId}
          projectId={apk.projectId}
          enableBtn={true}
          defaultTriggerUpdate={clicksearch !== '1'}
          advancedSetting={filtersGroup.advancedSetting}
          filters={filters.filter(
            c => c.control && !(window.shareState.shareId && _.includes([26, 27, 48], c.control.type)),
          )}
          getFiltersText={(values: any[]) => setFiltersText(values)}
          updateQuickFilter={(values: any[]) => {
            setOtherFiltersGroup(values);
          }}
          onCloseDrawer={() => {
            setVisible(false);
          }}
        />
      </Popup>
    </Wrap>
  );
}

export default connect(
  (state: RootState) => ({
    filtersGroup: state.mobile.filtersGroup,
  }),
  dispatch =>
    bindActionCreators(
      _.pick(actions, ['updateFiltersGroup', 'updateFilterComponents', 'updateLoadFilterComponentCount']),
      dispatch,
    ),
)(FilterContent);
