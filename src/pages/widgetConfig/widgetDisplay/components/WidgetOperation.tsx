import { useState } from 'react';
import { Button } from 'antd';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _, { get, includes } from 'lodash';
import styled from 'styled-components';
import { Icon, Menu, MenuItem } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import worksheetAjax from 'src/api/worksheet';
import { canAdjustWidth } from 'src/pages/widgetConfig/util/setting';
import { NOT_NEED_DELETE_CONFIRM } from '../../config';
import { canSetAsTitle, isCustomWidget } from '../../util';
import { supportCreateTemplate } from '../../util/createTemplate';
import { handleAdvancedSettingChange } from '../../util/setting';
import { adjustWidthList } from '../../util/setting';
import { openDevelopWithAI } from '../../widgetSetting/components/DevelopWithAI';
import DeleteConfirm from './DeleteConfirm';

const DeleteBothWayRelateWrap = styled.div`
  display: flex;
  justify-content: space-between;
`;

const OperationWrap = styled.div`
  position: absolute;
  right: 0px;
  top: -6px;
  z-index: 2;

  .operationWrap {
    display: flex;
    border-radius: var(--radius-sm);
    z-index: 1;
    align-items: center;
    visibility: hidden;
    &.isBatchActive {
      .batchControl {
        visibility: visible;
        background-color: var(--color-background-inverse) !important;
        color: var(--color-white) !important;
      }
    }
    &.batchMode {
      .customIcon,
      .setAsTitle,
      .copyControl,
      .templateControl,
      .delWidget {
        visibility: hidden;
      }
    }
  }
  .operationIconWrap {
    line-height: 24px;
    padding: 0 5px;
    cursor: pointer;
    transition: color background-color 0.4s;
    color: var(--color-text-secondary);
    padding: 0 var(--space-1);
    margin-right: var(--space-1);
    background-color: var(--color-background-primary);
    box-shadow: var(--shadow-sm);
    border-radius: 50%;
    font-size: 0;
    i {
      font-size: var(--font-lg);
      vertical-align: middle;
    }
    &:hover:not(.customIcon) {
      color: var(--color-primary);
    }
    &.delWidget {
      &:hover {
        color: var(--color-error);
      }
    }
  }
`;

const WidthMenuItem = styled(MenuItem)`
  &.isActive {
    background: var(--color-primary-dark);
    color: var(--color-on-primary);

    &.ming.MenuItem .Item-content:not(.disabled):hover {
      background: var(--color-primary-dark) !important;
    }
  }
  &.menuTitle {
    &.ming.MenuItem .Item-content.disabled {
      cursor: default;
      color: var(--color-text-disabled);
    }
  }
`;

const WidthSettings = [
  { text: '1/4', size: 3 },
  { text: '1/3', size: 4 },
  { text: '1/2', size: 6 },
  { text: '2/3', size: 8 },
  { text: '3/4', size: 9 },
  { text: '1', size: 12 },
];

