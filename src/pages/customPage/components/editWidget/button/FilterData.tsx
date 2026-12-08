import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { Checkbox } from 'antd';
import { Dialog } from 'ming-ui';
import worksheetApi from 'src/api/worksheet';
import { filterData } from 'src/pages/FormSet/components/columnRules/config';
import FilterItemTexts from 'src/pages/widgetConfig/widgetSetting/components/FilterData/FilterItemTexts';
import FilterConfig from 'src/pages/worksheet/common/WorkSheetFilter/common/FilterConfig';
import type { FilterWireItem } from 'src/pages/worksheet/common/WorkSheetFilter/filterModelTypes';
import type { FormControl } from 'src/utils/controlTypes';

export default function FilterData(props: { controls: FormControl[]; [key: string]: any }) {
  const {
    projectId,
    appId,
    filterId,
    controls,
    config,
    onChangeConfig,
  } = props;
  const { isFilter, filterConditions = [] } = config;
  const [visible, setVisible] = useState(false);
  const [filter, setFilter] = useState<FilterWireItem[]>([]);
  const edited = useRef(false);
  const filterItemTexts = filterData(controls, filterConditions);
  const hasConditions = filterConditions.length > 0;

  const handleChangeConfig = (data: { isFilter?: boolean; filterConditions?: FilterWireItem[] }) => {
    onChangeConfig({
      ...config,
      ...data,
    });
  };

  const changeConfig = useRef(handleChangeConfig);
  useLayoutEffect(() => {
    changeConfig.current = handleChangeConfig;
  });

  useLayoutEffect(() => {
    edited.current = false;
  }, [filterId]);

  useLayoutEffect(() => {
    if (!filterId || hasConditions) return undefined;

    let active = true;
    worksheetApi.getWorksheetFilterById({ filterId }).then(
      ({ items = [] }) => {
        if (!active || edited.current) return;
        setFilter(items);
        changeConfig.current({ filterConditions: items });
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [filterId, hasConditions]);

  return (
    <Fragment>
      <Checkbox
        checked={isFilter}
        onChange={e => {
          if (filterConditions.length > 0) {
            handleChangeConfig({
              isFilter: e.target.checked,
            });
          } else if (e.target.checked) {
            setVisible(true);
          }
        }}
      >
        {_l('筛选')}
      </Checkbox>
      <Dialog
        visible={visible}
        title={_l('筛选')}
        okText={_l('确定')}
        cancelText={_l('取消')}
        onCancel={() => {
          setVisible(false);
        }}
        onOk={() => {
          if (filter.length) {
            handleChangeConfig({
              filterConditions: filter,
              isFilter: true,
            });
            setVisible(false);
          } else {
            if (filter.length) {
              setVisible(false);
            } else {
              alert(_l('请选择筛选条件'), 3);
            }
          }
        }}
      >
        <FilterConfig
          canEdit
          feOnly
          supportGroup
          filterColumnClassName="showBtnFilter"
          projectId={projectId}
          appId={appId}
          columns={controls}
          conditions={filterConditions}
          filterResigned={false}
          onConditionsChange={conditions => {
            edited.current = true;
            setFilter(conditions);
          }}
        />
      </Dialog>
      {isFilter && (
        <FilterItemTexts filterItemTexts={filterItemTexts} loading={false} editFn={() => setVisible(true)} />
      )}
    </Fragment>
  );
}
