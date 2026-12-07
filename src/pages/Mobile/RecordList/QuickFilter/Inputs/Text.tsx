import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { FILTER_CONDITION_TYPE } from 'worksheet/common/WorkSheetFilter/enum';
import TextScanQRCode from './components/TextScanQrCode';

const InputCon = styled.input`
  width: 100%;
  border: none;
  background-color: var(--color-background-secondary);
  height: 36px;
  border-radius: var(--radius-sm);
  padding: 0 var(--space-3);
  font-size: var(--font-md);
`;

const SearchTypeWrap = styled.div`
  margin-top: 10px;
  .searchType {
    border-radius: var(--radius-pill);
    background: var(--color-background-secondary);
    min-height: 36px;
    padding: 6px var(--space-4);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 20px;
    .icon {
      margin-right: 2px;
      color: var(--color-text-secondary);
    }
    .icon-case {
      font-weight: 600;
    }
    &.active {
      background: var(--color-primary-solid);
      color: var(--color-white);
      .icon {
        color: var(--color-white);
      }
    }
  }
`;

interface TextFilterProps {
  viewId?: string | undefined;
  values?: string[] | undefined;
  control: { controlName?: string | undefined; [key: string]: unknown };
  filterType: number;
  advancedSetting: { allowscan?: string | undefined; [key: string]: unknown };
  onChange: (value: { values: string[]; advancedSetting: Record<string, unknown> }, options: object) => void;
  showTextAdvanced?: boolean | undefined;
  projectId?: string | undefined;
}

export default function Text(props: TextFilterProps) {
  const { viewId, values = [], control, filterType, advancedSetting, onChange, showTextAdvanced = true } = props;
  const [isExact, setIsExact] = useState(false);
  const [isCaseSensitive, setIsCaseSensitive] = useState(false);

  // 后两项不给就沿用当前的「精确匹配 / 区分大小写」开关
  const handleChange = (
    { values, newIsExact, newIsCaseSensitive }: { values: string[]; newIsExact?: boolean; newIsCaseSensitive?: boolean },
    options = {},
  ) => {
    onChange(
      {
        values,
        advancedSetting: {
          ...advancedSetting,
          completematch: (_.isUndefined(newIsExact) ? isExact : newIsExact) ? '1' : '0',
          ignorecase: (_.isUndefined(newIsCaseSensitive) ? isCaseSensitive : newIsCaseSensitive) ? '0' : '1',
        },
      },
      options,
    );
  };

  useEffect(() => {
    setIsExact(false);
    setIsCaseSensitive(false);
  }, [viewId]);

  return (
    <div className="controlWrapper">
      <div className="Font14 bold mBottom15 controlName">{control.controlName}</div>
      <div className="flex">
        <div className="flexRow">
          <InputCon
            placeholder={_l('请输入')}
            value={values.join(' ')}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              const value = e.target.value;

              if (filterType === FILTER_CONDITION_TYPE.TEXT_ALLCONTAIN) {
                handleChange({ values: value.split(' ') });
              } else {
                handleChange({ values: [value] });
              }
            }}
          />
          {advancedSetting.allowscan === '1' && (
            <div className="Reative">
              <TextScanQRCode
                projectId={props.projectId}
                scantype="0"
                control={props.control || {}}
                onChange={(value: string) => handleChange({ values: [value] })}
              />
            </div>
          )}
        </div>
        {showTextAdvanced && (
          <SearchTypeWrap className="flexRow">
            <div
              className={cx('searchType valignWrapper', { active: isExact })}
              onClick={() => {
                setIsExact(!isExact);
                handleChange({ values, newIsExact: !isExact });
              }}
            >
              <Icon icon="quote-left" className="Font20" />
              <span className="Font12">{_l('精确匹配')}</span>
            </div>
            <div
              className={cx('searchType valignWrapper mLeft10', { active: isCaseSensitive })}
              onClick={() => {
                setIsCaseSensitive(!isCaseSensitive);
                handleChange({ values, newIsCaseSensitive: !isCaseSensitive });
              }}
            >
              <Icon icon="case" className="Font20" />
              <span className="Font12">{_l('区分大小写')}</span>
            </div>
          </SearchTypeWrap>
        )}
      </div>
    </div>
  );
}
