import { Fragment } from 'react';
import cx from 'classnames';
import styled from 'styled-components';
import { Icon, SvgIcon } from 'ming-ui';

const UpgradeContentItem = styled.div`
  padding: 0 var(--space-3);
  border-radius: var(--radius-sm) var(--radius-sm) var(--radius-sm) var(--radius-sm);
  border: 1px solid var(--color-border-primary);
  margin-bottom: 30px;
  .itemTitle {
    height: 52px;
    align-items: center;
  }
  .rowItem {
    height: 44px;
    border-bottom: 1px solid var(--color-border-secondary);
    &.hoverRowItem:hover {
      background-color: var(--color-background-hover);
      margin: 0 -12px;
      padding: 0 var(--space-3);
    }
  }
  .noBorder {
    border: none !important;
  }
  .actionTag {
    padding: 3px var(--space-3);
    border-radius: var(--radius-sm);
  }
  .actionAdd {
    color: var(--color-success-text);
    background: var(--color-success-bg);
  }
  .actionDelete {
    color: var(--color-error-text);
    background: var(--color-error-bg);
  }
  .actionUpdate {
    color: var(--color-warning-text);
    background: var(--color-warning-bg);
  }
  .w50 {
    width: 50px;
  }
`;

export default function UpgradeItemWrap(props: {
  titleClassName?: string | undefined;
  itleClassName?: string | undefined;
  worksheetDetailData?: unknown;
  isWorksheetDetail?: boolean | undefined;
  item?: { type?: string | undefined; icon?: string | undefined; name?: string | undefined } | undefined;
  itemList?: readonly object[] | undefined;
  isExpand?: boolean | undefined;
  fileType?: number | undefined;
  modelType?: number | undefined;
  handleExpandCollapse?: (item: object) => void;
  openShowUpgradeDetail?: (item: never) => void;
}) {
  const {
    titleClassName,
    isWorksheetDetail,
    item = {},
    itemList = [],
    isExpand,
    fileType = 0,
    modelType,
    handleExpandCollapse = () => {},
    openShowUpgradeDetail = () => {},
  } = props;
  const { type } = item;
  type UpgradeRow = {
    id?: string; upgradeType?: number; iconUrl?: string; icon?: string; displayName?: string;
    originalIconUrl?: string; originIcon?: string; originalName?: string;
  };

  return (
    <UpgradeContentItem className={`${isWorksheetDetail ? 'pAll0 Border0' : ''}`}>
      {!isWorksheetDetail && (
        <div className="flexRow itemTitle">
          <div className="flex">
            {item.icon && <Icon icon={item.icon} className="textTertiary Font18 mRight7 TxtMiddle" />}
            <span className={cx('bold TxtMiddle', titleClassName)}>{item.name}</span>
          </div>
          <div className="w50 TxtCenter">
            <Icon
              icon={isExpand ? 'arrow-up-border' : 'arrow-down-border'}
              className="textDisabled Font18 Hand"
              onClick={() => handleExpandCollapse(item)}
            />
          </div>
        </div>
      )}
      {isExpand && (
        <Fragment>
          <div className="flexRow alignItemsCenter textTertiary bold rowItem">
            <div className="flex flexRow name">
              <span>{_l('名称(源)')}</span>
            </div>
            <div className="flex action">{_l('动作')}</div>
            <div className="flex flexRow originalName">
              <span>{_l('名称(目标)')}</span>
            </div>
            <div className="w50 TxtLeft"></div>
          </div>
          {(itemList as readonly UpgradeRow[])
            .filter(v => (!modelType && v.upgradeType !== 4) || modelType)
            .map((it, i) => {
              const isAdd = it.upgradeType === 3 || fileType === 1;
              const isDelete = it.upgradeType === 4;
              return (
                <div
                  key={it.id}
                  className={cx('flexRow alignItemsCenter textPrimary rowItem hoverRowItem', {
                    noBorder: i === itemList.length - 1,
                  })}
                >
                  {!isDelete ? (
                    <div className="flex flexRow name alignItemsCenter">
                      {it.iconUrl ? (
                        <div>
                          <SvgIcon
                            className="mRight5 flexRow alignItemsCenter"
                            url={it.iconUrl}
                            fill="var(--color-text-tertiary)"
                            size={16}
                          />
                        </div>
                      ) : it.icon ? (
                        <Icon icon={it.icon} className="textTertiary mRight3" />
                      ) : (
                        ''
                      )}
                      <span className="ellipsis">{it.displayName}</span>
                    </div>
                  ) : (
                    <div className="flex flexRow name alignItemsCenter"></div>
                  )}
                  <Fragment>
                    <div className="flex action">
                      <span
                        className={cx('actionTag', {
                          actionAdd: isAdd,
                          actionDelete: isDelete,
                          actionUpdate: !isAdd && !isDelete,
                        })}
                      >
                        {isAdd ? _l('新增') : isDelete ? _l('删除') : _l('更新')}
                      </span>
                    </div>
                    {!isAdd ? (
                      <div className="flex flexRow originalName alignItemsCenter">
                        {it.originalIconUrl ? (
                          <div>
                            <SvgIcon
                              className="mRight5 flexRow alignItemsCenter"
                              url={it.originalIconUrl}
                              fill="var(--color-text-tertiary)"
                              size={16}
                            />
                          </div>
                        ) : it.originIcon ? (
                          <Icon icon={it.originIcon} className="textTertiary mRight3" />
                        ) : (
                          ''
                        )}
                        <span className="ellipsis">{it.originalName}</span>
                      </div>
                    ) : (
                      <div className="flex flexRow originalName"></div>
                    )}
                    <div className="w50 TxtLeft">
                      {type === 'worksheets' && !isDelete ? (
                        <span className="Hand colorPrimary" onClick={() => openShowUpgradeDetail(it as never)}>
                          {_l('详情')}
                        </span>
                      ) : (
                        ''
                      )}
                    </div>
                  </Fragment>
                </div>
              );
            })}
        </Fragment>
      )}
    </UpgradeContentItem>
  );
}
