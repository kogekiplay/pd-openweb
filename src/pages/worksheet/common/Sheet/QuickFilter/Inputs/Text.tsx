import type { QuickFilterInputProps, FilterValueProps } from './Areas';
import { Fragment, useEffect, useState } from 'react';
import { useUpdateEffect } from 'react-use';
import cx from 'classnames';
import _, { isUndefined } from 'lodash';
import { arrayOf, func, number, shape, string } from 'prop-types';
import styled from 'styled-components';
import { Icon, Input } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { FILTER_CONDITION_TYPE } from 'worksheet/common/WorkSheetFilter/enum';
import { WIDGETS_TO_API_TYPE_ENUM } from 'src/pages/widgetConfig/config/widget';
import PasteDialog from '../PasteDialog';

const Out = styled.div`
  display: flex;
  flex-direction: row;
`;

const Con = styled.div`
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  height: 32px;
  border: 1px solid ${({ active }) => (active ? 'var(--color-primary)' : 'var(--border-color)')} !important;
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
  &:hover {
    border-color: var(--color-primary) !important;
    .icon-cancel {
      display: inline-block;
    }
  }
`;

const InputCon = styled.div`
  flex: 1;
  .Input {
    width: 100%;
    font-size: var(--font-sm) !important;
    height: 30px !important;
    border: none !important;
    box-shadow: none !important;
    outline: none !important;
    box-sizing: border-box !important;
    line-height: inherit;
    background-color: transparent !important;
    &:focus,
    &:focus-visible {
      box-shadow: none !important;
      outline: none !important;
    }
    &::placeholder {
      color: var(--color-text-disabled);
    }
  }
`;

const MultipleValue = styled.div`
  font-size: var(--font-sm);
  padding: 0 var(--space-3);
`;

const ClearIcon = styled.i`
  display: none;
  font-size: var(--font-lg);
  color: var(--color-text-tertiary);
  margin-right: var(--space-2);
  cursor: pointer;
  &:hover {
    color: var(--color-text-secondary);
  }
`;

const AdvancePasteIcon = styled.span`
  cursor: pointer;
  border: 1px solid var(--border-color);
  border-left: none;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  font-size: var(--font-2xl);
  color: var(--color-text-tertiary);
  line-height: 30px;
  padding: 0 6px;
  > span {
    line-height: 1em;
  }
`;

const IconBtn = styled.span`
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  font-size: var(--font-xl);
  font-weight: bold;
  &.active {
    color: var(--color-primary-text);
  }
  &:hover {
    background-color: var(--color-background-hover);
  }
`;

function getPlaceHolder(filterType: number | undefined, limit: number | string | undefined) {
  if (filterType === FILTER_CONDITION_TYPE.EQ) {
    return '=';
  } else if (filterType === FILTER_CONDITION_TYPE.START) {
    return limit ? _l('输入开头%0位后搜索', limit) : _l('搜索开头');
  } else if (filterType === FILTER_CONDITION_TYPE.END) {
    return limit ? _l('输入结尾%0位后搜索', limit) : _l('搜索结尾');
  } else {
    return _l('搜索');
  }
}

