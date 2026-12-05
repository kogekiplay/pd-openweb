import { Component } from 'react';
import { Checkbox } from 'antd';
import Trigger from '@rc-component/trigger';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog } from 'ming-ui';
import DatePickerFilter from 'src/pages/Admin/common/datePickerFilter';
import { addToken } from 'src/utils/common';
import 'rc-trigger/assets/index.css';

const Wrap = styled.div`
  color: var(--color-text-title);
  font-size: var(--font-sm);
  display: flex;
  flex-direction: column;
  .ant-checkbox-group {
    display: flex;
    flex-direction: column;
    .ant-checkbox-group-item {
      margin-top: var(--space-2);
    }
    .ant-checkbox {
      input {
        display: none;
      }
    }
  }
  .exportLine {
    width: 100%;
    height: 1px;
    background-color: var(--color-border-secondary);
    margin: var(--space-5) 0;
  }
  .exportData {
    width: 203px;
    height: 36px;
    border: 1px solid var(--color-border-primary);
    border-radius: var(--radius-sm);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--space-3);
    box-sizing: border-box;
    color: var(--color-text-secondary);
    font-size: var(--font-xs);
    margin-top: 10px;
    letter-spacing: 1px;
    cursor: pointer;
  }
`;

const plainOptions = [
  {
    label: _l('用户列表'),
    value: 'userList',
  },
  {
    label: _l('群组列表'),
    value: 'groupList',
  },
  {
    label: _l('任务列表'),
    value: 'task',
  },
];

interface ExportDialogProps {
  visible?: boolean | undefined;
  projectId?: string | null | undefined;
  handleChangeVisible: (key: 'exportVisible', visible: boolean) => void;
}

export default class ExportDialog extends Component<ExportDialogProps, { datePickerVisible: boolean; startDate: string; endDate: string; typeList: string[] }> {
  constructor(props: ExportDialogProps) {
    super(props);
    this.state = {
      datePickerVisible: false,
      startDate: moment(new Date()).format('YYYY-MM-DD'),
      endDate: moment(new Date()).format('YYYY-MM-DD'),
      typeList: [],
    };
  }

  onChange(value: string[]) {
    this.setState({
      typeList: value,
    });
  }

  exportList() {
    const { typeList, startDate } = this.state;

    if (!typeList.length) {
      alert(_l('请选择要导出的列表'), 3);
    } else if (!startDate) {
      alert(_l('请选择时间段'), 3);
    } else {
      $('#__VIEWSTATE').remove();
      if (!window.isMDClient) {
        $('#outPutFormBox').attr('target', '_blank');
      }

      $('#outPutFormBox').submit();
    }
  }

  override render() {
    const { datePickerVisible, startDate, endDate, typeList } = this.state;
    let outPutList = '';
    typeList.forEach(item => {
      outPutList += item + '|';
    });
    return (
      <Dialog
        visible={this.props.visible}
        title={<span className="Bold">{_l('导出数据')}</span>}
        cancelText={_l('取消')}
        okText={_l('导出')}
        width="480"
        overlayClosable={false}
        onCancel={() => {
          this.props.handleChangeVisible('exportVisible', false);
        }}
        onOk={() => this.exportList()}
      >
        <Wrap>
          <div className="bold mTop8 mBottom8">{_l('导出的类别')}</div>
          <Checkbox.Group options={plainOptions} onChange={e => this.onChange(e)} />
          <div className="exportLine"></div>
          <div className="bold">{_l('导出的时间范围')}</div>
          <Trigger
            popupVisible={datePickerVisible}
            onPopupVisibleChange={visible => this.setState({ datePickerVisible: visible })}
            action={['click']}
            popupAlign={{ points: ['tl', 'bl'] }}
            popup={
              <DatePickerFilter
                updateData={(data: { startDate: string; endDate: string }) => {
                  this.setState({
                    datePickerVisible: false,
                    startDate: data.startDate,
                    endDate: data.endDate,
                  });
                }}
              />
            }
          >
            <div className="exportData mBottom8">{startDate && endDate ? _l('%0 至 %1', startDate, endDate) : ''}</div>
          </Trigger>
          <form
            id="outPutFormBox"
            method="get"
            action={addToken(`${md.global.Config.AjaxApiUrl}download/exportProjectEntityToExcel`)}
          >
            <input type="hidden" name="list" value={outPutList} />
            <input type="hidden" name="startDate" value={startDate} />
            <input type="hidden" name="endDate" value={endDate} />
            <input type="hidden" name="projectId" value={this.props.projectId!} />
          </form>
        </Wrap>
      </Dialog>
    );
  }
}
