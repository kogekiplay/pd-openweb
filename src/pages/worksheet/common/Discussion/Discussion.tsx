import { Component } from 'react';
import ClickAway from 'ming-ui/components/ClickAway';
import DiscussLogFile from '../../components/DiscussLogFile';
import './Discussion.less';

interface DiscussionProps {
  discussSwitch?: boolean | undefined;
  onClose: () => void;
  title: string;
  projectId: string;
  worksheetId: string;
  appId: string;
  appSectionId?: string;
  viewId?: string;
  isWorksheetDiscuss?: boolean;
}

const ClickAwayable = ClickAway;
const clickAwayExceptions = [
  '.Discussion',
  '.folderSelectDialog',
  '.addLinkFileDialog',
  '#attachemntsPreviewContainer',
  '.mdEmotion',
  '.discussionFilterCon > .List',
  '.mui-dialog-container',
  '.mentionsAutocompleteList',
  '.discussionFilterCon',
];

export default class Discussion extends Component<DiscussionProps> {
  constructor(props: DiscussionProps) {
    super(props);
  }
  override render() {
    let hiddenTabs = ['discussPortal', 'approval', 'workflow', 'pay', 'logs']; //工作表讨论暂时不支持外部讨论功能

    if (!this.props.discussSwitch) {
      // 工作表讨论权限
      hiddenTabs.push('discuss', 'files');
    }

    return (
      <div className="Discussion">
        <ClickAwayable onClickAway={this.props.onClose} onClickAwayExceptions={clickAwayExceptions}>
          <DiscussLogFile
            hiddenTabs={hiddenTabs}
            title={this.props.title}
            projectId={this.props.projectId}
            worksheetId={this.props.worksheetId}
            appId={this.props.appId}
            appSectionId={this.props.appSectionId}
            viewId={this.props.viewId}
            rowId=""
            isWorksheetDiscuss={this.props.isWorksheetDiscuss}
            // addCallback={this.handelAddDiscussion}
          />
        </ClickAwayable>
      </div>
    );
  }
}
