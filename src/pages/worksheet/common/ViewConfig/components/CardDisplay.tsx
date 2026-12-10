import React, { useEffect, useState } from 'react';
import _ from 'lodash';
import worksheetAjax from 'src/api/worksheet';
import Abstract from './Abstract';
import CoverSetting from './CoverSettingCon';
import DisplayControl from './DisplayControl';
import TitleControl from './TitleControl';
import type { ControlAdvancedSetting, FormControl } from 'src/utils/controlTypes';

const isVisible = (control: FormControl) => {
  let { fieldPermission = '111' } = control;
  const [visible] = fieldPermission.split('');

  if (visible === '0') {
    return false;
  }

  return true;
};

const excludeTitleControls = (controls: FormControl[]) => controls.filter((item: FormControl) => item.attribute !== 1);

// 默认取标题控件 和 前三个控件
const getDefaultShowControls = (controls: FormControl[]) => {
  return controls.slice(0, 2).map(({ controlId }: FormControl) => controlId);
};

type CardWorksheetInfo = Awaited<ReturnType<typeof worksheetAjax.getWorksheetInfo>>;
type CardDisplayInfo = {
  sheetInfo?: CardWorksheetInfo;
  controls: FormControl[];
  availableControls: ReturnType<typeof excludeTitleControls>;
  coverColumns: FormControl[];
  showControls?: ReturnType<typeof getDefaultShowControls>;
  controlsSorts?: Array<FormControl['controlId']>;
};

interface CardDisplayProps {
  visible: boolean;
  worksheetId?: string | undefined;
  showControls?: string[] | undefined;
  advancedSetting?: ControlAdvancedSetting | undefined;
  updateViewShowcount?: React.ComponentProps<typeof DisplayControl>['updateViewShowcount'];
  handleDisplayChange: (patch: {
    advancedSetting?: ControlAdvancedSetting;
    showControlName?: boolean;
    showControls?: string[];
    controlsSorts?: string[];
    coverCid?: string;
  }) => void;
}

export default function CardDisplay(props: CardDisplayProps) {
  const { visible, worksheetId, showControls, handleDisplayChange, advancedSetting } = props;
  const [{ controls, coverColumns }, setInfo] = useState<CardDisplayInfo>({
    controls: [],
    availableControls: [],
    coverColumns: [],
  });
  useEffect(() => {
    if (!worksheetId) return;
    worksheetAjax.getWorksheetInfo({ worksheetId, getTemplate: true }).then(data => {
      const controls: FormControl[] = _.get(data, ['template', 'controls']) ?? [];
      const excludedTitle = excludeTitleControls(controls);
      const defaultShowControls = getDefaultShowControls(excludedTitle);
      const coverColumns = controls.filter((l: FormControl) => isVisible(l)).filter(c => !!c.controlName);
      setInfo({
        sheetInfo: data,
        controls,
        availableControls: excludedTitle,
        showControls: defaultShowControls,
        controlsSorts: excludedTitle.map(({ controlId }: FormControl) => controlId),
        coverColumns: coverColumns,
      });
    });
  }, [worksheetId]);

  if (!visible) return null;

  return (
    <React.Fragment>
      <TitleControl
        {...props}
        worksheetControls={controls}
        className="mBottom32"
        advancedSetting={advancedSetting!}
        isCard
        handleChange={(value: string) => {
          handleDisplayChange({
            advancedSetting: {
              ...advancedSetting,
              viewtitle: value,
            },
          });
        }}
      />
      {/* abstract：摘要控件ID */}
      <Abstract
        fromRelative={true} // 关联表的相关设置
        worksheetControls={controls}
        advancedSetting={advancedSetting}
        handleChange={(value: ControlAdvancedSetting) => {
          handleDisplayChange({
            advancedSetting: {
              ...advancedSetting,
              ...value,
            },
          });
        }}
      />
      {/* 显示字段 */}
      <DisplayControl
        {...props}
        text={''}
        fromRelative={true} // 关联表的相关设置
        worksheetControls={controls}
        displayControls={showControls}
        columns={controls}
        // min1msg={_l('至少显示一列')}
        handleChange={(data: { showControlName: boolean }) => {
          const { showControlName } = data;
          handleDisplayChange({ showControlName });
        }}
        handleChangeSort={({ newControlSorts, newShowControls }: { newControlSorts: string[]; newShowControls: string[] }) => {
          //层级视图 关联表 支持显隐 以及排序
          handleDisplayChange({ showControls: newShowControls, controlsSorts: newControlSorts });
        }}
      />
      {/* 封面图片 */}
      <CoverSetting
        {...props}
        coverColumns={coverColumns}
        viewType={'2'} // 层级视图
        fromRelative={true} // 关联表的相关设置
        advancedSetting={advancedSetting}
        worksheetControls={controls}
        // 是否显示
        handleChangeIsCover={(value: string) =>
          handleDisplayChange({
            coverCid: value === 'notDisplay' ? '' : value,
          })
        }
        // 允许点击查看
        handleChangeOpencover={(value: string) => {
          handleDisplayChange({
            advancedSetting: {
              ...advancedSetting,
              opencover: value,
            },
          });
        }}
        handleChangeCoverWidth={(value: string) => {
          handleDisplayChange({
            advancedSetting: {
              ...advancedSetting,
              cardwidth: value,
            },
          });
        }}
        handleChangeCoverStyle={(value: string) => {
          handleDisplayChange({
            advancedSetting: {
              ...advancedSetting,
              coverstyle: value,
            },
          });
        }}
      />
    </React.Fragment>
  );
}
