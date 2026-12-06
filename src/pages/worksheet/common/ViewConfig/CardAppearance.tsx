import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dropdown, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { FlexCenter } from 'worksheet/styled';
import ChangeName from 'src/pages/integration/components/ChangeName.jsx';
import { getIconByType } from 'src/pages/widgetConfig/util';
import { hierarchyViewCanSelectFields } from 'src/pages/worksheet/views/HierarchyView/util';
import { filterAndFormatterControls } from 'src/pages/worksheet/views/util';
import { getAdvanceSetting } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import { NavSet } from './components';
import StructureSet from './components/StructureSet';
import { ViewSettingWrap } from './style';

const DisplayControlOption = styled(FlexCenter)`
  .icon {
    font-size: var(--font-lg);
    color: var(--color-text-secondary);
    margin-right: var(--space-1);
  }
  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-left: var(--space-1);
  }
`;

const WrapBoard = styled.div`
  .inputCon {
    padding-left: 34px;
  }
  input {
    margin-left: 13px;
    height: 36px;
    background: var(--color-background-primary);
    border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
    line-height: 36px;
    border: 1px solid var(--color-border-primary);
    padding: 0 13px;
  }
`;

const SwitchStyle = styled.div`
  display: inline-block;
  .switchText {
    margin-right: 6px;
    line-height: 24px;
  }
  .icon {
    vertical-align: middle;
    &-ic_toggle_on {
      color: var(--color-success);
    }
    &-ic_toggle_off {
      color: var(--color-text-disabled);
    }
  }
`;

const SelectValue = styled(DisplayControlOption)`
  &:hover {
    .icon {
      color: var(--color-primary);
    }
  }
`;

export default class CardAppearance extends Component<any, any> {
  static override propTypes = {};
  static defaultProps = {};
  constructor(props: Readonly<object>) {
    super(props);

    this.state = {
      relateControls: [],
      emptyname: '',
      showChangeName: false,
    };
  }

  override componentDidMount() {
    const { view } = this.props;
    const { emptyname = '' } = getAdvanceSetting(view);
    this.setState({
      emptyname,
    });
  }

  override componentDidUpdate(prevProps: { view?: { viewId?: string | undefined } | undefined }) {
    if (!shallowEqual(prevProps, this.props)) {
      const { view } = this.props;
      const { emptyname = '' } = getAdvanceSetting(view);

      if (emptyname !== getAdvanceSetting(prevProps.view || {})['emptyname']) {
        this.setState({
          emptyname,
        });
      }
    }
  }