export default function Text(props: QuickFilterInputProps) {
  const {
    showTextAdvanced,
    viewId,
    control = {},
    values = [],
    filterType,
    advancedSetting,
    onChange = () => {},
    onEnterDown = () => {},
  } = props as FilterValueProps<string> & { advancedSetting: { limit?: string | undefined; [key: string]: any } };
  const [tempValue, setTempValue] = useState<string | undefined>();
  const [isFocusing, setIsFocusing] = useState(false);
  const [isMultiple, setIsMultiple] = useState(false);
  const [valueForMultiple, setValueForMultiple] = useState<string | undefined>();
  const [pasteDialogVisible, setPasteDialogVisible] = useState<boolean | undefined>();
  const [isExact, setIsExact] = useState(false);
  const [isCaseSensitive, setIsCaseSensitive] = useState(false);
  const limit = advancedSetting!.limit && Number(advancedSetting!.limit);
  const needCheckLength =
    _.includes([FILTER_CONDITION_TYPE.START, FILTER_CONDITION_TYPE.END], filterType) &&
    _.isNumber(limit) &&
    !_.isNaN(limit);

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
          completematch: (isUndefined(newIsExact) ? isExact : newIsExact) ? '1' : '0',
          ignorecase: (isUndefined(newIsCaseSensitive) ? isCaseSensitive : newIsCaseSensitive) ? '0' : '1',
        },
      },
      options,
    );
  };

  useUpdateEffect(() => {
    if (!values.length) {
      setIsMultiple(false);
      setValueForMultiple('');
      setTempValue('');
    }
  }, [values]);
  useEffect(() => {
    setIsExact(false);
    setIsCaseSensitive(false);
  }, [viewId]);
  return (
    <Out>
      <Con className="outlineCon" active={isFocusing}>
        <InputCon>
          {!isMultiple ? (
            <Input
              placeholder={getPlaceHolder(filterType, advancedSetting.limit)}
              value={needCheckLength && tempValue ? tempValue : values.join(' ')}
              onKeyDown={e => e.keyCode === 13 && onEnterDown()}
              onFocus={() => setIsFocusing(true)}
              onBlur={() => setIsFocusing(false)}
              onChange={newValue => {
                setIsMultiple(false);
                if (needCheckLength) {
                  setTempValue(newValue);
                  if (newValue.length < limit && newValue.length > 0) {
                    if (values.join('') !== '') {
                      newValue = '';
                    } else {
                      return;
                    }
                  }
                }

                if (
                  _.includes(
                    [
                      WIDGETS_TO_API_TYPE_ENUM.TELEPHONE, // 电话号码
                      WIDGETS_TO_API_TYPE_ENUM.MOBILE_PHONE, // 手机号码
                    ],
                    control.type,
                  )
                ) {
                  handleChange({ values: [newValue.replace(/ /g, '')] });
                } else if (filterType === FILTER_CONDITION_TYPE.TEXT_ALLCONTAIN) {
                  handleChange({ values: newValue.split(' ') });
                } else {
                  handleChange({
                    values: [newValue],
                  });
                }
              }}
              onPaste={e => {
                const pasteValue = (e.clipboardData || (window as unknown as Window & { clipboardData: DataTransfer }).clipboardData).getData('text');

                if (pasteValue && /\n/.test(pasteValue)) {
                  setValueForMultiple(pasteValue);
                  setPasteDialogVisible(true);
                  e.preventDefault();
                }
              }}
            />
          ) : (
            <MultipleValue onClick={() => setPasteDialogVisible(true)}>
              {_l('%0 个关键词', values.length)}
            </MultipleValue>
          )}
        </InputCon>
        {showTextAdvanced && (isFocusing || isExact || isCaseSensitive || isMultiple) && (
          <Fragment>
            <Tooltip title={_l('精确匹配')}>
              <IconBtn
                className={cx({ active: isExact })}
                onMouseDown={() => {
                  setIsExact(!isExact);
                  handleChange({ values, newIsExact: !isExact });
                }}
              >
                <Icon icon="quote-left" />
              </IconBtn>
            </Tooltip>
            <Tooltip title={_l('区分大小写')}>
              <IconBtn
                className={cx('mRight2', { active: isCaseSensitive })}
                onMouseDown={() => {
                  setIsCaseSensitive(!isCaseSensitive);
                  handleChange({ values, newIsCaseSensitive: !isCaseSensitive });
                }}
              >
                <Icon icon="case" />
              </IconBtn>
            </Tooltip>
          </Fragment>
        )}
        {values && !!values.length && (
          <ClearIcon
            className="icon-cancel"
            onClick={() => {
              setIsMultiple(false);
              setValueForMultiple('');
              onChange({ values: [] });
            }}
          />
        )}
      </Con>
      <AdvancePasteIcon onClick={() => setPasteDialogVisible(true)}>
        <Tooltip title={_l('添加多个搜索关键词')}>
          <Icon
            icon="lookup"
            className={cx('hoverColorPrimary', { colorPrimary: isMultiple })}
            onClick={() => setPasteDialogVisible(true)}
          />
        </Tooltip>
      </AdvancePasteIcon>
      {pasteDialogVisible && (
        <PasteDialog
          keywords={valueForMultiple}
          onClose={() => setPasteDialogVisible(false)}
          onChange={(v: string) => {
            const newValues = v
              .split('\n')
              .map(v => v.trim())
              .filter(_.identity);
            setValueForMultiple(v);
            setIsMultiple(!!newValues.length);
            // 7.5.3（upstream Text.jsx）: 粘贴多值不再强刷，更新时机交给 handleChange 自己决定。
            handleChange({ values: newValues });
          }}
        />
      )}
    </Out>
  );
}

Text.propTypes = {
  control: shape({}),
  filterType: number,
  values: arrayOf(string),
  onChange: func,
};
