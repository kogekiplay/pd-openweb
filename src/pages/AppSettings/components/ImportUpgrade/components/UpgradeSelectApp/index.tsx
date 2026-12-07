import { useState } from 'react';
import Trigger from '@rc-component/trigger';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';
import { dialogSelectApp } from 'ming-ui/functions';

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
  min-height: 0;
  border-radius: var(--radius-md);
  overflow-y: auto;
  border: 1px dashed var(--color-border-secondary);
  box-sizing: border-box;
  margin-bottom: var(--space-5);
  flex: 1;
  padding: 40px 58px;
  .UpgradeSelectAppItem {
    display: flex;
    justify-content: space-between;
    align-items: start;
    .box {
      width: 310px;
      height: 72px;
      padding: var(--space-4);
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      &.leftBox {
        background: var(--color-background-secondary);
      }
      &.rightBox {
        border: 1px solid var(--color-border-secondary);
      }
      .iconWrap {
        width: 40px;
        height: 40px;
        display: inline-block;
        background: var(--color-background-primary);
        border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
        color: var(--color-white);
        text-align: center;
        line-height: 40px;
        .icon,
        svg {
          vertical-align: middle !important;
        }
      }
    }
    .icon-arrow_down {
      line-height: 72px;
    }
    .tips {
      width: 310px;
    }
    .selectAppBtn {
      &:hover {
        border: 1px solid var(--color-primary);
        color: var(--color-primary-text) !important;
      }
    }
  }
  .rotate90 {
    transform: rotate(-90deg);
  }
`;

const SelectWrap = styled.ul`
  width: 174px;
  padding: 7px 0;
  background: var(--color-background-card);
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius-sm);
  font-size: var(--font-sm);
  color: var(--color-text-title);
  li {
    padding: 10px var(--space-5);
    cursor: pointer;
    &:not(.disabled):hover {
      color: var(--color-primary-text);
      background: var(--color-primary-transparent);
    }
    &.disabled {
      color: var(--color-text-disabled);
      cursor: not-allowed;
    }
  }
`;

const SelectOptions = [
  {
    label: _l('选择已有应用'),
    value: 0,
  },
  {
    label: _l('生成为新应用'),
    value: 1,
  },
];

type SelectedApp = { appId: string; name?: string; iconUrl?: string; iconColor?: string; [key: string]: any };
type UpgradeFile = {
  fileName: string;
  type?: number;
  selectApp?: SelectedApp | undefined;
  tradeRecordId?: string;
  apps?: any[];
  [key: string]: any;
};
type UpgradeSelectProps = {
  projectId?: string | undefined;
  files?: UpgradeFile[] | undefined;
  updateFields: (files: UpgradeFile[]) => void;
};

export default function UpgradeSelectApp(props: UpgradeSelectProps) {
  const { projectId, files = [], updateFields } = props;
  const [popupVisibleId, setPopupVisibleId] = useState<string | undefined>(undefined);
  const [selectIds, setSelectIds] = useState<string[]>([]);

  const onSelectOption = (fileName: string, type: number) => {
    const index = _.findIndex(files, l => l.fileName === fileName);
    setPopupVisibleId(undefined);

    if (type === 1) {
      files[index]!.type = type;
      files[index]!.selectApp && setSelectIds(selectIds.filter(l => l !== files[index]!.selectApp!.appId));
      files[index]!.selectApp = undefined;
      updateFields([...files]);
    } else {
      dialogSelectApp({
        projectId,
        title: _l('添加应用'),
        unionId: _.get(files[index], 'apps[0].unionId'),
        ajaxFun: 'getsByUnionId',
        filterIds: selectIds,
        filterFun: (l: SelectedApp) => !selectIds.includes(l.appId),
        unique: true,
        onOk: (selectedApps: SelectedApp[]) => {
          files[index]!.type = type;
          files[index]!.selectApp
            ? setSelectIds(selectIds.filter(l => l !== files[index]!.selectApp!.appId).concat(selectedApps[0]!.appId))
            : setSelectIds(selectIds.concat(selectedApps[0]!.appId));
          files[index]!.selectApp = selectedApps[0];
          updateFields([...files]);
        },
      });
    }
  };

  const renderPopup = (item: UpgradeFile) => {
    return (
      <SelectWrap>
        {SelectOptions.map(l => {
          const disabled = l.value === 1 && !!item.tradeRecordId;
          return (
            <li
              key={`UpgradeSelectApp-SelectOptions-${l.value}`}
              onClick={() => !disabled && onSelectOption(item.fileName, l.value)}
              className={cx({ disabled })}
            >
              {l.label}
            </li>
          );
        })}
      </SelectWrap>
    );
  };

  const renderSelectBtn = (item: UpgradeFile, children: NonNullable<React.ComponentProps<typeof Trigger>['children']>) => {
    return (
      <Trigger
        popupVisible={popupVisibleId === item.fileName}
        onPopupVisibleChange={visible => setPopupVisibleId(visible ? item.fileName : undefined)}
        action={['click']}
        popupAlign={{
          points: ['tl', 'bl'],
          offset: [10, -20],
          overflow: { adjustX: true, adjustY: true },
        }}
        popup={renderPopup(item)}
      >
        {children}
      </Trigger>
    );
  };

  const renderBox = (item: UpgradeFile, type = 'leftBox') => {
    const isLeft = type === 'leftBox';
    const appInfo = isLeft ? _.get(item, 'apps[0]') : item.selectApp;

    return (
      <div className={cx('box Hand', type, { selectAppBtn: item.type === undefined })}>
        {(isLeft || item.type === 0) && (
          <span className="iconWrap mRight10" style={{ background: appInfo.iconColor }}>
            <SvgIcon url={appInfo.iconUrl} fill="var(--color-white)" size={24} />
          </span>
        )}
        <span className="flex name overflow_ellipsis Font15">
          {item.type === 1 && !isLeft ? _l('生成为新应用') : appInfo.name || appInfo.appName}
        </span>
        {!isLeft && renderSelectBtn(item, <Icon icon="swap_horiz" className="textDisabled Font18" />)}
      </div>
    );
  };

  return (
    <Wrap className="mTop35">
      {files.map(item => {
        return (
          <div className="UpgradeSelectAppItem" key={`UpgradeSelectAppItem-${item.fileName}`}>
            {renderBox(item)}
            <Icon
              icon="arrow_down"
              className={cx('Font26 rotate90', item.type === undefined ? 'textDisabled' : 'colorPrimary')}
            />
            <div>
              {item.type === undefined
                ? renderSelectBtn(
                    item,
                    <div className="box Hand selectAppBtn rightBox">
                      <Icon icon="add-member2" className="textDisabled Font18 mRight10" />
                      <span className="flex name overflow_ellipsis Font15 textDisabled">{_l('选择')}</span>
                    </div>,
                  )
                : renderBox(item, 'rightBox')}
              {!!item.tradeRecordId && (
                <div className="textSecondary mTop8 tips">
                  {_l('从市场购买的应用在组织下已存在/在回收站中，不允许生成为新的应用')}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </Wrap>
  );
}
