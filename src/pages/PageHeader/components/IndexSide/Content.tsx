import { Fragment, useEffect, useRef, useState } from 'react';
import api from 'api/homeApp';
import { isEmpty } from 'lodash';
import _ from 'lodash';
import { Icon, Skeleton } from 'ming-ui';
import { navigateTo } from 'src/router/navigateTo';
import SideAppGroup from './SideAppGroup';
import './index.less';

const NATIVE_MODULES = [
  { id: 'feed', icon: 'dynamic-empty', text: _l('动态'), color: 'var(--color-post)', href: '/feed', key: 1 },
  { id: 'task', icon: 'task_basic_application', text: _l('任务'), color: 'var(--color-task)', href: '/apps/task', key: 2 },
  { id: 'calendar', icon: 'sidebar_calendar', text: _l('日程'), color: 'var(--color-calendar)', href: '/apps/calendar/home', key: 3 },
  { id: 'knowledge', icon: 'sidebar_knowledge', text: _l('文件'), color: 'var(--color-file)', href: '/apps/kc', key: 4 },
  { id: 'hr', icon: 'hr_home', text: _l('人事'), color: 'var(--color-hr)', href: '/hr', key: 5 },
];

const GROUP_TYPES = ['validProject', 'expireProject', 'externalApps', 'aloneApps'];

type Models = HapApi.MD.Entity.HomeApp.HomeAppModel;
type Project = HapApi.MD.Entity.HomeApp.ProjectForApp;
type App = NonNullable<Project['projectApps']>[number];