  override render() {
    const { showChangeName } = this.state;
    const { worksheetControls, currentSheetInfo, updateCurrentView, view, appId, columns } = this.props;
    const allCanSelectFieldsInBoardControls = filterAndFormatterControls({
      controls: columns,
      formatter: ({ controlName, controlId, type }) => ({
        value: controlId,
        text: controlName,
        icon: getIconByType(type, false),
      }),
    });
    const { viewControl, childType, viewType, advancedSetting } = view;
    const viewControlData = worksheetControls.find((o: FormControl) => o.controlId === viewControl) || {};
    const {
      navshow = [26, 27, 48].includes(viewControlData.type) ||
      (viewControlData.type === 30 && [26, 27, 48].includes(viewControlData.sourceControlType))
        ? '1'
        : '0',
      navempty = '1', //默认显示
      freezenav = '0', //默认关闭
      groupsetting,
    } = getAdvanceSetting(view);
    const isBoardView = String(viewType) === '1';
    const isHierarchyView = String(viewType) === '2';
    const isMultiHierarchyView = isHierarchyView && String(childType) === '2';
    // let navfilters = getAdvanceSetting(view).navfilters;
    // const isShowDisplayConfig = () => {
    //   // 人员看板不显示此配置
    //   const { type } = find(worksheetControls, item => item.controlId === viewControl) || {};
    //   return type !== 26;
    // };

    const getViewSelectFields = () => {
      if (viewControl === 'create') {
        return [
          {
            text: _l('父-子'),
            value: 'create',
            icon: 'link-worksheet',
          },
        ];
      }

      return isHierarchyView
        ? hierarchyViewCanSelectFields({
            worksheetId: currentSheetInfo.worksheetId,
            controls: worksheetControls,
          })
        : allCanSelectFieldsInBoardControls;
    };

    return (
      <ViewSettingWrap>
        {!isMultiHierarchyView && (
          <Fragment>
            <div className="title withSwitchConfig" style={{ marginTop: '0px' }}>
              {isHierarchyView ? _l('关联本表字段') : _l('分组字段')}
            </div>
            <div className="settingContent">
              <Dropdown
                data={getViewSelectFields()}
                value={viewControl}
                className="allCanSelectFields"
                hoverTheme
                renderTitle={obj => {
                  const icon = obj?.icon;
                  const text = obj?.text;
                  const groupControl = worksheetControls.find((o: FormControl) => o.controlId === viewControl);
                  const isErr = viewControl && !groupControl;
                  return (
                    <SelectValue className={cx({ Red: isErr })}>
                      <Icon icon={!isErr ? icon : 'error1'} className={cx({ Red: isErr })} />
                      <span>{!isErr ? text : _l('字段已删除')}</span>
                    </SelectValue>
                  );
                }}
                onChange={value => {
                  if (viewControl === value) {
                    return;
                  }

                  let advanced: { navsorts: string; customitems: string; navshow?: string; navfilters?: string } = {
                    navsorts: '',
                    customitems: '',
                  };
                  const viewControlData = worksheetControls.find((o: FormControl) => o.controlId === value) || {};
                  const type = viewControlData.type === 30 ? viewControlData.sourceControlType : viewControlData.type;

                  if (
                    (!['0'].includes(navshow) && ![26, 27, 48].includes(type)) ||
                    (!['1'].includes(navshow) && [26, 27, 48].includes(type))
                  ) {
                    //显示指定项和全部 不重置显示项设置
                    advanced = {
                      ...advanced,
                      navshow: [26, 27, 48].includes(type) ? '1' : '0',
                      navfilters: JSON.stringify([]),
                    };
                  }

                  updateCurrentView({
                    ...view,
                    appId,
                    viewControl: value,
                    advancedSetting: advanced,
                    editAdKeys: Object.keys(advanced),
                    editAttrs: ['viewControl', 'advancedSetting'],
                  });
                }}
                border
                style={{ width: '100%' }}
                placeholder={_l('请选择')}
              />
            </div>
            {isBoardView && (
              <NavSet
                {...this.props}
                navGroupId={viewControl}
                viewControlData={
                  worksheetControls.find((o: FormControl) => o.controlId === _.get(view, 'viewControl')) || {}
                }
              />
            )}
            {isBoardView && (
              <WrapBoard>
                <div className="flexRow alignItemsCenter">
                  <div className="flex">
                    <SwitchStyle>
                      <Icon
                        icon={navempty === '1' ? 'ic_toggle_on' : 'ic_toggle_off'}
                        className="Font28 Hand"
                        onClick={() => {
                          updateCurrentView({
                            ...view,
                            appId,
                            advancedSetting: {
                              navempty: navempty === '0' ? '1' : '0',
                            },
                            editAttrs: ['advancedSetting'],
                            editAdKeys: ['navempty'],
                          });
                        }}
                      />
                      <div className="switchText InlineBlock Normal mLeft12 mTop8">
                        {_l('启用“未指定”看板')}
                        <Tooltip
                          title={
                            <span>
                              {_l(
                                '开启后，第1个看板显示“未指定”。将所有未设置分组的记录显示在“未指定”看板中。当没有未分组数据时，自动隐藏此看板',
                              )}
                            </span>
                          }
                          placement="top"
                        >
                          <Icon icon="help" className="Font16 textTertiary mLeft3 TxtMiddle" />
                        </Tooltip>
                      </div>
                    </SwitchStyle>
                  </div>
                  {navempty === '1' && (
                    <Tooltip title={_l('重命名')}>
                      <Icon
                        icon="rename_input"
                        className="Font18 textTertiary mLeft3 TxtMiddle Hand pRight5"
                        onClick={() => {
                          this.setState({ showChangeName: true });
                        }}
                      />
                    </Tooltip>
                  )}
                </div>
                <div className="mTop4" />
                <SwitchStyle>
                  <Icon
                    icon={freezenav === '1' ? 'ic_toggle_on' : 'ic_toggle_off'}
                    className={cx(
                      'Font28',
                      _.get(safeParse(groupsetting, 'array'), '[0].controlId') ? 'cursorNotAllowed' : 'Hand',
                    )}
                    onClick={() => {
                      if (_.get(safeParse(groupsetting, 'array'), '[0].controlId')) return;
                      updateCurrentView({
                        ...view,
                        appId,
                        advancedSetting: { freezenav: freezenav === '0' ? '1' : '0' },
                        editAttrs: ['advancedSetting'],
                        editAdKeys: ['freezenav'],
                      });
                    }}
                  />
                  <div className="switchText InlineBlock Normal mLeft12">
                    {_l('固定第1个看板')}
                    <Tooltip title={_l('当看板滚动时，始终固定第1个看板在左侧，方便向其他看板中拖拽记录。')}>
                      <Icon icon="help" className="Font16 textTertiary mLeft3 TxtMiddle" />
                    </Tooltip>
                  </div>
                </SwitchStyle>
              </WrapBoard>
            )}
            <div className="line mTop32 mBottom32" />
          </Fragment>
        )}
        {isHierarchyView && (
          <StructureSet
            updateCurrentView={updateCurrentView}
            view={view}
            appId={appId}
            {..._.pick(this.props, ['worksheetId', 'projectId', 'columns'])}
          />
        )}
        {showChangeName && (
          <ChangeName
            onChange={value => {
              updateCurrentView({
                ...view,
                appId,
                advancedSetting: { emptyname: value.trim() },
                editAttrs: ['advancedSetting'],
                editAdKeys: ['emptyname'],
              });
              this.setState({ showChangeName: false });
            }}
            name={advancedSetting.emptyname}
            onCancel={() => {
              this.setState({ showChangeName: false });
            }}
          />
        )}
      </ViewSettingWrap>
    );
  }
}
