import { useEffect, useRef, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { arrayOf, bool, func, shape } from 'prop-types';
import worksheetAjax from 'src/api/worksheet';
import { getFilter } from 'worksheet/common/WorkSheetFilter/util';
import { getTitleTextFromControls } from 'src/utils/control';
import { Option } from './Options';

const useCompare = <T,>(value: T) => {
  const ref = useRef<T | null>(null);

  if (!_.isEqual(value, ref.current)) {
    ref.current = value;
  }

  return ref.current;
};

const MAX_COUNT = 20;

type RelatedRow = { rowid?: string; name?: string } & Record<string, ApiPayload>;
type RelateRecordOptionsProps = {
  selected: RelatedRow[];
  control?: ApiPayload;
  multiple?: boolean;
  onChange: (rows: RelatedRow[]) => void;
  onSetMoreVisible: () => void;
  advancedSetting: { navshow?: string | undefined };
  prefixRecords?: RelatedRow[];
  staticRecords?: RelatedRow[];
  formData?: ApiPayload;
  parentWorksheetId?: string | undefined;
  parentAppId?: string | undefined;
};

export default function RelateRecordOptions(props: RelateRecordOptionsProps) {
  const {
    selected,
    control = {},
    multiple,
    onChange,
    onSetMoreVisible,
    advancedSetting,
    prefixRecords = [],
    staticRecords = [],
    formData,
    parentWorksheetId,
    parentAppId,
  } = props;
  const { navshow } = advancedSetting;
  const [records, setRecords] = useState(staticRecords);
  const newRecords = records.slice(0, 10);
  const isMore = records.length > newRecords.length;

  async function load() {
    if (!_.isEmpty(staticRecords)) {
      return;
    }

    let filterControls;

    if (control && control.advancedSetting.filters) {
      filterControls = getFilter({ control, formData, appId: parentAppId });
    }

    const args: NonNullable<Parameters<typeof worksheetAjax.getFilterRows>[0]> & {
      filterControls?: ApiPayload;
      relationWorksheetId?: string;
      controlId?: string;
    } = {
      worksheetId: control.dataSource,
      viewId: control.viewId,
      searchType: 1,
      pageSize: 20,
      pageIndex: 1,
      status: 1,
      isGetWorksheet: true,
      getType: 32,
      langType: window.shareState.shareId ? getCurrentLangCode() : undefined,
    };

    if (navshow === '3') {
      args.filterControls = filterControls || [];
    }

    if (parentWorksheetId && control.controlId && _.get(parentWorksheetId, 'length') === 24) {
      args.relationWorksheetId = parentWorksheetId;
      args.controlId = control.controlId;
    }

    const res = await worksheetAjax.getFilterRows(args);

    setRecords(res.data! as RelatedRow[]);
  }

  useEffect(() => {
    load();
  }, [useCompare(formData)]);
  return (
    <div>
      {prefixRecords
        .concat(newRecords)
        .slice(0, MAX_COUNT)
        .map((record, i) => {
          const title =
            record.rowid === 'isEmpty' || navshow === '2'
              ? record.name
              : getTitleTextFromControls(control.relationControls, record);
          return (
            <Option
              key={i}
              className={cx('ellipsis', { checked: _.find(selected, { rowid: record.rowid }) })}
              onClick={() => {
                if (_.find(selected, { rowid: record.rowid })) {
                  onChange(selected.filter(r => r.rowid !== record.rowid));
                } else {
                  record.name = title;
                  onChange(
                    multiple
                      ? (_.uniqBy as (records: RelatedRow[]) => RelatedRow[])(selected.concat(record))
                      : [record],
                  );
                }
              }}
            >
              {title}
            </Option>
          );
        })}
      {isMore && (
        <Option className="more" onClick={onSetMoreVisible}>
          {_l('更多...')}
        </Option>
      )}
    </div>
  );
}

RelateRecordOptions.propTypes = {
  multiple: bool,
  control: shape({}),
  selected: arrayOf(shape({})),
  onChange: func,
  onSetMoreVisible: func,
};
