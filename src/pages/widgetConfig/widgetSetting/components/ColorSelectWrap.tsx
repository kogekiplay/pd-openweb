import { useEffect, useState } from 'react';
import cx from 'classnames';
import { ColorPicker, Icon } from 'ming-ui';
import { SCORE_COLORS_LIST } from '../../config/score';
import { SelectColorWrap } from './SplitLineConfig/style';

interface ColorSelectProps {
  color?: string | undefined;
  handleChange: (value: string) => void;
}

export default function ColorSelectWrap({ color: activeColor, handleChange }: ColorSelectProps) {
  const [customColor, setCustomColor] = useState<string[]>([]);
  const [addColor, setAddColor] = useState('');
  const customMax = 9;

  useEffect(() => {
    setCustomColor(JSON.parse(window.localStorage.getItem('customColor') || '[]'));
  }, []);

  const getColorList = (customIcon?: boolean | undefined) => {
    const list = customIcon ? customColor : SCORE_COLORS_LIST;
    return (
      <ul>
        {customIcon && (
          <li className={cx({ addActive: addColor })}>
            <div className="colorItem">
              <ColorPicker
                dynamicColor
                value={addColor || 'var(--color-text-primary)'}
                onChange={(value: string) => {
                  setAddColor(value);
                }}
                handleClose={() => {
                  if (addColor) {
                    let newCustomColor = ([] as string[]).concat([addColor]).concat(customColor);
                    newCustomColor = newCustomColor.slice(0, customMax);
                    setCustomColor(newCustomColor);
                    setAddColor('');
                    safeLocalStorageSetItem('customColor', JSON.stringify(newCustomColor));
                  }
                }}
              >
                {addColor ? (
                  <div className="colorItemAdd" style={{ backgroundColor: addColor }} />
                ) : (
                  <Icon icon="task-add-member-circle" className="Font24 textDisabled" />
                )}
              </ColorPicker>
            </div>
          </li>
        )}
        {list.map((item, index) => (
          <li
            className={cx({ active: activeColor === item })}
            key={index}
            style={{ color: item }}
            onClick={() => handleChange(item)}
          >
            <Icon className="colorItemCheck" icon="done" />
            <div className="colorItem" style={{ backgroundColor: item }} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <SelectColorWrap inputCoverStyle={false}>
      {getColorList()}
      <div className="textTertiary mTop10">{_l('自定义')}</div>
      {getColorList(true)}
    </SelectColorWrap>
  );
}
