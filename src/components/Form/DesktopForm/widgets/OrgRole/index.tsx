import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Popover } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon, SortableList } from 'ming-ui';
import type { SortableRenderItemOptions } from 'ming-ui/components/SortableList';
import type { FormControl, SelectedEntityValue } from 'src/utils/controlTypes';
import { quickSelectRole } from 'ming-ui/functions';
import DisabledDepartmentAndRoleName from 'src/components/DisabledDepartmentAndRoleName';
import { useWidgetEvent } from '../../../core/useFormEventManager';
import { dealUserRange } from '../../../core/utils';
import QuickOperate from '../UserSelect/QuickOperate';

type Props = Omit<FormControl, 'value'> & {
  projectId: string;
  value?: string | undefined;
  formData?: FormControl[] | undefined;
  formItemId?: string | undefined;
  onChange: (value: string) => void;
};

const OrgRole = (props: Props) => {
  const { disabled, enumDefault, onChange, value, projectId, formData, formItemId } = props;
  const [showId, setShowId] = useState<string | undefined>('');
  const pickRef = useRef<HTMLDivElement | null>(null);
  const destoryRef = useRef<(() => void) | null>(null);
  const currentValueRef = useRef<SelectedEntityValue[]>(safeParse(value || '[]'));

  const currentValue = useMemo(() => {
    const result = safeParse(value || '[]');
    currentValueRef.current = result;
    return result;
  }, [value]);

  useWidgetEvent(
    formItemId,
    useCallback(data => {
      const { triggerType } = data;

      switch (triggerType) {
        case 'Enter':
          if (destoryRef.current) return;
          pickOrgRole();
          break;
        case 'trigger_tab_enter':
        case 'trigger_tab_leave':
          if (destoryRef.current) {
            destoryRef.current();
            destoryRef.current = null;
          }

          break;
        default:
          break;
      }
    }, []),
  );

  /**
   * 选择组织角色
   */
  const pickOrgRole = (replaceItem?: SelectedEntityValue | undefined) => {
    if (!_.find(md.global.Account.projects, item => item.projectId === projectId)) {
      alert(_l('您不是该组织成员，无法获取其组织角色列表，请联系组织管理员'), 3);
      return;
    }

    const orgRange = dealUserRange(props, formData);
    const unique = enumDefault === 0 || !!replaceItem;
    const { destory } = quickSelectRole(pickRef.current, {
      projectId,
      unique,
      offset: {
        top: 16,
        left: -16,
      },
      value: currentValueRef.current,
      onSave: (data: SelectedEntityValue[], isCancel: boolean) => {
        onSave(data, isCancel, replaceItem);
        if (unique && destoryRef.current) {
          destoryRef.current();
          destoryRef.current = null;
        }
      },
      appointedOrganizeIds: _.get(orgRange, 'appointedOrganizeIds'),
    });

    destoryRef.current = destory;
  };

  const onSave = (data: SelectedEntityValue[], isCancel = false, replaceItem: SelectedEntityValue | undefined) => {
    const valueArr = currentValueRef.current;
    const lastIds = _.sortedUniq(valueArr.map(l => l.organizeId));
    const newIds = _.sortedUniq(data.map(l => l.organizeId));

    if ((_.isEmpty(data) || _.isEqual(lastIds, newIds)) && !isCancel) return;

    const filterData = data.map(i => ({ organizeId: i.organizeId, organizeName: i.organizeName }));
    let newData: SelectedEntityValue[] = enumDefault === 0 ? filterData : valueArr;

    if (enumDefault !== 0 || isCancel) {
      newData = isCancel
        ? newData.filter(l => l.organizeId !== filterData[0]!.organizeId)
        : _.uniqBy(
            replaceItem
              ? newData.map(v => (v.organizeId === replaceItem.organizeId ? filterData[0]! : v))
              : newData.concat(filterData),
            'organizeId',
          );
    }

    onChange(JSON.stringify(newData));
  };

  /**
   * 删除组织角色
   */
  const removeOrgRole = (organizeId: string | undefined) => {
    const newValue = (JSON.parse(value!) as SelectedEntityValue[]).filter(item => item.organizeId !== organizeId);
    onChange(JSON.stringify(newValue));
  };

  const renderItem = ({ item, dragging, items = [], isLayer }: SortableRenderItemOptions<SelectedEntityValue>) => {
    const disablePopover = disabled || dragging || isLayer;
    const showMenu = showId === item.organizeId && !disablePopover;

    return (
      <Popover
        title={null}
        placement="bottomLeft"
        classNames={{ root: "quickConfigPopover" }}
        trigger={['click', 'contextMenu']}
        open={showMenu}
        onOpenChange={visible => {
          if (disablePopover) return;
          setShowId(visible ? item.organizeId : '');
        }}
        content={
          disablePopover ? null : (
            <QuickOperate
              {...props}
              item={item}
              handleRemove={() => removeOrgRole(item.organizeId)}
              handlePick={() => pickOrgRole(item)}
              closePopover={() => setShowId('')}
            />
          )
        }
      >
        <div
          className={cx('customFormControlTags pLeft10', {
            clickActive: showMenu,
          })}
          key={item.organizeId}
        >
          <DisabledDepartmentAndRoleName
            className="ellipsis"
            style={{ maxWidth: 200 }}
            disabled={item.disabled}
            name={item.organizeName}
            isRole={true}
          />

          {((enumDefault === 0 && items.length === 1) || enumDefault !== 0) && !disabled && (
            <Icon icon="minus-square" className="Font16 tagDel" onClick={() => removeOrgRole(item.organizeId)} />
          )}
        </div>
      </Popover>
    );
  };

  return (
    <div className="customFormControlBox customFormControlUser">
      <SortableList
        items={currentValue}
        canDrag={!disabled && enumDefault !== 0}
        itemKey="organizeId"
        itemClassName="inlineFlex grab"
        direction="vertical"
        renderBody
        renderItem={item => renderItem(item)}
        onSortEnd={items => {
          setShowId('');
          onChange(JSON.stringify(items));
        }}
      />

      {!disabled && (
        <div
          className="TxtCenter textSecondary hoverBorderColorPrimary hoverColorPrimary pointer addBtn"
          onClick={() => pickOrgRole()}
          ref={pickRef}
        >
          <Icon
            icon={enumDefault === 0 && currentValue.length ? 'swap_horiz' : 'plus'}
            className={enumDefault === 0 && currentValue.length ? 'Font16' : 'Font14'}
          />
        </div>
      )}
    </div>
  );
};

OrgRole.propTypes = {
  disabled: PropTypes.bool,
  value: PropTypes.string,
  projectId: PropTypes.string,
  enumDefault: PropTypes.number,
  onChange: PropTypes.func,
};

export default memo(OrgRole, (prevProps, nextProps) => {
  return _.isEqual(_.pick(prevProps, ['value', 'disabled']), _.pick(nextProps, ['value', 'disabled']));
});
