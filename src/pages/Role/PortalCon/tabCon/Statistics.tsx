import { useEffect, useRef, useState } from 'react';
import type { Line as LinePlot, LineOptions } from '@antv/g2plot';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import cx from 'classnames';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog, Dropdown } from 'ming-ui';
import externalPortalAjax from 'src/api/externalPortal';
import { isChartDarkMode, resolveChartThemeTokens, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import LoginInfoDialog from 'src/pages/Role/PortalCon/components/LoginInfo';
import type { RootState } from 'src/redux/types';
import * as actions from '../redux/actions';

const Wrap = styled.div`
  padding: var(--space-4) var(--space-8) 40px;
  .timeTypeDrop {
    width: 180px;
    height: 36px;
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-sm);
    .ming.Menu.List {
      top: 36px !important;
    }
    .Dropdown--input {
      display: flex;
      line-height: 36px;
      padding: 0 10px !important;
      .value {
        flex: 1;
      }
      i {
        &::before {
          line-height: 36px;
        }
      }
    }
  }
  .loginConsole {
    height: 32px;
    background: var(--color-primary-solid);
    border-radius: var(--radius-sm);
    line-height: 32px;
    color: var(--color-on-primary);
    font-size: var(--font-sm);
    float: right;
    padding: 0 15px;
    &:hover {
      background: var(--color-primary-solid);
    }
  }
  .registerLine,
  .loginLine {
    height: 300px;
    margin-top: var(--space-6);
  }
`;
let g2plotComponent: typeof import('@antv/g2plot') | null = null;
const TIME = [
  {
    value: 0,
    text: _l('最近 7 天'),
  },
  {
    value: 1,
    text: _l('最近一个月'),
  },
  {
    value: 2,
    text: _l('最近一季度'),
  },
  {
    value: 3,
    text: _l('最近半年'),
  },
  {
    value: 4,
    text: _l('最近一年'),
  },
]; //颗粒度：最近7天、最近一个月、最近一季度、最近半年、最近一年
let LineChartRegisterEl: LinePlot | null = null;
let LineChartLoginEl: LinePlot | null = null;

function Statistics(props: {
  appId?: string | undefined;
  timeType?: number | undefined;
  portal?: RootState['portal'];
  handleChangePage?: (handler: () => void) => void;
  getControls?: (appId: string, projectId: string) => void;
  getPortalRoleList?: (appId: string) => void;
}) {
  const { appId } = props;
  const [show, setShow] = useState(false);
  const [timeType, setTimeType] = useState(props.timeType || 0); //时间段
  const [dataRegister, setData] = useState<{ date: string; value: number }[]>([]); //注册量
  //访问量
  const [dataVisits, setDataLogin] = useState<{ date: string; value: number }[]>([]);
  const [g2plotReady, setG2plotReady] = useState(Boolean(g2plotComponent));
  const [themeVersion, setThemeVersion] = useState(0);
  const registerEl = useRef<HTMLDivElement | null>(null);
  const loginEl = useRef<HTMLDivElement | null>(null);
  const getPlotOptions = (): Omit<LineOptions, 'data'> => {
    const chartTheme = resolveChartThemeTokens({ isDark: isChartDarkMode() });
    return {
      xField: 'date',
      yField: 'value',
      theme: chartTheme.plotTheme,
      label: { offsetY: 5, position: 'top' },
      tooltip: {
        fields: ['date', 'value'],
        formatter: datum => {
          return { name: datum['date'], value: datum['value'] };
        },
        showTitle: true,
        title: v => `${moment().format('MM月DD日')}   ${v}`,
        showContent: true,
        domStyles: {
          ...chartTheme.tooltipDomStyles,
          'g2-tooltip-list-item': {
            ...chartTheme.tooltipDomStyles['g2-tooltip-list-item'],
            textAlign: 'left',
          },
        },
      },
      interactions: [{ type: 'marker-active' }],
    };
  };
  useEffect(() => {
    let active = true;
    import('@antv/g2plot').then(data => {
      g2plotComponent = data;
      if (active) setG2plotReady(true);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => subscribeChartThemeChange(() => setThemeVersion(version => version + 1)), []);
  useEffect(() => {
    //查看量
    externalPortalAjax
      .dateHistogram({
        appId,
        type: timeType, //0 = 最近7天，1 = 最近一个月，2=最近一个季度，3=最近半年，4=最近一年
      })
      .then((res = {}) => {
        const { visitsData = {}, registerData = {} } = res;
        let dataVisits = [];

        for (var key in visitsData) {
          dataVisits.push({
            date: key,
            value: visitsData[key],
          });
        }

        dataVisits = dataVisits.sort((a, b) => {
          return a.date > b.date ? 1 : -1;
        });
        setData(dataVisits);
        let dataRegister = [];

        for (let key in registerData) {
          dataRegister.push({
            date: key,
            value: registerData[key],
          });
        }

        dataRegister = dataRegister.sort((a, b) => {
          return a.date > b.date ? 1 : -1;
        });
        setDataLogin(dataRegister);
      });
  }, [timeType]);
  useEffect(() => {
    const $iframe = loginEl.current;
    if (!$iframe) return undefined;
    LineChartLoginEl && LineChartLoginEl.destroy();
    LineChartLoginEl = null;
    if (!g2plotComponent) {
      return undefined;
    }

    const { Line } = g2plotComponent;
    LineChartLoginEl = new Line($iframe, {
      ...getPlotOptions(),
      data: dataRegister,
    });
    LineChartLoginEl.render();
    return () => {
      LineChartLoginEl && LineChartLoginEl.destroy();
      LineChartLoginEl = null;
    };
  }, [timeType, dataRegister, g2plotReady, themeVersion]);

  useEffect(() => {
    const $iframe = registerEl.current;
    if (!$iframe) return undefined;
    LineChartRegisterEl && LineChartRegisterEl.destroy();
    LineChartRegisterEl = null;
    if (!g2plotComponent) {
      return undefined;
    }

    const { Line } = g2plotComponent;
    LineChartRegisterEl = new Line($iframe, {
      ...getPlotOptions(),
      data: dataVisits,
    });
    LineChartRegisterEl.render();
    return () => {
      LineChartRegisterEl && LineChartRegisterEl.destroy();
      LineChartRegisterEl = null;
    };
  }, [timeType, dataVisits, g2plotReady, themeVersion]);

  return (
    <Wrap>
      <div>
        <span className="textSecondary LineHeight36">{_l('周期')}</span>
        <Dropdown
          data={TIME}
          value={timeType}
          className={cx('flex InlineBlock timeTypeDrop mLeft16')}
          onChange={newValue => {
            setTimeType(newValue!);
          }}
        />
      </div>
      <h6 className="mTop28 Font17">{_l('用户注册量')}</h6>
      <div className={'flex registerLine'} ref={registerEl}></div>
      <h6 className="mTop80 Font17">
        {_l('用户访问量')}
        <span
          className="loginConsole Hand Bold"
          onClick={() => {
            setShow(true);
          }}
        >
          {_l('日志')}
        </span>
      </h6>
      <div className={'flex loginLine'} ref={loginEl}></div>
      {show && (
        <Dialog
          className="loginInfo"
          width="1000"
          visible={show}
          title={_l('日志')}
          footer={null}
          onCancel={() => {
            setShow(false);
          }}
        >
          <LoginInfoDialog appId={appId!} />
        </Dialog>
      )}
    </Wrap>
  );
}

const mapStateToProps = (state: RootState) => ({
  portal: state.portal,
});
const mapDispatchToProps = (dispatch: import('src/redux/types').AppDispatch) => bindActionCreators(actions, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(Statistics);