export default function SideContent(props: { posX?: number | undefined; visible?: boolean | undefined; onClose?(): void }) {
  const { posX, visible, onClose } = props;
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  // 原来初始值写的是 []：接口给的是对象（按分组取 markedApps、validProject…），isEmpty / pick 两种初始值结果一样
  const [data, setData] = useState<Partial<Models>>({});
  const [expandKeys, setExpandKeys] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const getData = () => {
    setLoading(true);
    api
      .getAllHomeApp({ containsLinks: true })
      .then(res => {
        setData(res);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (visible && !loading && isEmpty(data)) {
      getData();
    }

    visible && inputRef && inputRef.current && inputRef.current.focus();
  }, [visible]);

  useEffect(() => {
    if (!isEmpty(data)) {
      const keys = getStorageKeys().filter(key => {
        const isShow = safeParse(localStorage.getItem(key));
        return isShow === null ? true : isShow;
      });
      setExpandKeys(keys);
    }
  }, [data]);

  const getFilterData = () => {
    const temp = _.cloneDeep(_.pick(data, GROUP_TYPES.concat('markedApps')));
    _.keys(temp).forEach(key => {
      if (_.includes(['validProject', 'expireProject'], key)) {
        temp[key as 'validProject' | 'expireProject']!.forEach(item => {
          item.projectApps = (item.projectApps || []).filter(
            app =>
              [app.enName, app.name]
                .filter(_.identity)
                .join('')
                .toLowerCase()
                .indexOf((value || '').trim().toLowerCase()) > -1,
          );
        });
      } else {
        temp[key as 'markedApps' | 'externalApps' | 'aloneApps'] = ((temp[key as 'markedApps' | 'externalApps' | 'aloneApps'] || []) as App[]).filter(
          app =>
            [app.enName, app.name]
              .filter(_.identity)
              .join('')
              .toLowerCase()
              .indexOf((value || '').trim().toLowerCase()) > -1,
        );
      }
    });
    return temp;
  };

  const getStorageKeys = () => {
    let keys: string[] = [];
    const allTypes = ['markedApps'].concat(GROUP_TYPES);

    allTypes.forEach(type => {
      const group = _.get(getFilterData(), type) || [];

      if (group.length) {
        ['markedApps', 'externalApps', 'aloneApps'].includes(type)
          ? keys.push(`${type}/@INIT`)
          : group.forEach(
              ({ projectId, projectApps }: { projectId?: string; [key: string]: any }) =>
                !!projectApps.length && keys.push(`${type}/${projectId}`),
            );
      }
    });

    return keys;
  };

  const onExpandCollapse = (key?: string) => {
    if (key) {
      const isExpand = expandKeys.includes(key);
      safeLocalStorageSetItem(key, String(!isExpand));
      setExpandKeys(isExpand ? expandKeys.filter(item => item !== key) : expandKeys.concat(key));
    } else {
      const storageKeys = getStorageKeys();
      setExpandKeys(expandKeys.length === 0 ? storageKeys : []);
      storageKeys.forEach(key => {
        safeLocalStorageSetItem(key, String(expandKeys.length === 0 ? true : false));
      });
    }
  };

  const handleMarkApp = (para: Parameters<typeof api.markApp>[0]) => {
    api.markApp(para).then(res => {
      if (res) {
        getData();
      }
    });
  };

  const renderAppGroups = () => {
    const markedApps = _.get(getFilterData(), 'markedApps') || [];
    const propsAndMethods = {
      value,
      handleMarkApp,
      closeIndexSide: onClose,
      expandKeys,
      onExpandCollapse,
    };

    if (
      !markedApps.length &&
      !GROUP_TYPES.filter(type => {
        const group = _.get(getFilterData(), type) || [];
        return ['validProject', 'expireProject'].includes(type)
          ? !!group.filter((item: Project) => !!item.projectApps?.length).length
          : !!group.length;
      }).length
    ) {
      return <div className="TxtCenter mTop16 textSecondary">{_l('无搜索结果')}</div>;
    }

    return (
      <Fragment>
        {markedApps && markedApps.length > 0 && (
          <SideAppGroup type="markedApps" items={markedApps} {...propsAndMethods} />
        )}
        {GROUP_TYPES.map((type, index) => {
          const group = _.get(getFilterData(), type);
          return _.includes(['validProject', 'expireProject'], type)
            ? group &&
                group.map(
                  (
                    { projectId, projectApps, projectName }: { projectId?: string; [key: string]: any },
                    index: number,
                  ) =>
                    projectApps.length > 0 ? (
                      <SideAppGroup
                        key={`${projectId}-${index}`}
                        type={type}
                        projectId={projectId}
                        projectName={projectName}
                        items={projectApps}
                        {...propsAndMethods}
                      />
                    ) : null,
                )
            : group && group.length > 0 && <SideAppGroup key={index} type={type} items={group} {...propsAndMethods} />;
        })}
      </Fragment>
    );
  };

  return (
    <Fragment>
      <div className="inputWrap">
        <input
          ref={inputRef}
          type="text"
          // name 供浏览器识别字段（缺了 DevTools 报 "A form field element should have an
          // id or name attribute"）；autoComplete="off" 必须同时加——此前没有 name，
          // 浏览器从没存过历史值，只补 name 会开始弹自动填充下拉框盖住搜索结果。
          name="appSearch"
          autoComplete="off"
          value={value}
          placeholder={_l('搜索应用名称')}
          onChange={e => {
            const nextVal = e.target.value;
            setValue(nextVal);
          }}
        />
      </div>

      <div className="flexRow cooperateWrap">
        {NATIVE_MODULES.filter(
          item =>
            !(
              (item.id === 'hr' && !md.global.Account.hrVisible) ||
              md.global.SysSettings.forbidSuites.indexOf(String(item.key)) > -1
            ),
        ).map(item => (
          <div
            key={item.id}
            className="cooperateItem flex"
            onClick={() => {
              item.id === 'hr' ? window.open(item.href) : navigateTo(item.href);
            }}
          >
            <Icon icon={item.icon} className="Font20" style={{ color: item.color }} />
            {/* 【用 secondary 不是 tertiary】这是「动态/任务/日程/文件」这几个
                可点击的导航入口，不是「弱化说明」。
                --color-text-tertiary 对白底只有 2.68:1，**任何字号都不达 WCAG**
                （正文要 4.5、大字要 3，它两个都够不着）；secondary 是 4.61，达标。
                档位注释写得很清楚：tertiary 是「表格次要列、占位性提示」，
                导航入口不属于那一类。 */}
            <div className="textSecondary mTop5">{item.text}</div>
          </div>
        ))}
      </div>

      <div className="foldAllWrap" onClick={() => onExpandCollapse()}>
        {expandKeys.length === 0 ? _l('全部展开') : _l('全部收起')}
      </div>

      {loading && posX !== 0 ? (
        <Skeleton active widths={['60%', '30%', '40%', '60%', '30%', '40%', '60%', '30%', '40%']} />
      ) : (
        <div style={{ height: '100%', overflowY: 'auto' }}>{renderAppGroups()}</div>
      )}
    </Fragment>
  );
}
