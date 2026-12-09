import { Input, InputNumber } from 'antd';
import cx from 'classnames';
import styled from 'styled-components';
import { ColorPicker, Icon } from 'ming-ui';
import { defaultTitleStyles, replaceTitleColor } from 'src/pages/customPage/components/ConfigSideWrap/util';

const Wrap = styled.div`
  .label {
    width: 80px;
  }
  .colorWrap {
    position: relative;
    cursor: pointer;
    margin-right: 10px;
    width: 28px;
    height: 28px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-tertiary);
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

type ButtonTitleStyles = Partial<import('../../../configTypes').CustomPageTitleStyles>;
type ButtonConfig = { titleStyles?: ButtonTitleStyles | undefined };
interface ButtonStyleProps {
  widgetBtnSetting: { title?: string | undefined; explain?: string | undefined; config?: ButtonConfig | undefined };
  setSetting: (patch: Partial<ButtonStyleProps['widgetBtnSetting']>) => void;
  appPkg: { iconColor?: string | null | undefined };
  config?: ButtonConfig | undefined;
}

export default (props: ButtonStyleProps) => {
  const { widgetBtnSetting, setSetting, appPkg, config: customPageConfig = {} } = props;
  const { iconColor } = appPkg;
  const { title, explain, config } = widgetBtnSetting;
  const pageTitleStyles = customPageConfig.titleStyles || {};
  const { titleStyles = { ...defaultTitleStyles, textAlign: 'center' } } = config || {};
  const newTitleStyles = pageTitleStyles.index! >= titleStyles.index! ? pageTitleStyles : titleStyles;
  const { color } = replaceTitleColor(newTitleStyles, iconColor);

  const handleChange = (data: ButtonTitleStyles) => {
    setSetting({
      config: {
        ...config,
        titleStyles: {
          ...newTitleStyles,
          ...data,
          index: Date.now(),
        },
      },
    });
  };

  return (
    <Wrap className="settingItem mTop24">
      <div className="settingTitle">{_l('标题与样式')}</div>
      <div className="flexColumn">
        <div className="flexRow alignItemsCenter mBottom12">
          <div className="label">{_l('标题')}</div>
          <div className="flex">
            <Input className="w100" value={title} onChange={e => setSetting({ title: e.target.value })} />
          </div>
        </div>
        <div className="flexRow alignItemsCenter mBottom12">
          <div className="label">{_l('文本')}</div>
          <div className="flex flexRow alignItemsCenter">
            <ColorPicker
              isPopupBody={true}
              sysColor={true}
              themeColor={iconColor}
              value={color}
              onChange={(value: string) => {
                const data = { color: value };
                handleChange(data);
              }}
            >
              <div className="colorWrap" style={{ backgroundColor: color }}></div>
            </ColorPicker>
            <InputNumber
              className="mRight10"
              style={{ width: 100 }}
              min={13}
              max={32}
              precision={0}
              step={1}
              controls
              changeOnWheel={false}
              suffix="px"
              value={newTitleStyles.fontSize ?? null}
              onChange={val => {
                if (typeof val === 'number' && Number.isFinite(val)) {
                  handleChange({
                    fontSize: Math.min(32, Math.max(13, Math.trunc(val))),
                  });
                }
              }}
            />
            <div
              className="colorWrap"
              style={{ backgroundColor: 'var(--color-background-input)' }}
              onClick={() => {
                handleChange({
                  fontBold: !newTitleStyles.fontBold,
                });
              }}
            >
              <Icon icon="format_bold" className={cx('Font20 mTop2', { colorPrimary: newTitleStyles.fontBold })} />
            </div>
            <div
              className="colorWrap"
              style={{ backgroundColor: 'var(--color-background-input)' }}
              onClick={() => {
                handleChange({
                  fontItalic: !newTitleStyles.fontItalic,
                });
              }}
            >
              <Icon icon="format_italic" className={cx('Font20 mTop2', { colorPrimary: newTitleStyles.fontItalic })} />
            </div>
          </div>
        </div>
        <div className="flexRow alignItemsCenter mBottom12">
          <div className="label">{_l('说明')}</div>
          <div className="flex">
            <Input className="w100" value={explain} onChange={e => setSetting({ explain: e.target.value })} />
          </div>
        </div>
        <div className="flexRow alignItemsCenter mBottom12">
          <div className="label">{_l('对齐方式')}</div>
          <div className="typeSelect flexRow valignWrapper">
            <div
              className={cx('centerAlign pLeft10 pRight10 pointer textSecondary', {
                active: newTitleStyles.textAlign === 'left',
              })}
              onClick={() => {
                handleChange({
                  textAlign: 'left',
                });
              }}
            >
              <Icon icon="format_align_left" className="Font18" />
            </div>
            <div
              className={cx('centerAlign pLeft10 pRight10 pointer textSecondary', {
                active: newTitleStyles.textAlign === 'center',
              })}
              onClick={() => {
                handleChange({
                  textAlign: 'center',
                });
              }}
            >
              <Icon icon="format_align_center" className="Font18" />
            </div>
          </div>
        </div>
      </div>
    </Wrap>
  );
};
