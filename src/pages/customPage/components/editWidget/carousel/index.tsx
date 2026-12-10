import { useState } from 'react';
import { Button, ConfigProvider, Modal } from 'antd';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { LIGHT_TEXT_TITLE } from 'src/common/theme/palette';
import { EditWidgetContent, Header } from '../../../styled';
import Preview from './Preview';
import Setting from './Setting';

const Wrap = styled.div`
  height: 100%;
  display: flex;

  .btnStyle {
    display: flex;
    border-radius: var(--radius-sm);
    padding: 3px;
    background-color: var(--color-background-disabled);
    .item {
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      height: 30px;
      line-height: 30px;
      padding: 0 10px;
      color: var(--color-text-tertiary);
      font-size: var(--font-2xl);
      cursor: pointer;
      font-weight: bold;
      &:last-child {
        border: none;
      }
      &.active {
        color: var(--color-primary-text);
        border-radius: var(--radius-sm);
        background-color: var(--color-background-card);
      }
    }
  }
`;

const defaultComponentConfig = {
  count: 20,
  action: 1,
  openMode: 1,
};

const defaultConfig = {
  effect: 'scrollx',
  autoplaySpeed: 3,
  fill: 2,
  fillColor: LIGHT_TEXT_TITLE,
  displayMode: 0,
};

type Props = {
  widget: { componentConfig?: typeof defaultComponentConfig; config?: typeof defaultConfig };
  onEdit: (data: { config: typeof defaultConfig; componentConfig: typeof defaultComponentConfig }) => void;
  onClose: () => void;
};

export default function Carousel(props: Props) {
  const { widget, onEdit, onClose } = props;

  const [componentConfig, setComponentConfig] = useState(widget.componentConfig || defaultComponentConfig);
  const [config, setConfig] = useState(widget.config || defaultConfig);

  const handleSave = () => {
    onEdit({
      config,
      componentConfig,
    });
  };

  return (
    <Modal
      styles={{ mask: { zIndex: 999 } }}
      wrapClassName="customPageCarouselWrap"
      className="editWidgetDialogWrap"
      open
      transitionName=""
      maskTransitionName=""
      width="100%"
      footer={null}
      centered={true}
      onCancel={onClose}
    >
      <Header>
        <div className="typeName">{_l('轮播图')}</div>
        <div className="flexRow valignWrapper">
          <ConfigProvider button={{ autoInsertSpace: false }}>
            <Button block className="save" shape="round" type="primary" onClick={handleSave}>
              {_l('保存')}
            </Button>
          </ConfigProvider>
          <Tooltip title={_l('关闭')} placement="bottom">
            <Icon icon="close" className="Font24 pointer mLeft16 textTertiary" onClick={onClose} />
          </Tooltip>
        </div>
      </Header>
      <EditWidgetContent>
        <Wrap>
          <Preview
            {...props}
            config={config}
            componentConfig={componentConfig}
            setConfig={(data: Partial<typeof defaultConfig>) => {
              setConfig({
                ...config,
                ...data,
              });
            }}
          />
          <Setting
            {...props}
            componentConfig={componentConfig}
            setComponentConfig={(data: Partial<typeof defaultComponentConfig>) => {
              setComponentConfig({
                ...componentConfig,
                ...data,
              });
            }}
            config={config}
            setConfig={(data: Partial<typeof defaultConfig>) => {
              setConfig({
                ...config,
                ...data,
              });
            }}
          />
        </Wrap>
      </EditWidgetContent>
    </Modal>
  );
}
