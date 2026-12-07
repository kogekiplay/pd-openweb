import { useEffect, useRef, useState } from 'react';
import { useClickAway } from 'react-use';
import { isEmpty } from 'lodash';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { SelectFieldsWrap } from '../../styled';
import { getIconByType } from '../../util';
import type { FormControl } from 'src/utils/controlTypes';

export default function SelectControl({
  className,
  list,
  searchable = true,
  onClick,
  onClickAway = _.noop,
}: { className?: string; list: FormControl[]; [key: string]: any }) {
  const ref = useRef(null);
  const inputEl = useRef<HTMLInputElement | null>(null);
  const [keyword, setKeyWord] = useState('');
  const controls: FormControl[] = (
    keyword ? list.filter(c => c.controlName!.toLowerCase().indexOf(keyword.toLowerCase()) > -1) : list
  ).sort((a, b) => (a.row! * 10 + a.col! > b.row! * 10 + b.col! ? 1 : -1));
  useClickAway(ref, onClickAway);
  useEffect(() => {
    inputEl && inputEl.current && inputEl.current.focus();
  }, []);
  return (
    <SelectFieldsWrap ref={ref} className={className}>
      {searchable && (
        <div className="search" onClick={e => e.stopPropagation()}>
          <Icon icon="search" className="textTertiary" />
          <input
            name="selectControl"
            autoComplete="off"
            autoFocus
            ref={inputEl}
            value={keyword}
            onChange={e => setKeyWord(e.target.value)}
            placeholder={_l('搜索字段')}
          ></input>
        </div>
      )}
      {isEmpty(controls) ? (
        <div className="emptyText">{keyword ? _l('没有搜索结果') : _l('没有可选控件')}</div>
      ) : (
        <div className="fieldsWrap">
          <ul className="fieldList">
            {controls.map((item, index) => (
              <li
                key={index}
                onClick={() => {
                  onClick(item);
                }}
              >
                <Icon icon={getIconByType(item.type)} />
                {item.controlName}
              </li>
            ))}
          </ul>
        </div>
      )}
    </SelectFieldsWrap>
  );
}
