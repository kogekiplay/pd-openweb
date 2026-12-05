import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { Button, ConfigProvider, Input, Modal } from 'antd';
import { Icon } from 'ming-ui';

interface RenameModalProps {
  dialogVisible: boolean;
  rename?: string | undefined;
  onChangeRename: (rename: string) => void;
  onHideDialogVisible: (visible: boolean) => void;
}

export default class RenameModal extends Component<RenameModalProps, Pick<RenameModalProps, 'rename'>> {
  constructor(props: RenameModalProps) {
    super(props);
    this.state = {
      rename: props.rename,
    };
  }

  override componentDidUpdate(prevProps: RenameModalProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.rename !== prevProps.rename) {
        this.setState({
          rename: this.props.rename,
        });
      }
    }
  }
  handleSave = () => {
    const { rename } = this.state;
    this.props.onChangeRename(rename!);
    this.props.onHideDialogVisible(false);
  };
  renderFooter() {
    return (
      <div className="mTop20 mBottom10 pRight8">
        <ConfigProvider button={{ autoInsertSpace: false }}>
          <Button
            type="link"
            onClick={() => {
              this.props.onHideDialogVisible(false);
            }}
          >
            {_l('取消')}
          </Button>
          <Button type="primary" onClick={this.handleSave}>
            {_l('确认')}
          </Button>
        </ConfigProvider>
      </div>
    );
  }
  override render() {
    const { dialogVisible } = this.props;
    const { rename } = this.state;
    return (
      <Modal
        title={_l('重命名')}
        width={480}
        className="chartModal"
        open={dialogVisible}
        destroyOnHidden={true}
        centered={true}
        closeIcon={<Icon icon="close" className="Font20 pointer textTertiary" />}
        footer={this.renderFooter()}
        onCancel={() => {
          this.props.onHideDialogVisible(false);
        }}
      >
        <Input
          autoFocus={true}
          className="chartInput"
          value={rename}
          onChange={event => {
            this.setState({
              rename: event.target.value,
            });
          }}
        />
      </Modal>
    );
  }
}
