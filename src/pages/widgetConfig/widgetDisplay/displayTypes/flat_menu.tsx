import type { FormControl } from 'src/utils/controlTypes';
import cx from 'classnames';
import { identity, includes } from 'lodash';
import { Radio } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import { OptionsWrap, OptionWrap } from '../../styled';
import { getAdvanceSetting, getItemOptionWidth, getOptions } from '../../util/setting';

function FlatMenu({ data, fromType }: { data: FormControl, fromType?: string | number | undefined }) {
  const { direction = '2', width = '200', defsource } = getAdvanceSetting(data);
  const checkedValue = safeParse(defsource || '[]')
    .map((item: { staticValue?: string }) => item.staticValue)
    .filter(identity);
  const params = { direction, width };

  return (
    <OptionsWrap
      className={cx({
        horizontal: direction !== '1',
      })}
      {...params}
    >
      {getOptions(data).map(item => (
        <div
          key={item.key}
          className="option"
          style={direction === '0' ? { width: `${getItemOptionWidth(data, fromType)}%` } : {}}
        >
          <div className="optionItem">
            <Radio checked={includes(checkedValue, item.key)} />
            <OptionWrap
              className={cx({
                withoutColor: data.enumDefault2 !== 1,
                horizontal: direction !== '1',
              })}
              color={item.color}
              {...params}
            >
              {item.value}
            </OptionWrap>
          </div>
        </div>
      ))}
    </OptionsWrap>
  );
}

export default autoSize(FlatMenu);
