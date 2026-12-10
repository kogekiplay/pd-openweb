import React, { useEffect } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { RadioGroup } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import { getIconByType } from 'src/pages/widgetConfig/util';
import { isSameType } from 'src/pages/worksheet/common/ViewConfig/util.js';
import * as baseAction from 'src/pages/worksheet/redux/actions';
import * as viewAction from 'src/pages/worksheet/redux/actions/resourceview.js';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util.js';
import SelectField from 'src/pages/worksheet/views/components/SelectField.jsx';
import 'src/pages/worksheet/views/ResourceView/index.less';
import type { RootState } from 'src/redux/types';
import { isRelateRecordTableControl } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import Resource from './Resource.jsx';

const Wrap = styled.div`
  width: 100%;
  height: 100%;
  .wrapSelectField {
    position: absolute;
    width: 100%;
    left: 0;
    right: 0;
    bottom: 0;
    top: 0;
    box-sizing: border-box;
    overflow: hidden;
    background-color: var(--color-background-secondary);
  }
`;
const BtnForSure = styled.div`
  padding: 0 var(--space-8);
  line-height: 36px;
  height: 36px;
  color: var(--color-on-primary);
  background-color: var(--color-primary-solid);
  border-radius: var(--radius-sm);
  outline: none;
  cursor: pointer;
  border: 1px solid transparent;
  margin-top: var(--space-8);
  box-sizing: border-box;
  display: inline-block;
  &:focus-visible {
    outline: 2px solid var(--color-primary-focus-outer);
    outline-offset: 2px;
  }
  &.isUnAb {
    background-color: var(--color-primary-light);
    cursor: not-allowed;
  }
`;

interface ResourceViewProps {
  view: { viewControl?: string | undefined; advancedSetting?: object };
  saveView: (viewId: string, update: object) => void;
  controls?: FormControl[] | undefined;
  isCharge?: boolean | undefined;
  sheetSwitchPermit: never[];
  viewId: string;
  initData: () => void;
  cancelResourceViewRefresh: () => void;
}

function ResourceView(props: ResourceViewProps) {
  const {
    view,
    saveView,
    controls = [],
    isCharge,
    sheetSwitchPermit,
    viewId,
    initData,
    cancelResourceViewRefresh,
  } = props;

  const [{ viewControlInfo, viewControl }, setState] = useSetState({
    viewControlInfo: {} as FormControl,
    viewControl: view.viewControl,
  });

  useEffect(() => {
    initData();
  }, [viewId, _.get(view, 'advancedSetting.showtitle')]);

  useEffect(() => () => { cancelResourceViewRefresh(); }, [cancelResourceViewRefresh]);

  useEffect(() => {
    const { view, controls = [] } = props;
    const { viewControl = '' } = view;
    const viewControlInfo =
      (
        setSysWorkflowTimeControlFormat(
          controls.filter(
            (item: FormControl) =>
              (_.includes([27, 48, 9, 10, 11, 26, 29, 28], item.type) ||
                (item.type === 30 &&
                  _.includes([27, 48, 9, 10, 11, 26, 29, 28], item.sourceControlType) &&
                  (item.strDefault || '').split('')[0] !== '1')) &&
              !['rowid'].includes(item.controlId!) &&
              !isRelateRecordTableControl(item),
          ),
          sheetSwitchPermit,
        ) || []
      ).find(it => it.controlId === viewControl) || {};

    setState({
      viewControl,
      viewControlInfo,
    });
  }, [props.view]);
  return (
    <Wrap key={`resource_${viewId}`}>
      {!viewControlInfo.controlId ? (
        <div className="wrapSelectField pTop10 pBottom10">
          <SelectField
            isCharge={isCharge}
            context={
              <React.Fragment>
                <h5>{_l('资源')}</h5>
                <RadioGroup
                  data={setSysWorkflowTimeControlFormat(
                    controls
                      .filter(
                        (item: FormControl) =>
                          (_.includes([27, 48, 9, 10, 11, 26, 29, 28], item.type) ||
                            (item.type === 30 &&
                              _.includes([27, 48, 9, 10, 11, 26, 29, 28], item.sourceControlType) &&
                              (item.strDefault || '').split('')[0] !== '1')) &&
                          !['rowid'].includes(item.controlId!) &&
                          !isRelateRecordTableControl(item),
                      )
                      .map(o => {
                        return { text: o.controlName, value: o.controlId, icon: `icon-${getIconByType(o.type)}` };
                      }),
                    sheetSwitchPermit,
                    'value',
                  )}
                  onChange={value => setState({ viewControl: value })}
                  checkedValue={viewControl}
                  vertical
                />
                <BtnForSure
                  className={cx('', {
                    isUnAb: !viewControl,
                  })}
                  onClick={() => {
                    if (!viewControl) {
                      return;
                    }

                    const viewControlInfo = controls.find((o: FormControl) => o.controlId === viewControl) || {};
                    let data = {
                      viewControl,
                      advancedSetting: {
                        navshow: isSameType([26, 27, 48], viewControlInfo) ? '1' : '0',
                        navfilters: JSON.stringify([]),
                      },
                      controlsSorts: [],
                      displayControls: [],
                      coverCid: '',
                      editAdKeys: ['navfilters', 'navshow'],
                      editAttrs: ['viewControl', 'advancedSetting', 'displayControls', 'controlsSorts', 'coverCid'],
                    };
                    saveView(viewId, _.pick(data, [...(data.editAttrs || []), 'editAdKeys']));
                    if (window?.openViewConfig) {
                      window.openViewConfig();
                    }
                  }}
                >
                  {_l('确认')}
                </BtnForSure>
              </React.Fragment>
            }
            viewType={7}
          />
        </div>
      ) : (
        <Resource key={`resource_view_${viewId}`} {...props} />
      )}
    </Wrap>
  );
}

export default connect(
  (state: RootState) => ({
    ..._.omit(state.sheet, [
      'boardView',
      'hierarchyView',
      'sheetview',
      'galleryview',
      'calendarview',
      'gunterView',
      'excelCreateAppAndSheet',
      'detailView',
      'customWidgetView',
    ]),
  }),
  dispatch => bindActionCreators({ ...baseAction, ...viewAction }, dispatch),
)(autoSize(ResourceView));
