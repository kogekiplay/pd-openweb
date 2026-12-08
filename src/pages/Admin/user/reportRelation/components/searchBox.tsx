import { Icon } from 'ming-ui';
import { dialogSelectUser } from 'ming-ui/functions';

export default ({
  projectId,
  onChange = () => {},
}: {
  projectId: string;
  onChange?: (user: { accountId?: string }) => void;
}) => {
  const selectUser = (e: React.MouseEvent) => {
    e.stopPropagation();

    dialogSelectUser({
      sourceId: 0,
      fromType: 0,
      fromAdmin: true,
      SelectUserSettings: {
        filterAll: true, // 过滤全部
        filterFriend: true, // 是否过滤好友
        filterOthers: true,
        filterOtherProject: true,
        filterResigned: false,
        projectId,
        inProject: true,
        unique: true,
        callback: users => {
          onChange(users[0]);
        },
      },
    });
  };

  return (
    <div className="searchUserBox Relative Hand" onClick={selectUser}>
      <Icon icon="charger" className="Left Font16 selectIcon mRight8" />
      <span className="Font13">{_l('查看成员')}</span>
    </div>
  );
};
