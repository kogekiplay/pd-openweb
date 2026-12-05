import { Component } from 'react';
import moment from 'moment';
import './dragPreview.less';

export default class DragPreview extends Component<any, any> {
  constructor(props: DragPreview['props']) {
    super(props);
  }

  override render() {
    const { data, preview } = this.props;
    return (
      <div id="ganttDragPreview">
        {data.startTime ? (
          <div className="dragPreviewStartTime">{moment(data.startTime).format('Do HH')}</div>
        ) : undefined}
        <div dangerouslySetInnerHTML={{ __html: preview }} />
        {data.deadline ? <div className="dragPreviewEndTime">{moment(data.deadline).format('Do HH')}</div> : undefined}
      </div>
    );
  }
}
