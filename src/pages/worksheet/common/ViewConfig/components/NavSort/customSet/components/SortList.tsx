import React from 'react';
import { isArray } from 'lodash';
import styled from 'styled-components';
import { SortableList } from 'ming-ui';
import { isSameType } from 'src/pages/worksheet/common/ViewConfig/util.js';
import { renderText as renderCellText } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import Item from './Item';
import type { NavChoice, NavSetting } from './Item';
import './index.less';

const Wrap = styled.div``;

interface SortRecord extends NavChoice {
  info?: NavSetting;
  key?: string;
}
interface SortListProps {
  setting: NavSetting[];
  onChange: (setting: NavSetting[]) => void;
  maxCount?: number | undefined;
  controlInfo: FormControl;
  projectId?: string | undefined;
  appId?: string | undefined;
  controls?: FormControl[] | undefined;
}

export default function (props: SortListProps) {
  const { setting, onChange, maxCount } = props;

  const onUpdateSetting = (data: NavSetting | NavSetting[] | null, index?: number) => {
    if (!data) {
      onChange(setting.filter(o => o !== 'add'));
    } else if (isArray(data)) {
      const key = isSameType([26], props.controlInfo)
        ? 'accountId'
        : isSameType([27], props.controlInfo)
          ? 'departmentId'
          : 'organizeId';
      const ids = setting.map(oo => (oo as SortRecord)[key]);
      setting.splice(index! + 1, 0, ...data.filter(ii => !ids.includes((ii as SortRecord)[key])));
      onChange(maxCount ? setting.slice(0, maxCount) : setting);
    } else {
      let index = null;
      let list = setting.map((o, i) => {
        if (o === 'add') {
          index = i + 1;
          if (isSameType([29], props.controlInfo)) {
            const control = ((props.controlInfo || {}).relationControls || []).find(it => it.attribute === 1)!;
            return {
              rowid: (data as SortRecord).rowid,
              name: (renderCellText({ ...control, value: (data as SortRecord)[control.controlId!] }) || _l('未命名')) as string,
            };
          }

          if (isSameType([9, 10, 11], props.controlInfo)) {
            return (props.controlInfo.options!.find(ii => ii.key === (data as SortRecord).key) || {}).key!;
          }

          return data;
        } else {
          return o;
        }
      });
      const dataList = maxCount ? list.slice(0, maxCount) : list;
      index && dataList.splice(index, 0, 'add');
      onChange(dataList);
    }
  };

  const onAdd = (index: number) => {
    setting.splice(index + 1, 0, 'add');
    onChange(setting);
  };

  const renderList = () => {
    const items = setting.map((o, i) => {
      return { info: (o as SortRecord).info ? (o as SortRecord).info! : o, num: i };
    });
    return (
      <React.Fragment>
        {items.map((o, i) => {
          return (
            <Item
              setting={setting}
              key={`ListCom_${o.info === 'add' ? 'add' : i}`}
              {...(props as unknown as Omit<SortListProps, 'setting'> &
                Pick<React.ComponentProps<typeof Item>, 'onDelete'>)}
              item={o}
              onUpdate={onUpdateSetting}
              onAdd={(index: number) => onAdd(index)}
              DragHandle={({ children }) => <span>{children}</span>}
            />
          );
        })}
      </React.Fragment>
    );
  };

  return (
    <Wrap>
      <div className="sortCustom mTop6">
        {setting.find(o => o === 'add') ? (
          renderList()
        ) : (
          <SortableList
            {...props}
            items={setting.map((o, i) => {
              return { info: (o as SortRecord).info ? (o as SortRecord).info! : o, num: i };
            })}
            useDragHandle
            itemKey="num"
            onSortEnd={setting => onChange(setting.map(o => o.info))}
            helperClass={'sortCustomFile'}
            renderItem={options => (
              <Item
                {...props}
                {...(options as typeof options & Pick<React.ComponentProps<typeof Item>, 'DragHandle'>)}
                setting={setting}
                onAdd={(index: number) => onAdd(index)}
                onUpdate={(data, index) => onUpdateSetting(data, index)}
                onDelete={data =>
                  onChange(
                    setting.filter(o =>
                      isSameType([9, 10, 11, 28], props.controlInfo)
                        ? o !== data
                        : isSameType([27], props.controlInfo)
                          ? (o as SortRecord).departmentId !== data.departmentId
                          : isSameType([26], props.controlInfo)
                            ? (o as SortRecord).accountId !== data.accountId
                            : (o as SortRecord).rowid !== data.rowid,
                    ),
                  )
                }
              />
            )}
          />
        )}
      </div>
    </Wrap>
  );
}
