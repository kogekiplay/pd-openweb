import PropTypes from 'prop-types';
import { Icon } from 'ming-ui';

function User(props: {
  avatar?: string | undefined;
  fullname?: string | undefined;
  department?: string | undefined;
  job?: string | undefined;
  clickHandler?: (() => void) | undefined;
  subTotalCount?: number | undefined;
  status?: number | undefined;
}) {
  const { avatar, fullname, department, job, clickHandler, subTotalCount } = props;
  const _props = clickHandler
    ? {
        onClick: clickHandler,
      }
    : {};
  return (
    <div className="userItem" {..._props}>
      <img src={avatar} className="avatar" />
      <div className="info">
        <div className="name flexRow alignItemsCenter">
          <span className="ellipsis flex">{fullname}</span>
          {subTotalCount && subTotalCount > 0 && props.status !== 1 ? (
            <span className="resignedTag mRight16">{_l('已离职')}</span>
          ) : (
            ''
          )}
        </div>
        <div className="department">{department}</div>
        <div className="job">{job}</div>
      </div>
      {subTotalCount && subTotalCount > 0 ? (
        <div className="subordinateCount">
          <Icon icon="charger" className="textTertiary TxtMiddle Font14" />
          <span className="TxtMiddle textPrimary mLeft5">{subTotalCount}</span>
        </div>
      ) : props.status !== 1 ? (
        <span className="resignedTag">{_l('已离职')}</span>
      ) : null}
    </div>
  );
}

User.propTypes = {
  avatar: PropTypes.string,
  fullname: PropTypes.string,
  department: PropTypes.string,
  job: PropTypes.string,
  subordinates: PropTypes.arrayOf(PropTypes.string),
  clickHandler: PropTypes.func,
};

export default User;
