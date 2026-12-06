import { Fragment, useState } from 'react';
import { Popover } from 'antd';
import cx from 'classnames';
import { Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { TabsSettingPopover } from './styled.js';

let isEdit = false;

export default (props: {
  toolItem: { icon: string; type: string };
  highlight?: boolean | undefined;
  widget: { componentConfig?: { showType?: number }; editRichText?: boolean | undefined };
  handleToolClick: (type: string, config: { componentConfig?: { showType: number }; editRichText?: boolean }) => void;
}) => {
  const { toolItem, highlight, widget } = props;
  const { icon, type } = toolItem;
  const { componentConfig = {}, editRichText } = widget;
  const { showType = 2 } = componentConfig;
  const [popoverVisible, setPopoverVisible] = useState(false);

  const handleChangeConfig = (data: { showType: number }) => {
    props.handleToolClick(type, {
      componentConfig: {
        ...componentConfig,
        ...data,
      },
    });
  };

  return (
    <Fragment>
      {!editRichText && (
        <Tooltip title={_l('编辑')} placement="bottom">
          <li
            className={cx('edit', { highlight })}
            key="edit"
            onClick={() => {
              props.handleToolClick(type, { editRichText: true });
            }}
          >
            <Icon icon="edit" className="Font18" />
          </li>
        </Tooltip>
      )}
      <Popover
        zIndex={1000}
        placement="bottomLeft"
        classNames={{ root: "tabsSettingPopover" }}
        arrow={{ pointAtCenter: true }}
        mouseLeaveDelay={0.3}
        styles={{ container: {
          padding: 24,
        } }}
        open={popoverVisible}
        onOpenChange={visible => {
          if (isEdit) return;
          setPopoverVisible(visible);
        }}
        content={
          <TabsSettingPopover className="flexColumn disableDrag">
            {/*
            <div className="flexRow valignWrapper mBottom10">
              <div className="bold flex">{_l('名称')}</div>
              <Checkbox checked={showName} onChange={e => handleChangeConfig({ showName: e.target.checked })}>
                {_l('显示')}
              </Checkbox>
            </div>
            <Input
              value={name}
              onChange={e => handleChangeConfig({ name: e.target.value.trim().slice(0, 20) })}
              onFocus={() => {
                isEdit = true;
              }}
              onBlur={e => {
                isEdit = false;
                if (!e.target.value) {
                  handleChangeConfig({ name: _l('文本') });
                }
              }}
            />
            */}
            <div className="flexRow valignWrapper">
              <div className="bold mRight10">{_l('显示方式')}</div>
              <div className="typeSelect flex flexRow valignWrapper">
                <div
                  className={cx('centerAlign flex pointer textSecondary', { active: showType === 1 })}
                  onClick={() => handleChangeConfig({ showType: 1 })}
                >
                  {_l('透明')}
                </div>
                <div
                  className={cx('centerAlign flex pointer textSecondary', { active: showType === 2 })}
                  onClick={() => handleChangeConfig({ showType: 2 })}
                >
                  {_l('卡片')}
                </div>
              </div>
            </div>
          </TabsSettingPopover>
        }
        getPopupContainer={() => document.body}
      >
        <li className={cx(type, { highlight })} key={type}>
          <Icon icon={icon} className="Font18" />
        </li>
      </Popover>
    </Fragment>
  );
};
