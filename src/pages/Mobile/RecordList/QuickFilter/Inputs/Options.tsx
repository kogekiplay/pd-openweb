import type { ComponentProps } from 'react';
import type { FormControl } from 'src/utils/controlTypes';
import { useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { arrayOf, func, shape, string } from 'prop-types';
import styled from 'styled-components';
import OptionsList from './OptionsList';
import RightSidebar from './RightSidebar';

export const Option = styled.div`
  cursor: pointer;
  font-size: var(--font-xs);
  display: inline-block;
  margin: 0 var(--space-3) var(--space-3) 0;
  color: var(--color-text-title);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  max-width: 200px;
  user-select: none;
  background-color: var(--color-background-secondary);
  &.checked {
    color: var(--color-on-primary);
    border-color: var(--color-primary);
    background-color: var(--color-primary-solid);
  }
  &.more {
    padding: 3px var(--space-3);
    border: 1px solid var(--color-border-secondary);
    background-color: var(--color-background-primary);
  }
  .ming.Checkbox {
    padding: 1px 0;
  }
`;

function pickOptions(options: QuickFilterOption[], navfilters: string | undefined) {
  try {
    const pickIds = JSON.parse(navfilters!);
    return options.filter(o => _.includes(pickIds, o.key));
  } catch (err) {
    console.log(err);
    return options;
  }
}

type QuickFilterOption = ComponentProps<typeof OptionsList>['control']['options'][number];
type FilterUpdate = { values: string[] };
type Props = {
  values?: string[] | undefined;
  control: FormControl & { options: QuickFilterOption[] };
  advancedSetting?: { allowitem?: string; navshow?: string; navfilters?: string; shownullitem?: string; nullitemname?: string } | undefined;
  onChange?: ((value: FilterUpdate) => void) | undefined;
};

export default function Options(props: Props) {
  const { values = [], control, advancedSetting = {}, onChange = () => {} } = props;
  const { allowitem, navshow, navfilters, shownullitem, nullitemname } = advancedSetting;
  let { options } = control;
  const multiple = String(allowitem) === '2';
  const [moreVisible, setMoreVisible] = useState(false);

  if (String(navshow) === '2') {
    options = pickOptions(options, navfilters);
  }

  if (shownullitem === '1') {
    options = ([
      {
        key: 'isEmpty',
        color: 'transparent',
        value: nullitemname || _l('为空'),
      },
    ] as QuickFilterOption[]).concat(options);
  }

  const newOptions = options.filter(o => !o.isDeleted).slice(0, 10);
  const isMore = options.length > newOptions.length;

  const handleSetMoreVisible = () => {
    setMoreVisible(!moreVisible);
  };

  function handleChange(value: FilterUpdate) {
    onChange({
      ...value,
    });
  }

  return (
    <div className="controlWrapper">
      <div className="flexRow valignWrapper mBottom15">
        <div className="Font14 bold flex ellipsis controlName">{control.controlName}</div>
        {!_.isEmpty(values) && (
          <div className="selected ellipsis">
            {multiple ? _l('选择%0项', values.length) : _.get(_.find(options, { key: values[0] }), 'value')}
          </div>
        )}
      </div>
      <div>
        {newOptions.map((o, i) => (
          <Option
            key={i}
            className={cx({ checked: _.includes(values, o.key) })}
            onClick={() => {
              if (o.key === 'isEmpty') {
                handleChange({ values: values.length === 1 && values[0] === 'isEmpty' ? [] : ['isEmpty'] });
              } else if (_.includes(values, o.key)) {
                handleChange({ values: values.filter(v => v !== o.key) });
              } else {
                handleChange({ values: multiple ? _.uniq(values.concat(o.key)) : [o.key] });
              }
            }}
          >
            {o.value}
          </Option>
        ))}
        {isMore && (
          <Option className="more" onClick={handleSetMoreVisible}>
            {_l('更多...')}
          </Option>
        )}
      </div>
      {moreVisible && (
        <RightSidebar name={control.controlName} onHideSidebar={handleSetMoreVisible}>
          <OptionsList
            multiple={multiple}
            selected={values}
            control={control}
            onChange={newOptions => {
              handleChange({ values: newOptions });
            }}
          />
        </RightSidebar>
      )}
    </div>
  );
}

Options.propTypes = {
  values: arrayOf(string),
  control: shape({}),
  advancedSetting: shape({}),
  onChange: func,
};
