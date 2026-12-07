import { Component } from 'react';
import _ from 'lodash';
import homeAppAjax from 'src/api/homeApp';
import worksheetAjax from 'src/api/worksheet';

interface WorksheetFileMessageProps {
  message: import('../../../redux/types').ChatMessage;
  session?: import('../../../redux/types').ChatSession | undefined;
}

interface WorksheetFileMessageState {
  from?: string | string[] | undefined;
}

export default class WorksheetFileMessage extends Component<WorksheetFileMessageProps, WorksheetFileMessageState> {
  private mounted = false;

  constructor(props: WorksheetFileMessageProps) {
    super(props);
    this.state = {};
  }
  override componentDidMount() {
    this.mounted = true;
    this.loadFrom();
  }
  override componentWillUnmount() {
    this.mounted = false;
  }
  handleOpenWorksheet() {
    const { card } = this.props.message;
    window.open(card!.url);
  }
  loadFrom() {
    const { card = {} } = this.props.message;
    const { from, appId, worksheetId } = (card.extra as { from?: string; appId?: string; worksheetId?: string }) || {};

    if (!appId && !worksheetId) {
      this.setState({
        from: _l('应用'),
      });
      return;
    }

    let promise;

    if (_.includes(['report', 'customPage', 'chatbot'], from!)) {
      promise = homeAppAjax.getApp({ appId }).then(data => _l('"%0"应用', data.name));
    } else {
      promise = worksheetAjax.getWorksheetInfo({ worksheetId }).then(data => _l('"%0"工作表', data.name));
    }

    Promise.all([promise])
      .then(name => {
        if (this.mounted) this.setState({ from: name });
      })
      .catch(() => {
        if (this.mounted) this.setState({ from: _l('应用') });
      });
  }
  override render() {
    const { card } = this.props.message;
    return (
      <div className="Message-file" onClick={this.handleOpenWorksheet.bind(this)}>
        <div className="Message-fileIcon">
          <i className="fileIcon-worksheet" style={{ width: 40 }} />
        </div>
        <div className="Message-fileInfo">
          <div className="Message-fileName">{card!.title}</div>
          <div className="Message-fileSize ellipsis">{_l('来自%0', this.state.from as string | undefined)}</div>
        </div>
      </div>
    );
  }
}
