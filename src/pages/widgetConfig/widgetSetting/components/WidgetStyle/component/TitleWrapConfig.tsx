import { Fragment } from 'react';
import cx from 'classnames';
import { Checkbox, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { AnimationWrap } from 'src/pages/widgetConfig/styled';
import type { FormControl } from 'src/utils/controlTypes';
import { DISPLAY_RC_TITLE_STYLE } from '../../../../config/setting';
import { getAdvanceSetting, handleAdvancedSettingChange } from '../../../../util/setting';

interface TitleWrapConfigProps {
  data: FormControl;
  onChange: (nextData: FormControl) => void;
}

export default function TitleWrapConfig(props: TitleWrapConfigProps) {
  const { data, onChange } = props;
  const { titlewrap, rctitlestyle = '0', usecolumnstyle, detailworksheettype } = getAdvanceSetting(data);

  return (
    <Fragment>
      <div className="flexCenter" style={{ justifyContent: 'space-between' }}>
        <div className="labelWrap LineHeight36 mTop0">
          <Checkbox
            size="small"
            checked={titlewrap === '1'}
            text={_l('标题行文字换行')}
            onClick={(checked: boolean) =>
              onChange(
                handleAdvancedSettingChange(data, {
                  titlewrap: String(+!checked),
                }),
              )
            }
          />
        </div>
        {titlewrap === '1' && (
          <AnimationWrap style={{ width: '112px' }}>
            {DISPLAY_RC_TITLE_STYLE.map(({ icon, value, text }: { icon: string; value: string; text: string }) => (
              <Tooltip key={value} title={text}>
                <div
                  className={cx('animaItem', { active: rctitlestyle === value })}
                  onClick={() => {
                    onChange(
                      handleAdvancedSettingChange(data, {
                        rctitlestyle: value,
                      }),
                    );
                  }}
                >
                  <Icon icon={icon} className="Font18" />
                </div>
              </Tooltip>
            ))}
          </AnimationWrap>
        )}
      </div>

      {detailworksheettype !== '2' && (
        <div className="labelWrap">
          <Checkbox
            size="small"
            checked={usecolumnstyle === '1'}
            onClick={(checked: boolean) =>
              onChange(
                handleAdvancedSettingChange(data, {
                  usecolumnstyle: String(+!checked),
                }),
              )
            }
          >
            <span style={{ marginRight: '4px' }}>{_l('列样式与工作表保持一致')}</span>
            <Tooltip
              placement="bottom"
              title={
                data.type === 34
                  ? _l('继承关联工作表设置的列样式。')
                  : _l('继承关联工作表设置的列样式。如果指定的关联视图是表格视图、则使用该视图设置的列样式。')
              }
            >
              <Icon icon="help" className="textTertiary Font16" />
            </Tooltip>
          </Checkbox>
        </div>
      )}
    </Fragment>
  );
}
