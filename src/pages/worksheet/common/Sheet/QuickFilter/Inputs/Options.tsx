import cx from 'classnames';
import _, { filter, find } from 'lodash';
import { arrayOf, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import Checkbox from 'src/components/Form/DesktopForm/widgets/Checkbox';
import Dropdown from 'src/components/Form/DesktopForm/widgets/Dropdown';
import Option from './StyledOption';

const EmptyOptionContainer = styled.div`
  .isEmpty,
  .isEmpty .customRadioItem,
  .isEmpty .icon-close {
    color: var(--color-text-primary) !important;
  }
`;
function renderOptionsPopup(menu: import('react').ReactNode) {
  return <EmptyOptionContainer>{menu}</EmptyOptionContainer>;
}
const QUICK_FILTER_SELECT_PROPS = { popupRender: renderOptionsPopup };

const Con = styled(EmptyOptionContainer)`
  position: relative;
  display: flex;
  align-items: center;
  line-height: 0px;
  .ant-select {
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-color);
    ${({ isMultiple }) => (isMultiple ? '' : 'height: 32px;')}
    line-height: 32px;
    overflow: hidden;
    .ant-select-suffix {
      color: var(--color-text-tertiary);
    }
    .ant-select-clear {
      background: transparent !important;
    }
    &:hover {
      border-color: var(--color-border-tertiary) !important;
    }
    &:not(.isEmpty):hover {
      .ant-select-suffix {
        display: none;
      }
    }
    &.ant-select-open {
      border-color: var(--color-primary) !important;
    }
    &.customAntSelect:not(.ant-select-open):not(.ant-select-disabled).ant-select,
    &.customAntSelect:not(.ant-select-open):not(.ant-select-disabled) .ant-select {
      --ant-select-background-color: transparent !important;
      --ant-select-background-color: transparent !important;
    }
    &.customAntSelect:not(.ant-select-open):not(.ant-select-disabled) .ant-select-content {
      &:hover {
      }
    }
    &.ant-select,
    & .ant-select {
      --ant-select-border-size: 0 !important;
    }
    .ant-select-content {
      cursor: pointer !important;
      min-height: 30px;
      .customAntSelectPlaceHolder,
      .ant-select-placeholder {
        color: var(--color-text-disabled) !important;
        font-size: var(--font-sm) !important;
      }
      .ant-select-input {
        height: 30px !important;
      }
      .ant-select-placeholder {
        line-height: 30px !important;
      }
      .ant-select-selection-item,
      .ant-select-content-value {
        line-height: 28px !important;
      }
      .ant-select-selection-item > span,
      .ant-select-content-value > span {
        margin: 3px 0 !important;
      }
      .customAntDropdownTitleWithBG {
        margin-top: 3px !important;
        margin-bottom: 3px !important;
      }
      .customAntSelectPlaceHolder {
        padding: 0px !important;
      }
    }
    &.ant-select-single .ant-select-content {
      line-height: 28px !important;
      > span {
        margin: 3px 0 !important;
      }
    }
    .isEmpty {
      color: inherit !important;
      margin-left: 0px !important;
      padding-left: 0px !important;
      .icon-close {
        display: none;
      }
    }
    &.ant-select-multiple {
      .ant-select-content {
        .ant-select-selection-item .customAntDropdownTitle {
          margin-top: 3px !important;
          margin-bottom: 3px !important;
        }
      }
      .customAntDropdownTitleWithBG {
        margin-top: var(--space-1) !important;
        margin-bottom: var(--space-1) !important;
      }
    }
  }
`;

const FullLineCon = styled.div`
  position: relative;
  display: flex;
  flex-wrap: wrap;
`;

function pickOptions(options: any, navfilters: any) {
  try {
    const pickIds = JSON.parse(navfilters);
    return pickIds.map((pickId: any) => _.find(options, { key: pickId })).filter(_.identity);
  } catch (err) {
    console.log(err);
    return options;
  }
}

export default function Options(props: any) {
  const { control, advancedSetting = {}, onChange = () => {}, viewId } = props;
  const { allowitem, direction, navshow, navfilters, shownullitem, nullitemname } = advancedSetting;
  let { options } = control;

  if (String(navshow) === '2') {
    options = pickOptions(options, navfilters);
  }

  const values = filter(props.values, key => find(options, { key }) || key === 'isEmpty');

  if (shownullitem === '1') {
    options = [
      {
        key: 'isEmpty',
        color: 'transparent',
        value: nullitemname || _l('为空'),
      },
    ].concat(options);
  }

  const multiple = String(allowitem) === '2';
  const controlKey = `${viewId || ''}-${control.controlId}`;

  function handleChange(value: any) {
    onChange({
      ...value,
    });
  }

  if (String(direction) === '1') {
    return (
      <FullLineCon>
        {options
          .filter((o: any) => !o.isDeleted)
          .slice(0, 20)
          .map((o: any, i: any) => (
            <Option
              className={cx({ multiple, checked: _.includes(values, o.key) })}
              title={o.value}
              key={i}
              onClick={() => {
                if (o.key === 'isEmpty') {
                  handleChange({ values: values.length === 1 && values[0] === 'isEmpty' ? [] : ['isEmpty'] });
                } else if (_.includes(values, o.key)) {
                  handleChange({ values: values.filter(v => v !== o.key && v !== 'isEmpty') });
                } else {
                  handleChange({
                    values: multiple ? (_.uniqBy as (values: string[]) => string[])(values.concat(o.key)).filter(v => v !== 'isEmpty') : [o.key],
                  });
                }
              }}
            >
              {multiple && _.includes(values, o.key) && <span className="icon-hr_ok selectedIcon"></span>}
              <div className="ellipsis">{o.value}</div>
            </Option>
          ))}
      </FullLineCon>
    );
  } else if (String(direction) === '2' && String(allowitem) === '1') {
    return (
      <Con>
        <Dropdown
          key={controlKey}
          fromFilter
          {...{
            ...control,
            advancedSetting: { ...control.advancedSetting, allowadd: '0', showtype: '1', chooseothertype: '0' },
            options: options.map((o: any) => {
              return { ...o, hide: false }; //视图 快速筛选不隐藏选项
            }),
          }}
          default={undefined}
          dropdownClassName="scrollInTable withIsEmpty"
          selectProps={QUICK_FILTER_SELECT_PROPS}
          value={JSON.stringify(values)}
          onChange={newValue => {
            handleChange({ values: safeParse(newValue) });
          }}
        />
      </Con>
    );
  } else if (String(direction) === '2' && String(allowitem) === '2') {
    return (
      <Con isMultiple>
        <Checkbox
          key={controlKey}
          {...{
            ...control,
            advancedSetting: { ...control.advancedSetting, checktype: '1', chooseothertype: '0' },
            options: options.map((o: any) => {
              return { ...o, hide: false }; //视图 快速筛选不隐藏选项
            }),
          }}
          default={undefined}
          fromFilter
          isFocus
          dropdownClassName="scrollInTable withIsEmpty"
          selectProps={QUICK_FILTER_SELECT_PROPS}
          value={JSON.stringify(values)}
          onChange={(newValue: any) => {
            let parsedValue = JSON.parse(newValue);

            if (parsedValue.length > 1) {
              parsedValue = parsedValue.filter((v: any) => v !== 'isEmpty');
            }

            handleChange({ values: parsedValue });
          }}
        />
      </Con>
    );
  } else {
    return <span />;
  }
}

Options.propTypes = {
  values: arrayOf(string),
  control: shape({}),
  advancedSetting: shape({}),
  onChange: func,
  viewId: string,
};
