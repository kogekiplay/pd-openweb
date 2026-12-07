import { Component } from 'react';
import { shallowEqual } from 'react-redux';
import { connect } from 'react-redux';
import { Drawer } from 'antd';
import styled from 'styled-components';
import { Icon, SvgIcon, Textarea } from 'ming-ui';
import { dialogSelectIcon } from 'ming-ui/functions';
import { PLATFORM_PRIMARY } from 'src/common/theme';
import type { RootState } from 'src/redux/types';
import { updateProcess } from '../../redux/actions';
import { DetailFooter } from '../Detail/components';
import './index.less';

const PluginIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  color: var(--color-white);
  font-size: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  > div {
    height: 22px;
  }
`;

type WorkflowInfoProps = {
  flowInfo: {
    name: string;
    id: string;
    companyId: string;
    parentId?: string | undefined;
    explain?: string;
    iconColor?: string;
    iconName?: string;
    [key: string]: any;
  };
  visible?: boolean | undefined;
  isPlugin?: boolean | undefined;
  onClose: () => void;
  dispatch: (action: any) => unknown;
  [key: string]: any;
};

class WorkflowInfo extends Component<WorkflowInfoProps, any> {
  declare name: HTMLInputElement | null | undefined;

  constructor(props: WorkflowInfoProps) {
    super(props);
    this.state = {
      name: props.flowInfo.name,
      explain: props.flowInfo.explain || '',
      iconColor: props.flowInfo.iconColor || PLATFORM_PRIMARY,
      iconName: props.flowInfo.iconName || '',
    };
  }

  /**
   * 确定按钮点击事件
   */
  /**
   * 确定按钮点击事件
   */

  override componentDidUpdate(prevProps: WorkflowInfoProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.visible) {
        this.setState({
          name: this.props.flowInfo.name,
          explain: this.props.flowInfo.explain || '',
          iconColor: this.props.flowInfo.iconColor || PLATFORM_PRIMARY,
          iconName: this.props.flowInfo.iconName || '',
        });
      }
    }
  }

  /**
   * 确定按钮点击事件
   */
  onOk = () => {
    const { flowInfo, onClose, isPlugin } = this.props;
    let { name, explain, iconColor, iconName } = this.state;

    name = name.trim();
    explain = explain.trim();

    if (!name) {
      alert(isPlugin ? _l('请输入插件名称') : _l('请输入工作流名称'), 2);
      this.name!.focus();
      return;
    }

    this.props.dispatch(
      updateProcess(flowInfo.companyId, flowInfo.id, {
        name,
        explain,
        iconColor,
        iconName: (iconName.match(/.*\/(.*)?\.svg/) || [])[1],
      }),
    );
    onClose();
  };

  override render() {
    const { flowInfo, visible, isPlugin, onClose } = this.props;
    const { explain, name, iconColor, iconName } = this.state;

    return (
      <Drawer
        placement="right"
        open={visible}
        closable={false}
        mask={false}
        styles={{ body: { padding: 0 } }}
        size={800}
      >
        <div className="workflowInfo flexColumn h100">
          <div className="Font17 bold flexRow alignItemsCenter pLeft24 pRight24" style={{ height: 55 }}>
            <div className="flex">{_l('基本信息')}</div>
            <Icon icon="delete" className="Font18 mLeft10" onClick={onClose} />
          </div>
          <div className="flex mLeft24 mRight24">
            <div className="bold">{_l('名称')}</div>
            <div className="mTop10">
              <input
                name="workflowSettingsWorkflowInfo"
                autoComplete="off"
                type="text"
                ref={name => {
                  this.name = name;
                }}
                className="hoverBorderColorPrimary borderColorPrimary"
                maxLength={30}
                autoFocus
                value={name}
                onChange={e => this.setState({ name: e.target.value })}
              />
            </div>
            {isPlugin && (
              <div className="mTop15">
                <div className="bold">{_l('图标和颜色')}</div>
                <PluginIcon
                  className="mTop10 pointer"
                  style={{ background: iconColor }}
                  onClick={() => {
                    dialogSelectIcon({
                      hideInput: true,
                      iconColor,
                      icon: (iconName.match(/.*\/(.*)?\.svg/) || [])[1],
                      projectId: flowInfo.companyId,
                      onModify: (options: { iconColor?: string; iconUrl?: string }) => {
                        this.setState({
                          iconColor: options.iconColor || iconColor,
                          iconName: options.iconUrl || iconName,
                        });
                      },
                    });
                  }}
                >
                  {iconName ? (
                    <SvgIcon url={iconName} fill="var(--color-white)" size={22} />
                  ) : (
                    <Icon icon="workflow" />
                  )}
                </PluginIcon>
              </div>
            )}
            <div className="mTop15 bold mBottom10">{_l('说明')}</div>
            <Textarea
              minHeight={100}
              maxHeight={300}
              maxLength={10000}
              name="explain"
              value={explain}
              onChange={explain => this.setState({ explain })}
            />
          </div>
          <DetailFooter {...this.props} isCorrect={!!name.trim()} onSave={this.onOk} closeDetail={onClose} />
        </div>
      </Drawer>
    );
  }
}

export default connect((state: RootState) => state.workflow)(WorkflowInfo as React.ComponentType<any>);
