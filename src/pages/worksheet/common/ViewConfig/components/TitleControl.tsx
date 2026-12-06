import { useEffect } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Dropdown } from 'ming-ui';
import { ALL_SYS } from 'src/pages/widgetConfig/config/widget';
import { canSetAsTitle, getIconByType } from 'src/pages/widgetConfig/util';
import ConcatenateSetting from 'src/pages/widgetConfig/widgetSetting/settings/concatenate.jsx';
import { getWrappedViewTitleControlId } from 'src/pages/worksheet/views/util';
import type { FormControl } from 'src/utils/controlTypes';

const Wrap = styled.div`
  .fieldsWrap .fieldList li {
    max-width: 100%;
  }
  /* CM6 把 CM5 的 -sizer / -lines / -code 三层并成了一个 .cm-content，
     所以原来分开的两条规则合成一条。 */
  .tagInputarea .cm-editor .cm-content {
    padding: 3px 0;
    min-height: 36px;
  }
  .cm-placeholder {
    line-height: 28px !important;
    color: var(--color-text-disabled) !important;
    /* padding-left 删掉：CM6 的 placeholder 在 .cm-line 里，已经继承了那 10px */
  }
  .isolate {
    bottom: 100%;
  }
`;

interface TitleControlProps {
  advancedSetting: { viewtitle?: string | undefined };
  worksheetControls?: FormControl[] | undefined;
  handleChange: (controlId: string) => void;
  cancelAble?: boolean | undefined;
  isCard?: boolean | undefined;
  className?: string | undefined;
  title?: React.ReactNode;
}

function TitleDrop(props: TitleControlProps & { controls: FormControl[] }) {
  const { advancedSetting, worksheetControls, handleChange, controls, cancelAble } = props;
  const { viewtitle } = advancedSetting;

  const resolveTitleControl = (): Pick<FormControl, 'controlId'> => {
    if (!viewtitle && cancelAble) return {};
    // 兼容 $单个字段ID$：高亮按归一后的真实字段 ID 匹配；保存仍走 handleChange 写回原值。
    const controlId = getWrappedViewTitleControlId(viewtitle);
    return worksheetControls!.find((o: FormControl) => (controlId ? o.controlId === controlId : o.attribute === 1)) || {};
  };

  const [{ titleControl }, setState] = useSetState({
    titleControl: resolveTitleControl(),
  });

  useEffect(() => {
    setState({ titleControl: resolveTitleControl() });
  }, [advancedSetting, worksheetControls, cancelAble]);

  return (
    <Dropdown
      className={cx('dropAbstract', { placeholder: !titleControl })}
      data={controls}
      value={!titleControl.controlId ? undefined : titleControl.controlId}
      border
      cancelAble={cancelAble}
      maxHeight={260}
      style={{ width: '100%' }}
      onChange={value => {
        if (value === titleControl.controlId) {
          return;
        }

        if (!value) {
          handleChange('');
        } else {
          handleChange(value);
        }
      }}
      placeholder={_l('请选择')}
    />
  );
}

export default function (props: TitleControlProps) {
  const { isCard, advancedSetting, className, worksheetControls, handleChange, title } = props;
  const { viewtitle } = advancedSetting;
  const controls: FormControl[] = worksheetControls!
    .filter((o: FormControl) => canSetAsTitle(o) && !_.includes(ALL_SYS, o.controlId))
    .map(it => {
      return {
        ...it,
        value: it.controlId,
        text: it.controlName,
        iconName: getIconByType(it.type, false),
      };
    });
  return (
    <Wrap className={className}>
      <div className="title Font13 bold"> {title || _l('标题')}</div>
      {!isCard && <div className="textSecondary mTop8 Font13">{_l('指定显示在时间块上的内容')}</div>}
      <div className="settingContent mTop8">
        {isCard ? (
          <TitleDrop {...props} controls={controls} />
        ) : (
          <ConcatenateSetting
            data={{
              type: 32,
              dataSource: viewtitle,
            }}
            placeholder={_l('记录标题')}
            classNames={'mTop0'}
            hideTitle
            withSYS={false}
            allControls={controls}
            onChange={(data: { dataSource?: string | undefined }) => {
              handleChange(data.dataSource!);
            }}
          />
        )}
      </div>
    </Wrap>
  );
}
