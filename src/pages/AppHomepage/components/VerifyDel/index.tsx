import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { func, string } from 'prop-types';
import { Dialog, Icon, Input } from 'ming-ui';
import './index.less';

type DeleteTarget = { name?: string | undefined; [key: string]: unknown };
type VerifyDelProps = {
  name?: string | undefined;
  para?: DeleteTarget | undefined;
  onCancel?: (() => void) | undefined;
  cancelText?: string | undefined;
} & (
  | { mode?: false | 0 | '' | undefined; onOk?: ((target: '') => void) | undefined }
  | { mode: string | number | true; onOk?: ((target: DeleteTarget) => void) | undefined }
);

export default class VerifyDel extends Component<VerifyDelProps> {
  static override propTypes = {
    name: string,
    onOk: func,
    onCancel: func,
    cancelText: string,
  };
  static defaultProps = {
    onOk: _.noop,
    onCancel: _.noop,
    cancelText: _l('删除应用'),
    name: '',
  };
  constructor(props: VerifyDelProps) {
    super(props);
  }
  override state = {
    isDelChecked: false,
    value: '',
    delObj: {} as DeleteTarget,
  };
  override componentDidMount() {
    const { para = {}, mode } = this.props;

    if (mode) {
      this.setState({
        delObj: para,
      });
    }
  }
  toggleChecked = () => {
    this.setState({
      isDelChecked: !this.state.isDelChecked,
    });
  };
  override render() {
    const { onOk, onCancel, cancelText, name, mode } = this.props;
    const { value, delObj = {} } = this.state;
    const currentName = (mode ? delObj.name : name) || '';
    const isCanDel = value.trim() === currentName.trim();
    return (
      <Dialog
        style={{ width: '560px' }}
        visible
        className="verifyDelDialog"
        title={null}
        footer={null}
        onCancel={onCancel}
      >
        <div className="verifyContent">
          <div className="title">
            <Icon icon="error" className="error" style={{ fontSize: '28px', marginRight: '8px' }} />
            {_l('删除应用 “%0”', currentName)}
          </div>
          <div className="hint">
            <span style={{ color: 'var(--color-text-title)', fontWeight: 'bold' }}>
              {_l('注意：应用下所有配置与数据(包括聚合表)将被删除，删除后可在工作台首页回收站恢复。')}
            </span>
            <div>{_l('请确认所有应用成员都不再需要此应用后，再执行此操作')}</div>
          </div>
          <div className="inputVerify">
            <p>{_l('请输入应用名称，表示您确认删除此应用')}</p>
            <Input value={value} onChange={value => this.setState({ value })} />
          </div>
          {/* <Checkbox text={_l('我确认执行此操作')} className="verifyCheckbox" checked={isDelChecked} onClick={() => this.toggleChecked()} /> */}
          <div className="btnBox">
            <button className="btnCancel" onClick={onCancel}>
              {_l('取消')}
            </button>
            <button
              onClick={() => (onOk as (target: DeleteTarget | '') => void)(mode ? delObj : '')}
              disabled={!isCanDel}
              className={cx('btnOk', { btnDel: isCanDel })}
            >
              {cancelText}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }
}
