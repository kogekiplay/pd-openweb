import { Fragment, memo, useMemo, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';
import SelectOrgRole from 'mobile/components/SelectOrgRole';
import DisabledDepartmentAndRoleName from 'src/components/DisabledDepartmentAndRoleName';
import { dealUserRange } from '../../../core/utils';

type Role = {
  organizeId?: string | undefined;
  id?: string | undefined;
  organizeName?: string | undefined;
  name?: string | undefined;
  disabled?: boolean | undefined;
};

type Props = Parameters<typeof dealUserRange>[0] & {
  projectId?: string | undefined;
  disabled?: boolean | undefined;
  formDisabled?: boolean | undefined;
  enumDefault?: number | undefined;
  formData?: Parameters<typeof dealUserRange>[1] | undefined;
  masterData?: Parameters<typeof dealUserRange>[2] | undefined;
  value?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
};

function OrgRole(props: Props) {
  const {
    projectId,
    disabled,
    formDisabled,
    enumDefault,
    formData = [],
    masterData = {},
    value,
    onChange = () => {},
  } = props;
  const rawOrgRoles = useMemo<Role[]>(() => safeParse(value || '[]', 'array'), [value]);
  const selectOrgRoles = useMemo(
    () =>
      rawOrgRoles.map(item => {
        const organizeId = item.organizeId ?? item.id;
        const organizeName = item.organizeName ?? item.name;

        return {
          ...item,
          organizeId,
          id: organizeId,
          organizeName,
          name: organizeName,
        };
      }),
    [rawOrgRoles],
  );
  const orgRange = dealUserRange(props, formData, masterData);
  const [showMobileOrgRole, setShowMobileOrgRole] = useState(false);
  const isUnique = enumDefault === 0;
  const hasSelectedOrgRoles = selectOrgRoles.length > 0;
  const firstSelectedOrgRole = selectOrgRoles[0];

  const pickOrgRole = () => {
    if (formDisabled || disabled) return;

    if (!_.find(md.global.Account.projects, item => item.projectId === projectId)) {
      alert(_l('您不是该组织成员，无法获取其组织角色列表，请联系组织管理员'), 3);
      return;
    }

    setShowMobileOrgRole(true);
  };

  const onSave = (data: Role[]) => {
    const filterData = data.map(i => ({ organizeId: i.organizeId, organizeName: i.organizeName }));
    const newData = isUnique ? filterData : _.uniqBy(filterData, 'organizeId');

    onChange(JSON.stringify(newData));
  };

  const removeOrgRole = (organizeId: string | undefined) => {
    const newValue = rawOrgRoles.filter(item => (item.organizeId ?? item.id) !== organizeId);

    onChange(JSON.stringify(newValue));
  };

  const renderItem = (item: Role) => {
    return (
      <span key={item.organizeId} className="customFormCapsule">
        {item.disabled ? (
          <DisabledDepartmentAndRoleName
            className="ellipsis"
            disabled={item.disabled}
            name={item.organizeName}
            isRole={true}
          />
        ) : (
          item.organizeName
        )}
        {!isUnique && !disabled && (
          <Icon icon="minus-square" className="capsuleDel" onClick={() => removeOrgRole(item.organizeId)} />
        )}
      </span>
    );
  };

  return (
    <div
      className={cx('customFormControlBox controlMinHeight customFormControlCapsuleBox', {
        controlEditReadonly: !formDisabled && hasSelectedOrgRoles && disabled,
        controlDisabled: formDisabled,
        customFormControlNoBorder: !isUnique,
      })}
      onClick={isUnique ? pickOrgRole : () => {}}
    >
      {isUnique ? (
        <div className="flexRow alignItemsCenter" style={{ width: '100%' }}>
          {hasSelectedOrgRoles ? (
            <div className="flex">{renderItem(firstSelectedOrgRole!)}</div>
          ) : (
            <div className="flex textDisabled">{_l('请选择')}</div>
          )}
          {!formDisabled && <Icon icon="arrow-right-border" className="Font16 textDisabled" />}
        </div>
      ) : (
        <Fragment>
          {selectOrgRoles.map(item => renderItem(item))}
          {!disabled && (
            <div className="TxtCenter customFormAddBtn" onClick={pickOrgRole}>
              <Icon icon="add" />
            </div>
          )}
        </Fragment>
      )}

      {showMobileOrgRole && (
        <SelectOrgRole
          projectId={projectId}
          visible={true}
          unique={isUnique}
          hideClearBtn={false}
          selectOrgRoles={selectOrgRoles}
          onClose={() => setShowMobileOrgRole(false)}
          onSave={onSave}
          appointedOrganizeIds={_.get(orgRange, 'appointedOrganizeIds')}
        />
      )}
    </div>
  );
}

OrgRole.propTypes = {
  projectId: PropTypes.string,
  disabled: PropTypes.bool,
  formDisabled: PropTypes.bool,
  enumDefault: PropTypes.number,
  formData: PropTypes.array,
  appId: PropTypes.string,
  masterData: PropTypes.object,
  advancedSetting: PropTypes.object,
  value: PropTypes.string,
  onChange: PropTypes.func,
  triggerCustomEvent: PropTypes.func,
};

export default memo(OrgRole, (prevProps, nextProps) => {
  return _.isEqual(
    _.pick(prevProps, ['value', 'disabled', 'formDisabled']),
    _.pick(nextProps, ['value', 'disabled', 'formDisabled']),
  );
});
