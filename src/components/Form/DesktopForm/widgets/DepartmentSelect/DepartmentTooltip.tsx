import { forwardRef, useState } from 'react';
import _ from 'lodash';
import { Tooltip } from 'ming-ui/antd-components';
import departmentAjax from 'src/api/department';

const DepartmentTooltip = forwardRef(function DepartmentTooltip(props: any, ref) {
  const { item = {}, projectId, advancedSetting = {}, dragging, disabled, children, ...triggerProps } = props;
  const { allpath } = advancedSetting;
  const [departmentName, setDepartmentName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleOpenChange = (open: boolean) => {
    triggerProps.onOpenChange?.(open);
    if (!open || allpath === '1' || item.departmentPath || departmentName || loading) return;
    if (!projectId || !item.departmentId || item.departmentId.includes('org')) return;

    setLoading(true);
    departmentAjax
      .getDepartmentFullNameByIds({
        projectId,
        departmentIds: [item.departmentId],
      })
      .then(res => {
        setLoading(false);
        const fullName = _.get(res, '0.name');
        if (fullName) {
          setDepartmentName(fullName);
        }
      })
      .catch(() => {
        setLoading(false);
      });
  };

  if (disabled) {
    return children;
  }

  const getTitle = () => {
    if (dragging) return null;
    if (allpath === '1') {
      return item.departmentName;
    }
    if (item.departmentPath) {
      return item.departmentPath
        .slice()
        .sort((a: { depth: number }, b: { depth: number }) => b.depth - a.depth)
        .map((i: { departmentName: string }) => i.departmentName)
        .concat(item.departmentName)
        .join('/');
    }
    return departmentName || item.departmentName;
  };

  return (
    <Tooltip
      {...triggerProps}
      ref={ref}
      title={getTitle()}
      placement="bottom"
      mouseEnterDelay={0.5}
      onOpenChange={handleOpenChange}
    >
      {children}
    </Tooltip>
  );
});

export default DepartmentTooltip;
