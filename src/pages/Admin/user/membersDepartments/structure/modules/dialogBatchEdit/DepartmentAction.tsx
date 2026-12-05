import React from 'react';
import ClickAway from 'ming-ui/components/ClickAway';

interface DepartmentActionProps {
  isShowAct?: boolean | undefined;
  isTop?: boolean | undefined;
  isPosition?: boolean | undefined;
  deleteFn: () => void;
  setToTop?: (() => void) | undefined;
}

const UnwrappedDepartmentAction = class DepartmentAction extends React.Component<any, any> {
  constructor(props: DepartmentActionProps) {
    super(props);
  }

  override render() {
    const { isShowAct = false, isTop = false, isPosition = false, deleteFn, setToTop } = this.props;

    if (!isShowAct) {
      return '';
    }

    return (
      <ul>
        {!isTop && !isPosition && (
          <li
            onClick={() => {
              setToTop();
            }}
          >
            {_l('设为主属部门')}
          </li>
        )}
        <li
          onClick={() => {
            deleteFn();
          }}
        >
          {_l('删除')}
        </li>
      </ul>
    );
  }
};
const DepartmentAction = ClickAway.wrap(UnwrappedDepartmentAction);
export default DepartmentAction;
