import cx from 'classnames';
import { Icon } from 'ming-ui';
import addFriends from 'src/components/addFriends';
import createCalendar from 'src/components/createCalendar/load';
import createTask from 'src/components/createTask/load';
import createFeed from 'src/pages/feed/components/createFeed/load';
import createGroup from 'src/pages/Group/createGroup/load';
import { pathCompletion } from 'src/utils/common';
import './index.less';

export default function UserMenu({ onClose = () => {} }) {
  const feedVisible = !md.global.SysSettings.forbidSuites.includes('1');
  const taskVisible = !md.global.SysSettings.forbidSuites.includes('2');
  const calendarVisible = !md.global.SysSettings.forbidSuites.includes('3');
  const knowledgeVisible = !md.global.SysSettings.forbidSuites.includes('4');

  return (
    <div className="commonTopBarMenu Relative Normal" onClick={onClose}>
      <ul>
        {feedVisible && (
          <li onClick={() => createFeed()}>
            <Icon icon="edit" className="Font14" />
            {_l('创建动态')}
          </li>
        )}
        {taskVisible && (
          <li onClick={() => createTask()}>
            <Icon icon="task-responsible" />
            {_l('创建任务')}
          </li>
        )}
        {calendarVisible && (
          <li onClick={() => createCalendar()}>
            <Icon icon="bellSchedule" />
            {_l('创建日程')}
          </li>
        )}
        {knowledgeVisible && (
          <li onClick={() => window.open(pathCompletion('/apps/kcupload'))}>
            <Icon icon="cloud_upload" />
            {_l('上传文件')}
          </li>
        )}
      </ul>
      <ul
        className={cx({
          'BorderTopGrayC mTop5 pTop5': feedVisible || taskVisible || calendarVisible || knowledgeVisible,
        })}
      >
        <li onClick={() => addFriends({ selectProject: true })} className="inviteMember">
          <Icon icon="invite" />
          {_l('邀请')}
        </li>
        <li onClick={() => createGroup({})} className="linkCreateGroup">
          <Icon icon="group" />
          {_l('群组')}
        </li>
      </ul>
    </div>
  );
}
