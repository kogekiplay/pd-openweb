import { useEffect, useState } from 'react';
import Trigger from '@rc-component/trigger';
import { Icon, Input, SvgIcon } from 'ming-ui';
import HomeAjax from 'src/api/homeApp';
import './index.less';

type SearchApp = NonNullable<Awaited<ReturnType<typeof HomeAjax.getMyApp>>["apps"]>[number];

export default function SelectApp(props: { projectId: ApiPayload; onChange: ApiPayload; className: ApiPayload; filterIds: ApiPayload; defaultAppId?: string; }) {
  const { projectId, onChange, className, filterIds } = props;
  const [value, setValue] = useState<SearchApp | null>(null);
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [list, setList] = useState<SearchApp[] | undefined>([]);

  useEffect(() => {
    let active = true;
    HomeAjax.getMyApp({ projectId: projectId || localStorage.getItem('currentProjectId') }).then(res => {
      if (active) setList(res.apps);
    });
    return () => {
      active = false;
    };
  }, [projectId]);

  const searchHandle = (value: string) => {
    setSearch(value);
  };

  const clickHandle = (value: SearchApp | null) => {
    setValue(value);
    onChange(value!.id);
    setVisible(false);
  };

  const clearValue = (e: { stopPropagation: () => void; }) => {
    setValue(null);
    onChange(undefined);
    e.stopPropagation();
  };

  return (
    <Trigger
      popupVisible={visible}
      onPopupVisibleChange={visible => setVisible(visible)}
      action={['click']}
      popupAlign={{ points: ['tr', 'br'] }}
      popup={
        <div className="appDrowSelectCon">
          <div className="appSearchCon">
            <Icon icon="search Font16 textTertiary" />
            <Input placeholder={_l('搜索')} className="flex" value={search} onChange={searchHandle} />
          </div>
          <ul className="appList">
            {list!
              .filter(l => l.name!.indexOf(search) > -1)
              .filter(l => filterIds.length === 0 || filterIds.indexOf(l.id!) > -1)
              .map(item => {
                return (
                  <li
                    className="appListItem"
                    key={`appDrowSelectList-item-${item.id}`}
                    onClick={() => clickHandle(item)}
                  >
                    <span className="imgCon" style={{ background: item.iconColor }}>
                      <SvgIcon url={item.iconUrl} fill="var(--color-white)" size={16} />
                    </span>
                    <span className="name mLeft15 ellipsis">{item.name}</span>
                  </li>
                );
              })}
          </ul>
        </div>
      }
    >
      <span className={`${className} selectApp appSelectTrigger ${value ? 'light' : ''}`}>
        {value ? (
          <span className="selectedIconCon" style={{ background: value.iconColor }}>
            <SvgIcon url={value.iconUrl} fill="var(--color-white)" size={10} />
          </span>
        ) : (
          <Icon icon="widgets" className={`${value ? 'color_light' : 'textTertiary'}`} />
        )}
        <span className={`mLeft6 ${value ? 'color_light Bold' : 'textTertiary'}`}>
          {value ? value.name : _l('按应用')}
        </span>
        {value && <Icon icon="clear_bold" className="Font12 color_light lineHeight13 mLeft8" onClick={clearValue} />}
      </span>
    </Trigger>
  );
}
