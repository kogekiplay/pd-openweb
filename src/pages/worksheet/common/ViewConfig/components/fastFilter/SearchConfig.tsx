import { useEffect } from 'react';
import { useSetState } from 'react-use';
import styled from 'styled-components';
import { Checkbox, Dropdown, RadioGroup } from 'ming-ui';
import { formatControlsToDropdown } from 'src/pages/widgetConfig/util/index.js';
import type { FormControl } from 'src/utils/controlTypes';

//可搜索的字段仅支持文本类型字段（文本、号码、邮箱、证件、自动编号、文本组合）
const TEXT_TYPE_CONTROL = [2, 3, 4, 5, 7, 32, 33];

const ConfigWrap = styled.div`
  padding-bottom: var(--space-6);
  .lineBox {
    border-top: 1px solid var(--color-border-primary);
    margin: var(--space-8) 0;
  }
  .title {
    margin-top: 0 !important;
    font-weight: bold;
    font-size: var(--font-sm);
    padding-top: 0;
  }
  .configItem {
    align-items: center;
    margin-top: var(--space-6);
    .title {
      width: 80px;
    }
    .ming RadioGroup {
      line-height: 36px;
    }
  }
  .settingTitle {
    font-weight: 400;
    font-size: var(--font-sm);
    margin-top: var(--space-6);
  }
  .ming.Dropdown {
    background-color: transparent;
  }
`;

interface SearchSettings {
  searchcontrol?: string | undefined;
  searchtype?: string | undefined;
  clicksearch?: string | undefined;
}

export default function SearchConfig(props: {
  controls?: FormControl[] | undefined;
  data: SearchSettings;
  onChange: (data: SearchSettings) => void;
}) {
  const { data, onChange, controls = [] }= props;

  const searchableControls = formatControlsToDropdown(
    controls.filter((item: FormControl) => TEXT_TYPE_CONTROL.includes(item.type as number) && /^\w{24}$/.test(item.controlId!)),
  );
  const [{ searchcontrol, searchtype, clicksearch }, setState] = useSetState({
    searchtype: data.searchtype || '0',
    searchcontrol: data.searchcontrol,
    clicksearch: data.clicksearch || '0',
  });
  useEffect(() => {
    const { data } = props;
    setState({
      searchtype: data.searchtype || '0',
      searchcontrol: data.searchcontrol,
      clicksearch: data.clicksearch || '0',
    });
  }, [props]);
  return (
    <ConfigWrap>
      <div className="lineBox"></div>
      <div className="title pTop0">{_l('下拉框搜索设置')}</div>
      <div className="settingTitle">{_l('搜索字段')}</div>
      <Dropdown
        border
        isAppendToBody
        value={searchcontrol}
        data={searchableControls}
        cancelAble
        onChange={value => {
          if (value == searchcontrol) {
            return;
          }

          onChange({ searchcontrol: value });
        }}
      />
      {searchcontrol && (
        <div className="configItem">
          <div className="settingTitle">{_l('搜索方式')}</div>
          <RadioGroup
            checkedValue={searchtype}
            className="mTop8"
            data={[
              { value: '1', text: _l('精确搜索') },
              { value: '0', text: _l('模糊搜索') },
            ]}
            onChange={value => {
              if (value == searchtype) {
                return;
              }

              onChange({ searchtype: value });
            }}
          />
        </div>
      )}
      <div className="configItem">
        <Checkbox
          className="mTop8"
          checked={clicksearch === '1'}
          text={_l('在搜索后显示可选记录')}
          onClick={(checked: boolean) => {
            onChange({ clicksearch: checked ? '0' : '1' });
          }}
        />
      </div>
    </ConfigWrap>
  );
}
