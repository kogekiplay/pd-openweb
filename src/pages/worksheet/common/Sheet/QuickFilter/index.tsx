import type { WorksheetFilterCondition, WorksheetView } from 'worksheet/types';
import type { QuickFilterCondition } from './types';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { arrayOf, func, number, shape, string } from 'prop-types';
import { fireWhenViewLoaded, refreshSheet, resetQuickFilter, updateQuickFilter } from 'worksheet/redux/actions';
import type { RootState } from 'src/redux/types';
import QuickFilter from './QuickFilter';
import type { FormControl } from 'src/utils/controlTypes';

interface Props {
  controls: FormControl[];
  base: RootState['sheet']['base'];
  navGroupFilters: RootState['sheet']['navGroupFilters'];
  refreshSheet: typeof refreshSheet;
  updateQuickFilter: typeof updateQuickFilter;
  resetQuickFilter: typeof resetQuickFilter;
  fireWhenViewLoaded: typeof fireWhenViewLoaded;
  filters?: QuickFilterCondition[] | undefined;
  view?: WorksheetView | undefined;
  width?: number | undefined;
  emptyText?: string | undefined;
  appId?: string | undefined;
  projectId?: string | undefined;
  from?: string | undefined;
  mode?: 'config' | undefined;
  isDark?: boolean | undefined;
  noExpand?: boolean | undefined;
  showTextAdvanced?: boolean | undefined;
  defaultTriggerUpdate?: boolean | undefined;
  viewRowsLoading?: boolean | undefined;
  activeFilterId?: string | undefined;
  enablebtn?: string | undefined;
  onFilterClick?: ((id: string, filter: WorksheetFilterCondition) => void) | undefined;
}

function Comp(props: Props) {
  return <QuickFilter {...props} />;
}

Comp.propTypes = {
  emptyText: string,
  width: number,
  projectId: string,
  filters: arrayOf(shape({})),
  view: shape({}),
  controls: arrayOf(shape({})),
  updateQuickFilter: func,
  resetQuickFilter: func,
};

export default connect(
  (state: RootState) => ({
    // worksheet
    controls: state.sheet.controls.map((c: FormControl) => ({ ...c })),
    navGroupFilters: state.sheet.navGroupFilters,
    base: state.sheet.base,
  }),
  dispatch =>
    bindActionCreators(
      {
        refreshSheet,
        updateQuickFilter,
        resetQuickFilter,
        fireWhenViewLoaded,
      },
      dispatch,
    ),
)(Comp);
