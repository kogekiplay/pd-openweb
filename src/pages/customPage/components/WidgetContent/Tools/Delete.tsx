import { useToggle } from 'react-use';
import Trigger from '@rc-component/trigger';
import _ from 'lodash';
import styled from 'styled-components';
import DeleteConfirm from 'ming-ui/components/DeleteReconfirm';

const DelVerify = styled.div`
  box-sizing: border-box;
  width: 240px;
  background-color: var(--color-background-primary);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-md);
  p {
    margin: 0;
    font-size: var(--font-md);
    font-weight: bold;
  }
  .delComponent {
    margin-top: var(--space-5);
    text-align: right;
    color: var(--color-error-text);
    cursor: pointer;
  }
  .btnGroup {
    text-align: right;
    margin-top: var(--space-4);
    cursor: pointer;
    span {
      color: var(--color-text-tertiary);
    }
    .cancel {
    }
    .del {
      margin-left: var(--space-3);
      background-color: var(--color-error-solid);
      color: var(--color-white);
      padding: 6px var(--space-3);
      border-radius: var(--radius-sm);
      text-align: center;
      line-height: 36px;
      &:hover {
        background-color: var(--color-error-solid);
        opacity: 0.9;
      }
    }
  }
`;

interface DeleteToolProps {
  widgetType?: string | undefined;
  widget: import('src/pages/customPage/redux/types').AppWidget & { componentConfig?: { name?: string | undefined } };
  toolItem: { type: string };
  allComponents: { sectionId?: string | undefined }[];
  handleToolClick: (type: string) => void;
  renderItem: (props: { onClick: () => void }) => import('react').ReactElement;
}

export default (props: DeleteToolProps) => {
  const { widgetType, widget, toolItem, allComponents, handleToolClick, renderItem } = props;
  const { type } = toolItem;
  const [visible, toggle] = useToggle(false);

  if (['tabs', 'card'].includes(widgetType!)) {
    const { componentConfig = {} } = widget;

    const handleDeleteConfirm = () => {
      const relevance = allComponents.filter(c => c.sectionId === _.get(widget, 'config.objectId'));
      const name = ['tabs'].includes(widgetType!) ? _l('标签') : _l('容器');

      if (!relevance.length) {
        handleToolClick('delTabsWidget');
        return;
      }

      DeleteConfirm({
        clickOmitText: true,
        title: <div className="Bold">{_l('删除 “%0”', componentConfig.name)}</div>,
        description: (
          <div>
            <span style={{ color: 'var(--color-text-title)', fontWeight: 'bold' }}>
              {_l('注意:%0下所有配置和数据将被删除。', name)}
            </span>
            {_l('请务必确认所有应用成员都不再需要此%0后, 再执行此操作。', name)}
          </div>
        ),
        data: [{ text: _l('我确认删除%0和所有数据', name), value: 1 }],
        onOk: () => {
          handleToolClick('delTabsWidget');
        },
      });
    };

    return renderItem({ onClick: handleDeleteConfirm });
  } else {
    return (
      <Trigger
        key={type}
        popupVisible={visible}
        action={['click']}
        onPopupVisibleChange={visible => toggle(visible)}
        getPopupContainer={() => document.body}
        popupAlign={{
          points: ['tc', 'bc'],
          offset: [-40, 10],
          overflow: { adjustX: true, adjustY: true },
        }}
        popup={
          <DelVerify className="disableDrag">
            <p>{_l('确定要删除此组件')}</p>
            <div className="btnGroup">
              <span className="cancel" onClick={() => toggle(false)}>
                {_l('取消')}
              </span>
              <span
                className="del"
                onClick={() => {
                  handleToolClick('del');
                  toggle(false);
                }}
              >
                {_l('删除')}
              </span>
            </div>
          </DelVerify>
        }
      >
        {renderItem({ onClick: () => toggle(true) })}
      </Trigger>
    );
  }
};
