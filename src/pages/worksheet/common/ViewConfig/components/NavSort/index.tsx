import React, { useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dropdown, Icon } from 'ming-ui';
import { getAdvanceSetting } from 'src/pages/widgetConfig/util/index.js';
import { isSameType } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { settingStrings } from 'src/utils/advancedSettingBoundary';
import SortCustom from './customSet';
import SortInput from './SortInput';

const Wrap = styled.div`
  .sortInput {
    flex-shrink: 0;
    min-width: 0;
  }
  .custom {
    width: 92px;
    height: 36px;
    line-height: 36px;
    background: var(--color-background-primary);
    border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
    border: 1px solid var(--color-border-primary);
    i {
      color: var(--color-text-tertiary);
    }
    &:hover,
    &.has {
      border: 1px solid var(--color-primary);
      color: var(--color-primary-text);
      i {
        color: var(--color-primary-text);
      }
    }
  }
`;

type NavSortView = React.ComponentProps<typeof SortInput>['view'];
type NavSortPatch = Record<string, string> & { navsorts?: string; customitems?: string };
type NavSortControl = Partial<import('src/utils/controlTypes').FormControl>;
interface NavSortProps {
  view?: NavSortView | import('worksheet/types').WorksheetView | undefined;
  onChange: (patch: NavSortPatch) => void;
  projectId?: string | undefined;
  worksheetId?: string | undefined;
  appId?: string | undefined;
  controls?: import('src/utils/controlTypes').FormControl[] | undefined;
  advancedSetting?: object | undefined;
  navsortsKey?: string | undefined;
  customitemsKey?: string | undefined;
  viewControlData?: NavSortControl | undefined;
  hideSort?: boolean | undefined;
}

export default function (props: NavSortProps) {
  const {
    view,
    onChange,
    projectId,
    navsortsKey = 'navsorts',
    customitemsKey = 'customitems',
    viewControlData = {},
    hideSort,
  } = props;
  const [showCustom, setShow] = useState(false);
  const canCustom = true;
  const canSort = !isSameType([26, 27, 48], viewControlData);
  return (
    <React.Fragment>
      <div className="title mTop30 textPrimary Bold">{_l('排序')}</div>
      <Wrap className="flexRow alignItemsCenter mTop10">
        {/* 人员不支持字段排序 */}
        {canSort &&
          !hideSort &&
          (isSameType([29], viewControlData) ? (
            <SortInput
              className="flex mTop0 sortInput mRight10"
              {...(props as NavSortProps & { view: NavSortView })}
              advancedSettingKey={navsortsKey}
              viewControlData={viewControlData as React.ComponentProps<typeof SortInput>['viewControlData']}
              relationControls={viewControlData.relationControls!}
              onChange={data => {
                onChange({
                  [navsortsKey]: !data ? '[]' : _.get(data, `advancedSetting.${navsortsKey}`)!,
                });
              }}
              canClear
            />
          ) : (
            <Dropdown
              border
              cancelAble
              isAppendToBody
              className={cx('flex mTop0', { mRight10: canCustom })}
              value={
                !_.get(view, `advancedSetting.${navsortsKey}`) ? '0' : _.get(view, `advancedSetting.${navsortsKey}`)
              }
              data={[
                {
                  text: _l('升序'),
                  value: '0',
                },
                {
                  text: _l('降序'),
                  value: '1',
                },
              ]}
              onChange={value => {
                onChange({
                  [navsortsKey]: !value ? '' : value,
                });
              }}
            />
          ))}
        {canCustom && (
          <span
            className={cx('custom hoverColorPrimary TxtCenter Hand', {
              has: settingStrings(getAdvanceSetting(view, customitemsKey)).length > 0,
            })}
            onClick={() => {
              setShow(true);
            }}
          >
            <Icon type="folder-sort" className="" />
            {_l('自定义')}
          </span>
        )}
        {showCustom && (
          <SortCustom
            {...props}
            view={props.view}
            projectId={projectId}
            maxCount={50}
            controlInfo={viewControlData}
            title={_l('自定义排序')}
            advancedSettingKey={customitemsKey}
            description={_l('最多可对50项排序，设置排序的项显示在最前')}
            onChange={(infos: Array<Record<string, unknown>>) => {
              const type = viewControlData.type === 30 ? viewControlData.sourceControlType : viewControlData.type;
              let values: unknown[] = [];

              switch (type) {
                case 29:
                case 26:
                case 27:
                case 48:
                  const key =
                    29 === type ? 'rowid' : 26 === type ? 'accountId' : 27 === type ? 'departmentId' : 'organizeId';
                  values = infos.map(o => o[key]);
                  break;
                default:
                  values = infos;
                  break;
              }

              values = values.slice(0, 50);
              onChange({
                [customitemsKey]: JSON.stringify(values),
              });
              setShow(false);
            }}
            onClose={() => {
              setShow(false);
            }}
            addTxt={_l('排序项')}
          />
        )}
      </Wrap>
    </React.Fragment>
  );
}
