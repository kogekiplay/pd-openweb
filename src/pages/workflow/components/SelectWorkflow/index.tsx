import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import { array, bool, func, string } from 'prop-types';
import { Checkbox, Dialog, Icon, LoadDiv, ScrollView } from 'ming-ui';
import process from '../../api/process';
import './index.less';

export default class SelectWorkflow extends Component<any, any> {
  declare props: { visible: boolean; [key: string]: any };

  static override propTypes = {
    visible: bool,
    processId: string,
    relationId: string,
    filterIds: array,
    onSave: func,
    onClose: func,
  };

  static defaultProps = {
    visible: false,
    processId: '',
    relationId: '',
    filterIds: [],
    onSave: () => {},
    onClose: () => {},
  };

  override state = {
    data: null as { processList: any[] }[] | null,
    keywords: '',
    selectItems: [] as { id: string; name?: string }[],
  };

  override componentDidMount() {
    const { visible } = this.props;

    if (visible) {
      this.getData();
    }
  }

  override componentDidUpdate(prevProps: any) {
    if (!shallowEqual(prevProps, this.props)) {
      if (!prevProps.visible && this.props.visible) {
        this.getData();
      }
    }
  }

  getData() {
    const { processId } = this.props;

    process.getTriggerProcessList({ processId }).then(data => {
      this.setState({ data });
    });
  }

  /**
   * 渲染列表
   */
  renderList() {
    const { filterIds } = this.props;
    const { keywords } = this.state;
    let data = _.cloneDeep(this.state.data)!;

    if (filterIds.length) {
      data = data.map((item: any) => {
        item.processList = item.processList.filter((flow: any) => !_.includes(filterIds, flow.id));
        return item;
      });
    }

    if (keywords) {
      data = data.map((item: any) => {
        item.processList = item.processList.filter((flow: any) =>
          _.includes(flow.name.toLocaleLowerCase(), keywords.toLocaleLowerCase()),
        );
        return item;
      });
    }

    _.remove(data, o => !o.processList.length);

    return (
      <ScrollView>
        {!data.length && (
          <div className="TxtCenter textSecondary Font15" style={{ marginTop: 210 }}>
            {_l('暂无搜索结果')}
          </div>
        )}
        {data.map((item: any, i: number) => this.renderListItem(item, i === data.length - 1))}
      </ScrollView>
    );
  }

  /**
   * 渲染单个列表项
   */
  renderListItem(item: any, isLast: boolean) {
    const { relationId } = this.props;
    const { selectItems } = this.state;

    return (
      <Fragment key={item.apkId}>
        <div className="bold ellipsis">{relationId === item.apkId ? _l('当前应用') : item.apkName}</div>
        {item.processList.map((obj: any, index: number) => {
          return (
            <Checkbox
              key={index}
              className="mTop15 flexRow"
              checked={!!_.find(selectItems, o => o.id === obj.id)}
              text={obj.name}
              onClick={(checked: boolean) => this.onSelect(item.apkName, obj, !checked)}
            />
          );
        })}
        {!isLast && <div className="selectWorkflowLine" />}
      </Fragment>
    );
  }

  onSelect(apkName: any, item: any, checked: boolean) {
    const selectItems = _.cloneDeep(this.state.selectItems);

    if (checked) {
      selectItems.push({
        apkName,
        ...item,
      });
    } else {
      _.remove(selectItems, o => o.id === item.id);
    }

    this.setState({ selectItems });
  }

  override render() {
    const { visible, onSave, onClose } = this.props;
    const { data, selectItems } = this.state;

    if (!visible) return null;

    return (
      <Dialog
        visible
        width={540}
        className="selectWorkflowDialog"
        title={_l('选择工作流')}
        onOk={() => {
          onSave(selectItems);
          onClose();
        }}
        onCancel={onClose}
      >
        <div className="flexColumn h100">
          <div className="flexRow relative">
            <input
              name="selectWorkflow"
              autoComplete="off"
              type="text"
              placeholder={_l('搜索工作流名称')}
              className="selectWorkflowInput"
              onChange={e => this.setState({ keywords: e.target.value })}
            />
            <Icon icon="search" className="selectWorkflowSearch textSecondary Font16" />
          </div>
          <div className="flex mTop15 minHeight0">
            {data === null ? (
              <LoadDiv />
            ) : !data.length ? (
              <div className="TxtCenter textSecondary Font15" style={{ marginTop: 210 }}>
                {_l('暂无其他工作流')}
              </div>
            ) : (
              this.renderList()
            )}
          </div>
        </div>
      </Dialog>
    );
  }
}
