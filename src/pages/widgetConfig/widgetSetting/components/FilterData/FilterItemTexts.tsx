import React from 'react';
import _, { isEmpty } from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { filterData } from 'src/pages/FormSet/components/columnRules/config.js';
import { redefineComplexControl } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import { getAdvanceSetting } from '../../../util/setting';
import './FilterDialog.less';
import './FilterText.less';

const FilterTextWrap = styled.div`
  width: 100%;
  border: 1px solid var(--color-border-primary);
  border-radius: var(--radius-sm);
  padding: 2px var(--space-3) var(--space-2);
  box-sizing: border-box;
  color: var(--color-text-title);
  margin: 10px 0;
  display: flex;
  cursor: pointer;
  .clearFilter {
    opacity: 0;
  }
  &:hover {
    background: var(--color-background-secondary);
    border-color: var(--color-border-primary);
    .editFilter {
      color: var(--color-primary-text);
    }
    .clearFilter {
      opacity: 1;
    }
  }

  &.customEventFilterValue {
    border: none !important;
    margin: 0 !important;
    .editFilter {
      display: none !important;
    }
    .txtFilter {
      padding-left: 30px;
    }
    .filterGroup .spliceText {
      left: -35px;
    }
  }

  .txtFilter {
    flex: 1;
    font-size: var(--font-sm);
    color: var(--color-text-title);

    p {
      line-height: 22px;
      padding: 0;
      margin: 0;
      display: flex;

      .titleTxt {
        width: 100px;
        font-size: var(--font-sm);
        line-height: 22px;
        display: inline-block;
      }

      .txt {
        flex: 1;
        font-weight: 500;
        font-size: var(--font-sm);
      }
    }
  }

  .flexBox {
    line-height: 22px;
  }

  .filterGroup {
    .spliceText {
      line-height: 22px;
      color: var(--color-text-secondary);
    }
  }

  .editFilter {
    color: var(--color-text-tertiary);
    font-size: 15px;
    padding-top: 5px;
  }

  .editWorkflow {
    width: auto;
    color: var(--color-primary-text);
  }
`;

export default class FilterItemTexts extends React.Component<any, any> {
  renderFilterItem({ item, index, key, spliceText }: { index?: number; [key: string]: any }) {
    let { fromCondition } = this.props;
    return (
      <div key={`${item.id}--${key || index}`} className="pRight10 mTop6 flexBox renderFilterItem">
        {index ? <span className="mRight10 textSecondary Font13">{spliceText}</span> : null}
        <span className="mRight10 breakAll" style={{ flexShrink: 0, maxWidth: '100%' }}>
          {item.name}
        </span>
        {item.type ? <span className="Bold LineHeight19 mRight10 textPrimary Font13">{item.type.text}</span> : null}
        {item.value && item.value.type === 'dynamicSource' ? (
          item.value.data.map((it, index) => {
            const isParam = _.includes(['url'], it.rName);

            if (!it.name) {
              return (
                <span key={index} className="isWrong dynamicsourceSpan">
                  {isParam ? _l('该参数已删除') : _l('该字段已删除')}
                </span>
              );
            }

            return (
              <span key={index} className="dynamicsourceSpan breakAll">
                {it.name}
                {_.includes(['fastFilter'], fromCondition) || isParam
                  ? ''
                  : it.id !== 'current-rowid' && <i>{!it.rName ? _l('当前记录') : it.rName}</i>}
              </span>
            );
          })
        ) : (
          <span className="breakAll">{item.value}</span>
        )}
      </div>
    );
  }
  override render() {
    let {
      data = {},
      allControls = [],
      controls = [],
      editFn,
      loading = true,
      globalSheetControls = [],
      className,
      onClear,
    } = this.props;
    const filters = this.props.filters || getAdvanceSetting(data, 'filters');
    let filterItemTexts;

    if (this.props.filterItemTexts) {
      filterItemTexts = this.props.filterItemTexts;
    } else {
      if (isEmpty(filters)) return null;
      filterItemTexts = filterData(
        allControls.concat(globalSheetControls),
        filters,
        true,
        controls.map(redefineComplexControl), // 日期公式等需转换type匹配
        data.sourceControlId,
      );
    }

    filterItemTexts = filterItemTexts.filter(o => (o.isGroup ? (o.groupFilters || []).length > 0 : true));
    return (
      <FilterTextWrap
        className={className}
        onClick={e => {
          if (_.isFunction(editFn)) {
            editFn(e);
          }

          e.stopPropagation();
        }}
      >
        <div className="txtFilter fieldEditTxtFilter">
          {filterItemTexts.length > 0 ? (
            filterItemTexts.map((item, index: number) => {
              if (item.isGroup) {
                return (
                  <div key={index} className="filterGroup flexRow">
                    {index === 0 && <span className="spliceText mTop6 pRight5">{_l('当')}</span>}
                    {index > 0 && (
                      <span className="spliceText mTop6 pRight5">{item.spliceType == 1 ? _l('且') : _l('或')}</span>
                    )}
                    <div className="filterGroupContent flex">
                      {item.groupFilters.map((childItem, childIndex) =>
                        this.renderFilterItem({
                          item: childItem,
                          index: childIndex,
                          key: `${index}--${childIndex}`,
                          spliceText:
                            item.groupFilters[childIndex - 1] && item.groupFilters[childIndex - 1].spliceType == 1
                              ? _l('且')
                              : _l('或'),
                        }),
                      )}
                    </div>
                  </div>
                );
              }

              return this.renderFilterItem({
                item,
                index,
                spliceText:
                  filterItemTexts[index - 1] && filterItemTexts[index - 1].spliceType == 1 ? _l('且') : _l('或'),
              });
            })
          ) : (
            <div className="flexRow pRight10 mTop5">
              <span className="mRight10 textTertiary">
                {loading ? _l('数据加载中') : _l('设为筛选条件的字段已删除')}
              </span>
            </div>
          )}
        </div>
        {!!onClear && (
          <div
            className="clearFilter mRight8 pTop5"
            onClick={e => {
              e.stopPropagation();
              onClear();
            }}
          >
            <Icon icon="cancel" className="textTertiary Font16 hoverColorPrimary TxtMiddle" />
          </div>
        )}
        <div className="editFilter">
          <Icon icon="edit" />
        </div>
      </FilterTextWrap>
    );
  }
}
