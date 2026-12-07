import React, { useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import styled from 'styled-components';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';

const ChartColorSettingBox = styled.div(
  ({ select = false }) => `
  width: 150px;
  height: 110px;
  background: var(--color-background-primary);
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  display: flex;
  justify-content: space-between;
  flex-direction: column;
  position: relative;
  &:hover {
    border: 1px solid var(--color-primary);
    .chartWrap,
    .titleWrap {
      opacity: 1;
    }
  }
  .chartWrap {
    padding: 0 10px var(--space-2) 10px;
    display: flex;
    justify-content: space-between;
    gap: 6px;
    align-items: end;
    cursor: pointer;
    opacity: ${select ? 1 : 0.6};
    &.minGap {
      gap: 2px;
    }
    &:hover {
      & + .ChartColorSetting_checkbox {
        .Checkbox-box {
          border: 1px solid var(--color-primary);
        }
      }
    }
    .colorBox {
      width: 11px;
      display: inline-block;
    }
  }
  .titleWrap {
    border-top: 1px solid var(--color-border-primary);
    padding: 5px 3px 5px 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    line-height: 1;
    cursor: pointer;
    opacity: ${select ? 1 : 0.6};
    .option {
      width: 24px;
      height: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
      i {
        color: var(--color-text-tertiary);
        &:hover {
          color: var(--color-primary-text);
        }
      }
    }
  }
  .ChartColorSetting_checkbox {
    position: absolute;
    top: 0;
    right: 6px;
  }
  .ming.Checkbox .Checkbox-box {
    margin-right: 0;
  }
`,
);

const Menu = styled.div`
  width: 120px;
  padding: 6px 0;
  background: var(--color-background-card);
  box-shadow: var(--shadow-lg);
  opacity: 1;
  border-radius: var(--radius-xs);
  font-size: var(--font-sm);
  line-height: 1;
  .item {
    padding: 9px 15px;
    cursor: pointer;
    display: flex;
    align-items: center;
    &:hover {
      background: var(--color-background-hover);
    }
  }
  .deleteItem {
    color: var(--color-error-text);
    .icon {
      color: var(--color-error);
    }
  }
`;

const COLOR_BOX_HEIGHT = [48, 24, 32, 24, 13, 29, 22, 41];

interface ChartColorSettingProps {
  name?: string | undefined;
  editable?: boolean | undefined;
  selected?: boolean | undefined;
  colors?: string[] | undefined;
  openDialog: () => void;
  handleSelect?: ((selected: boolean) => void) | undefined;
  remove?: (() => void) | undefined;
  copy?: (() => void) | undefined;
  disablechecked?: boolean | undefined;
}

export default function ChartColorSetting(props: ChartColorSettingProps) {
  const {
    name,
    editable = false,
    selected = false,
    colors = [],
    openDialog,
    handleSelect = () => {},
    remove = () => {},
    copy = () => {},
    disablechecked = false,
  } = props;

  const [visible, setVisible] = useState(false);

  const menu = (
    <Menu>
      {editable ? (
        <React.Fragment>
          <div
            className="item"
            onClick={e => {
              e.stopPropagation();
              setVisible(false);
              openDialog();
            }}
          >
            <Icon icon="edit" className="Font18 textTertiary mRight10" />
            {_l('编辑')}
          </div>
          <div
            className="item"
            onClick={e => {
              e.stopPropagation();
              setVisible(false);
              copy();
            }}
          >
            <Icon icon="copy" className="Font18 textTertiary mRight10" />
            {_l('复制')}
          </div>
          <div
            className="item deleteItem"
            onClick={e => {
              e.stopPropagation();
              setVisible(false);
              remove();
            }}
          >
            <Icon icon="delete_12" className="Font18 mRight10" />
            {_l('删除')}
          </div>
        </React.Fragment>
      ) : (
        <div
          className="item"
          onClick={e => {
            e.stopPropagation();
            setVisible(false);
            openDialog();
          }}
        >
          <Icon icon="follow" className="Font18 textTertiary mRight10" />
          {_l('查看')}
        </div>
      )}
    </Menu>
  );

  return (
    <ChartColorSettingBox select={selected}>
      <div className={cx('chartWrap flex', { minGap: colors.length > 8 })} onClick={() => handleSelect(!selected)}>
        {colors.map((color, index: number) => (
          <span
            key={index}
            className="colorBox"
            style={{ background: color, height: COLOR_BOX_HEIGHT[(index + 1) % 8] }}
          ></span>
        ))}
      </div>
      {!disablechecked && (
        <Checkbox
          className="ChartColorSetting_checkbox"
          size="small"
          text={null}
          checked={selected}
          onClick={(checked: boolean) => handleSelect(!checked)}
        />
      )}
      <div className="titleWrap" onClick={openDialog}>
        <span className="ellipsis flex Bold">
          <Tooltip title={name}>
            <span>{name}</span>
          </Tooltip>
        </span>
        <Trigger
          popup={menu}
          popupVisible={visible}
          onPopupVisibleChange={visible => {
            setVisible(visible);
          }}
          action={['click']}
          popupAlign={{
            points: ['tr', 'br'],
            overflow: { adjustX: true, adjustY: true },
          }}
        >
          <span className="option" onClick={e => e.stopPropagation()}>
            <Icon icon="more_horiz" className="Font16" />
          </span>
        </Trigger>
      </div>
    </ChartColorSettingBox>
  );
}
