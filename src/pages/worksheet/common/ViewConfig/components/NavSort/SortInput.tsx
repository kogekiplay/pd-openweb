import { useSetState } from 'react-use';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { SYSTEM_CONTROLS } from 'worksheet/constants/enum';
import { EditInfo, SettingItem } from 'src/pages/widgetConfig/styled/index.js';
import { getAdvanceSetting } from 'src/pages/widgetConfig/util/index.js';
import Sort from 'src/pages/widgetConfig/widgetSetting/components/sublist/Sort';
import { settingSorts } from 'src/utils/advancedSettingBoundary';
import { getSortData } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';

interface SortInputProps {
  view: FormControl;
  onChange: (data?: FormControl) => void;
  relationControls: FormControl[];
  advancedSettingKey: string;
  viewControlData: { viewId?: string };
  canClear?: boolean;
  className?: string;
}

export default function (props: SortInputProps) {
  const {
    view,
    onChange,
    relationControls,
    advancedSettingKey,
    viewControlData,
    canClear,
  } = props;
  const [{ sortVisible }, setConfig] = useSetState({
    sortVisible: false,
  });

  const parsedSorts = settingSorts(getAdvanceSetting(view, advancedSettingKey));
  return (
    <SettingItem className={props.className}>
      <EditInfo className="pointer subListSortInput flexRow" onClick={() => setConfig({ sortVisible: true })}>
        <div className="overflow_ellipsis textPrimary flex">
          {parsedSorts.length > 0 ? (
            parsedSorts.reduce((p, item) => {
              const sortsRelationControls = relationControls
                .filter((column: FormControl) => !_.find(SYSTEM_CONTROLS, c => c.controlId === column.controlId))
                .concat(SYSTEM_CONTROLS);
              const control = sortsRelationControls.find(({ controlId }) => item.controlId === controlId) || {};
              const flag = item.isAsc === true ? 2 : 1;
              const { text = '' } = getSortData(control.type, control).find(item => item.value === flag) || {};
              const value = control.controlId ? `${control.controlName}：${text}` : '';
              return p ? `${p}；${value}` : value;
            }, '')
          ) : (
            <span className="textSecondary">
              {viewControlData.viewId ? _l('按关联视图的配置') : _l('未设置（按添加时间顺序）')}
            </span>
          )}
        </div>
        {canClear && parsedSorts.length > 0 && (
          <div
            className="clearBtn mRight10"
            onClick={e => {
              onChange();
              e.stopPropagation();
            }}
          >
            <Icon icon="cancel" className="Hand" />
          </div>
        )}
        <div className="edit">
          <Icon icon="edit" />
        </div>
      </EditInfo>
      {sortVisible && (
        <Sort
          {...props}
          data={view}
          advancedSettingKey={advancedSettingKey}
          fromRelate
          controls={relationControls.filter((o: FormControl) => o?.advancedSetting?.hide !== '1')} //排除隐藏的字段
          onChange={(data: FormControl) => {
            onChange(data);
          }}
          onClose={() => setConfig({ sortVisible: false })}
        />
      )}
    </SettingItem>
  );
}