export default function WidgetOperation(props: { onChange: (...args: any[]) => void; [key: string]: any }) {
  const {
    isBatchActive,
    batchMode,
    fromType,
    data = {},
    handleOperate,
    queryConfig,
    globalSheetInfo = {},
    rest,
  } = props;
  const { type, controlId, attribute, dataSource, sourceControl, size } = data;
  const { widgets } = rest || {};
  const availableWidth = adjustWidthList(widgets, data);

  const [deleteConfirmVisible, setVisible] = useState(false);
  const [widthPopupVisible, setWidthPopupVisible] = useState(false);

  const isFree =
    _.get(
      _.find(md.global.Account.projects, item => item.projectId === globalSheetInfo.projectId),
      'licenseType',
    ) === 0;

  // 公共表单 只有一个隐藏配置
  if (fromType === 'public') {
    return (
      <OperationWrap>
        <div className="operationWrap">
          {canAdjustWidth(widgets, data) && (
            <Trigger
              action={['click']}
              popupVisible={widthPopupVisible}
              onPopupVisibleChange={visible => setWidthPopupVisible(visible)}
              popupAlign={{
                points: ['tr', 'br'],
                offset: [0, 10],
                overflow: { adjustX: true, adjustY: true },
              }}
              popup={
                <Menu style={{ width: 150 }} className="Relative">
                  <WidthMenuItem disabled className="menuTitle">
                    {_l('宽度（占比）')}
                  </WidthMenuItem>
                  {WidthSettings.map(item => {
                    const disabled = !availableWidth.includes(item.size);
                    const isActive = size === item.size;
                    return (
                      <WidthMenuItem
                        disabled={disabled}
                        key={item.size}
                        onClick={() => {
                          if (disabled || isActive) return;
                          handleOperate('width', { size: item.size });
                          setWidthPopupVisible(false);
                        }}
                        className={cx({ isActive })}
                      >
                        {item.text}
                      </WidthMenuItem>
                    );
                  })}
                </Menu>
              }
            >
              <Tooltip placement="bottom" trigger={['hover']} title={_l('宽度(占比)')}>
                <div className="operationIconWrap" onClick={e => e.stopPropagation()}>
                  <Icon icon="resize_width" />
                </div>
              </Tooltip>
            </Trigger>
          )}
          <Tooltip placement="bottom" trigger={['hover']} title={_l('隐藏')}>
            <div
              className="operationIconWrap"
              onClick={e => {
                e.stopPropagation();
                handleOperate('hide');
              }}
            >
              <Icon icon="visibility_off1" />
            </div>
          </Tooltip>
        </div>
      </OperationWrap>
    );
  }

  const renderDelete = () => {
    /* 未保存控件不需要二次确认 */
    if (includes(NOT_NEED_DELETE_CONFIRM, type) || includes(controlId, '-')) {
      return (
        <Tooltip placement="bottom" trigger={['hover']} title={_l('删除')}>
          <div
            className="delWidget operationIconWrap"
            onClick={e => {
              e.stopPropagation();
              handleOperate('delete', queryConfig);
            }}
          >
            <Icon icon="hr_delete" />
          </div>
        </Tooltip>
      );
    }

    const handleDelete = (e?: import('react').MouseEvent) => {
      if (e && e.stopPropagation) e.stopPropagation();
      handleOperate('delete', queryConfig);
      setVisible(false);
    };

    const deleteRelateControl = (e: import('react').MouseEvent) => {
      e.stopPropagation();
      worksheetAjax.editWorksheetControls({
        worksheetId: dataSource,
        controls: [handleAdvancedSettingChange(sourceControl, { hide: '1' })],
      });

      handleDelete();
    };

    // 关联记录类型 且双向关联了其他表  删除需要异化为选择删除单个控件和删除双向控件
    if (type === 29 && (sourceControl || {}).controlId && dataSource !== globalSheetInfo.worksheetId) {
      return (
        <DeleteConfirm
          visible={deleteConfirmVisible}
          onVisibleChange={visible => setVisible(visible)}
          // getPopupContainer={() => parentRef.current}
          hint={_l(
            '仅删除此控件将保留另一侧单向关联，同时删除将直接解除二者关联关系，删除后对应表单数据也会被删除且无法恢复',
          )}
          onCancel={() => setVisible(false)}
          footer={
            <DeleteBothWayRelateWrap>
              <Button danger onClick={deleteRelateControl}>
                {_l('同时删除另一侧')}
              </Button>
              <Button type="primary" danger onClick={handleDelete}>
                {_l('仅删除此控件')}
              </Button>
            </DeleteBothWayRelateWrap>
          }
        >
          <Tooltip placement="bottom" trigger={['hover']} title={_l('删除')}>
            <div
              className="delWidget operationIconWrap"
              onClick={e => {
                e.stopPropagation();
              }}
            >
              <Icon icon="hr_delete" />
            </div>
          </Tooltip>
        </DeleteConfirm>
      );
    }

    return (
      <DeleteConfirm
        visible={deleteConfirmVisible}
        referenceProps={props}
        onVisibleChange={visible => setVisible(visible)}
        // getPopupContainer={() => parentRef.current}
        hint={
          isFree
            ? _l('删除后可在字段回收站保留%0天（免费版删除后无法恢复）', md.global.SysSettings.worksheetRowRecycleDays)
            : _l('删除后可在字段回收站保留%0天', md.global.SysSettings.worksheetRowRecycleDays)
        }
        onCancel={() => setVisible(false)}
        onOk={handleDelete}
      >
        <Tooltip placement="bottom" trigger={['hover']} title={_l('删除')}>
          <div
            className="delWidget operationIconWrap"
            onClick={e => {
              e.stopPropagation();
            }}
          >
            <Icon icon="hr_delete" />
          </div>
        </Tooltip>
      </DeleteConfirm>
    );
  };

  return (
    <OperationWrap>
      <div className={cx('operationWrap', { isBatchActive, batchMode })}>
        {isCustomWidget(data) && (
          <Tooltip placement="bottom" trigger={['hover']} title={_l('进入AI辅助开发')}>
            <div
              className="customIcon operationIconWrap"
              onClick={() => {
                openDevelopWithAI({
                  worksheetId: globalSheetInfo.worksheetId,
                  control: data,
                  defaultCode: get(data, 'advancedSetting.custom_js', ''),
                  rest: {
                    ...rest,
                    onChange: props.onChange,
                  },
                });
              }}
            >
              <Icon icon="custom-01" />
            </div>
          </Tooltip>
        )}
        {attribute !== 1 && canSetAsTitle(data) && (
          <Tooltip placement="bottom" trigger={['hover']} title={_l('设为标题')}>
            <div
              className="setAsTitle operationIconWrap"
              onClick={e => {
                e.stopPropagation();
                handleOperate('setAsTitle');
              }}
            >
              <Icon icon="ic_title" />
            </div>
          </Tooltip>
        )}
        <Tooltip placement="bottom" trigger={['hover']} title={_l('复制')}>
          <div
            className="copyControl operationIconWrap"
            onClick={e => {
              e.stopPropagation();
              handleOperate('copy', queryConfig);
            }}
          >
            <Icon icon="copy" />
          </div>
        </Tooltip>

        {supportCreateTemplate(data) && (
          <Tooltip placement="bottom" trigger={['hover']} title={_l('创建字段模板')}>
            <div
              className="templateControl operationIconWrap"
              onClick={e => {
                e.stopPropagation();
                handleOperate('template');
              }}
            >
              <Icon icon="borg" />
            </div>
          </Tooltip>
        )}

        {type !== 52 && (
          <Tooltip placement="bottom" trigger={['hover']} title={_l('批量选择')}>
            <div
              className="batchControl operationIconWrap"
              onClick={e => {
                e.stopPropagation();
                handleOperate('batch', { shiftKey: e.shiftKey });
              }}
            >
              <Icon icon="ok" />
            </div>
          </Tooltip>
        )}
        {renderDelete()}
      </div>
    </OperationWrap>
  );
}
