import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { Button, ConfigProvider, Input } from 'antd';
import styled from 'styled-components';
import reportConfig from '../../api/reportConfig';

const { TextArea } = Input;

const Con = styled.div`
  .ant-input:focus,
  .ant-input-focused {
    box-shadow: none !important;
  }
`;

interface ChartDescProps {
  desc: string;
  reportId?: string;
  onSave: (description: string) => void;
  onClose: () => void;
}

export default class ChartDesc extends Component<ChartDescProps, { desc: string }> {
  private unmounted = false;
  private saving = false;

  constructor(props: ChartDescProps) {
    super(props);
    const { desc } = props;
    this.state = {
      desc,
    };
  }

  override componentDidUpdate(prevProps: ChartDescProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.desc !== prevProps.desc) {
        this.setState({
          desc: this.props.desc,
        });
      }
    }
  }
  override componentWillUnmount() {
    this.unmounted = true;
  }

  handleSave = () => {
    if (this.saving) return;
    const newDesc = this.state.desc.trim();
    const { desc, reportId, onSave, onClose } = this.props;

    if (!reportId) {
      onSave(newDesc);
      onClose();
      return;
    }

    if (newDesc === desc) return;

    this.saving = true;
    reportConfig
      .updateReportName({ reportId, desc: newDesc })
      .then(result => {
        if (!result || this.unmounted) return;
        onSave(newDesc);
        onClose();
      })
      .catch(() => {})
      .finally(() => {
        this.saving = false;
      });
  };
  override render() {
    const { desc } = this.state;
    return (
      <Con className="bgCard z-depth-2 boderRadAll_4" style={{ width: 300, padding: 12 }}>
        <TextArea
          rows={4}
          autoSize={{ minRows: 4, maxRows: 6 }}
          placeholder={_l('添加图表描述')}
          value={desc}
          onChange={e => {
            this.setState({
              desc: e.target.value,
            });
          }}
        />
        <div className="TxtRight pTop20 pBottom5">
          <Button
            type="text"
            size="small"
            className="textSecondary hoverColorPrimaryLight"
            onClick={this.props.onClose}
          >
            {_l('取消')}
          </Button>
          <ConfigProvider button={{ autoInsertSpace: false }}>
            <Button type="primary" size="small" className="mLeft10 hoverBgColorPrimaryDark" onClick={this.handleSave}>
              {_l('保存')}
            </Button>
          </ConfigProvider>
        </div>
      </Con>
    );
  }
}
