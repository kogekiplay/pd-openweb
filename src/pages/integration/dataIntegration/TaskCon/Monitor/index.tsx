import { useEffect, useRef, useState } from 'react';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';
import moment from 'moment';
import styled from 'styled-components';
import { Dialog, Dropdown, Icon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { isChartDarkMode, resolveChartThemeTokens, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import { PLATFORM_PRIMARY } from 'src/common/theme/palette';
import { MONITOR_MINT_HEX } from 'src/pages/workflow/WorkflowList/components/WorkflowMonitor/HistoryChart';
import LogAjax from 'src/pages/integration/api/log.js';
import MonitorAjax from 'src/pages/integration/api/monitor.js';
import copy from 'src/utils/copyToClipboard';

const Wrap = styled.div`
  flex: 1;
  overflow: auto;
`;
const Con = styled.div`
  width: 800px;
  margin: 22px auto;
  background: var(--color-background-primary);
  padding: var(--space-8) var(--space-6);
  border-radius: var(--radius-sm);
`;
const WrapCon = styled.div`
  .pTop80 {
    padding-top: 80px;
  }
  .pBottom140 {
    padding-bottom: 140px;
  }
  .line {
    margin: var(--space-8) 0;
    width: 100%;
    border-top: 1px solid var(--color-border-secondary);
  }
  .timeNum {
    justify-content: space-between;
    li {
      width: 224px;
      height: 120px;
      background: var(--color-background-tertiary);
      border-radius: var(--radius-sm);
      text-align: center;
      .des {
        font-weight: 600;
        color: var(--color-text-secondary);
        padding-top: 18px;
      }
      .txt {
        font-size: 32px;
        font-weight: 400;
        color: var(--color-text-title);
      }
      .txtTime {
        font-size: var(--font-xs);
        font-weight: 400;
      }
    }
  }
  .timeDrop {
    width: 224px;
  }
  .tableCon {
    width: 100%;
    height: 207px;
    .chartBox {
      height: 207px;
    }
    .g2-tooltip {
      background-color: var(--color-background-card) !important;
      color: var(--color-text-primary) !important;
      border: 1px solid var(--color-border-secondary) !important;
      box-shadow: var(--shadow-sm) !important;
    }
  }
  .listTable {
    .trCon {
      border-bottom: 1px solid var(--color-border-secondary);
      font-weight: 400;
      color: var(--color-text-secondary);
      &.isErr {
        color: var(--color-error-text);
      }
      &.isGreen {
        color: var(--color-success-text);
      }
      .item {
        flex-shrink: 0;
        padding: var(--space-2) 6px;
        &.width100 {
          width: 100px;
        }
      }
    }
    .flex2 {
      flex: 2;
    }
  }
  .pageCon {
    .pre,
    .next {
      display: inline-block;
      margin: 0 var(--space-8);
      cursor: pointer;
      color: var(--color-text-title);
      &.disable {
        cursor: not-allowed;
        color: var(--color-text-tertiary);
      }
    }
  }
`;

const readCssVar = (name: string) =>
  typeof window !== 'undefined' && typeof getComputedStyle === 'function'
    ? getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    : '';

function Monitor(props: any) {
  const g2plotComponent = useRef<{ value?: typeof import('@antv/g2plot') | null }>({});
  const lineChartRef = useRef<import('@antv/g2plot').Line | null>(null);
  const mounted = useRef(false);
  const [isDark, setIsDark] = useState(() => isChartDarkMode());
  const [themeTick, setThemeTick] = useState(0);
  const { currentProjectId: projectId } = props;
  const [
    {
      showDate,
      pageSize,
      pageIndex,
      list,
      runningTime,
      readRecord,
      writeRecord,
      totalPages,
      history,
      jobId,
      errorDetail,
      showErr,
      g2plotLoaded,
    },
    setState,
  ] = useSetState({
    keywords: '',
    showDate: 1, // 最近1小时
    pageIndex: 0,
    pageSize: 10,
    loading: true,
    jobId: props.jobId,
    taskId: props.taskId,
    list: [] as { createTime: string | number; ip?: string; operator?: string; center?: string; errorDetail?: string }[],
    runningTime: 0,
    readRecord: 0,
    writeRecord: 0,
    totalPages: 0,
    history: [] as any[],
    errorDetail: '',
    showErr: false,
    g2plotLoaded: false,
  });
  const chantRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mounted.current = true;
    getG2plotComponent();
    return () => {
      mounted.current = false;
      g2plotComponent.current.value = null;
      destroyChart();
    };
  }, []);

  useEffect(() => {
    if (!jobId) return;

    getInfo();
    getHistory();
  }, [jobId]);

  useEffect(
    () =>
      subscribeChartThemeChange(() => {
        setIsDark(isChartDarkMode());
        setThemeTick(n => n + 1);
      }),
    [],
  );

  useEffect(() => {
    chantRef.current && g2plotLoaded && renderChart(history);
  }, [g2plotLoaded, history, isDark, themeTick]);

  useEffect(() => {
    jobId && getLog();
  }, [jobId, pageIndex]);

  const destroyChart = () => {
    if (!lineChartRef.current) return;

    try {
      lineChartRef.current.destroy();
    } catch (err) {
      console.error(err);
    } finally {
      lineChartRef.current = null;
    }
  };

  const getG2plotComponent = () => {
    import('@antv/g2plot').then(data => {
      if (!mounted.current) return;

      g2plotComponent.current.value = data;
      setState({ g2plotLoaded: true });
    });
  };

  //获取单个同步任务的统计信息
  const getInfo = async () => {
    //运行时长
    const runningDt = await MonitorAjax.getRunTime({
      jobId: jobId,
    });
    const dayTotalDt = await MonitorAjax.getTasksTotal({
      jobIds: [jobId],
    });
    const tasksTotal = _.get(dayTotalDt, ['tasksTotal', jobId]) || {};

    if (!mounted.current) return;

    setState({
      loading: false,
      runningTime: runningDt.runningTime,
      readRecord: _.get(tasksTotal, 'readTotal'),
      writeRecord: _.get(tasksTotal, 'writeTotal'),
    });
  };

  //获取同步任务历史流量数据
  const getHistory = (showDate = 1) => {
    MonitorAjax.getHistoricalData({
      jobId: jobId,
      dataType: showDate, //1 是代表当前小时  2 是代表对应今天
    }).then(res => {
      let initChartData: any[] = [];
      _.mapKeys(res.historicalData.readHistoricalData, (value, key) => {
        let date = moment(Number(key)).format('YYYY-MM-DD HH:mm');
        initChartData.push(
          { category: _l('读取'), date, value },
          {
            category: _l('写入'),
            date,
            value: res.historicalData.writeHistoricalData[key],
          },
        );
      });
      if (!mounted.current) return;

      setState({
        history: initChartData,
      });
    });
  };

  //获取同步任务日志列表
  const getLog = () => {
    LogAjax.getLog({
      jobId: jobId,
      projectId,
      pageNo: pageIndex,
      pageSize: pageSize,
    }).then(res => {
      const { pageLogs = {} } = res;
      const { content = [], totalPages } = pageLogs;

      if (!mounted.current) return;

      setState({
        totalPages,
        list: content,
      });
    });
  };

  const dateArr = [
    { text: _l('最近1小时'), value: 1 },
    { text: _l('最近1天'), value: 2 },
    { text: _l('最近1个月'), value: 3 },
    { text: _l('最近6个月'), value: 4 },
  ];
  const renderChart = (initChartData: any[] = []) => {
    if (!mounted.current || !chantRef.current || !g2plotComponent.current.value) return;

    const { Line } = g2plotComponent.current.value;
    destroyChart();
    const chartTheme = resolveChartThemeTokens({ isDark });
    const labelFill = chartTheme.axisLabelColor;
    const axisLineStroke = chartTheme.gridLineColor;
    const tickLineFill = chartTheme.gridLineColor;
    const gridLineStroke = chartTheme.gridLineColor;
    const primaryColor = readCssVar('--color-primary') || PLATFORM_PRIMARY;
    lineChartRef.current = new Line(chantRef.current, {
      data: initChartData,
      xField: 'date',
      yField: 'value',
      seriesField: 'category',
      smooth: true,
      theme: chartTheme.plotTheme,
      color: [MONITOR_MINT_HEX, primaryColor],
      xAxis: {
        label: {
          style: {
            fill: labelFill,
            opacity: 1,
          },
          formatter: (date: any) => moment(date).format(3 === showDate ? 'MM-DD' : 4 === showDate ? 'YYYY-MM' : 'HH:mm'),
        },
        line: {
          style: {
            stroke: axisLineStroke,
            opacity: 1,
            lineWidth: 0.5,
          },
        },
        tickLine: {
          style: {
            fill: tickLineFill,
            stroke: tickLineFill,
            opacity: 1,
          },
        },
      },
      yAxis: {
        label: {
          type: 'inner',
          offsetY: -3,
          // 数值格式化为千分位
          formatter: (v: any) => `${v}`.replace(/\d{1,3}(?=(\d{3})+$)/g, s => `${s},`),
          style: {
            fill: labelFill,
            opacity: 1,
          },
        } as { type: string; offsetY: number; formatter: (value: any) => string; style: { fill: string; opacity: number } },
        grid: {
          line: {
            style: {
              stroke: gridLineStroke,
              lineWidth: 0.5,
            },
          },
        },
      },
      legend: {
        position: 'bottom',
        offsetY: 10,
        itemName: {
          style: { fill: labelFill },
        },
      },
      tooltip: {
        fields: ['category', 'value'],
        formatter: (datum: any) => {
          return { name: datum.category, value: datum.value };
        },
        showTitle: true,
        title: (v: any) => `${moment(v).format([3, 4].includes(showDate) ? 'MMMDo' : 'MMMDo HH:mm')}`,
        showContent: true,
        domStyles: {
          ...chartTheme.tooltipDomStyles,
          'g2-tooltip-list-item': { ...chartTheme.tooltipDomStyles['g2-tooltip-list-item'], textAlign: 'left' },
        },
      },
    });
    lineChartRef.current!.render();
  };

  return (
    <Wrap className="">
      <Con className="integrationMonitorWrap">
        <WrapCon>
          <div className="title Bold Font16">{_l('实时')}</div>
          <ul className="timeNum flexRow mTop24">
            <li>
              <div className="des">{_l('累计运行时长')}</div>
              <div className="txt">{_l('%0天', Math.floor(runningTime / 86400000))}</div>
              <div className="txtTime textTertiary">
                {_l(
                  '%0小时%1分钟',
                  Math.floor((runningTime % 86400000) / 3600000),
                  Math.floor(((runningTime % 86400000) % 3600000) / 60000),
                )}
              </div>
            </li>
            <li>
              <div className="des">{_l('累计读取记录数')}</div>
              <div className="txt">{_l('%0行', readRecord)}</div>
            </li>
            <li>
              <div className="des">{_l('累计写入记录数')}</div>
              <div className="txt">{_l('%0行', writeRecord)}</div>
            </li>
          </ul>
          <div className="line"></div>
          <div className="title flexRow">
            <span className="flex Bold Font16">
              {_l('历史')}
              <Tooltip title={_l('仅保留最近6个月的读写历史')}>
                <Icon className="mLeft5 textDisabled" type="info" />
              </Tooltip>
            </span>
            <Dropdown
              className="timeDrop mLeft20"
              menuStyle={{ width: '100%' }}
              data={dateArr}
              value={showDate}
              border
              onChange={value => {
                setState({ showDate: value! });
                getHistory(value);
              }}
            />
          </div>
          <div className="tableCon mTop24">
            <div className="chartBox" ref={chantRef} />
          </div>
          <div className="line"></div>
          <div className="title Bold Font16">
            {_l('日志')}
            <Tooltip title={_l('仅保留最近6个月的日志')}>
              <Icon className="mLeft5 textDisabled" type="info" />
            </Tooltip>
          </div>
          <div className="listTable">
            <div className="header trCon flexRow alignItemsCenter mTop16">
              <div className="item flex">{_l('时间')}</div>
              <div className="item flex">{_l('操作人/来源')}</div>
              <div className="item flex2">{_l('内容')}</div>
              <div className="item width100"></div>
            </div>
            {list.length <= 0 && (
              <div className="TxtCenter pTop80 pBottom140 Font17 textTertiary">{_l('暂无相关数据')}</div>
            )}
            {list.map((o, index) => {
              return (
                <div key={index} className={cx('trCon flexRow alignItemsCenter')}>
                  <div className="item flex">{moment(Number(o.createTime)).format('YYYY-MM-DD HH:mm')}</div>
                  <div className="item flex">{!o.ip ? o.operator : `${o.operator}（${o.ip}）`}</div>
                  <div className="item flex2 WordBreak">{o.center}</div>
                  <div
                    className={cx('item width100 colorPrimary', { Hand: !!o.errorDetail })}
                    onClick={() => {
                      if (!o.errorDetail) {
                        return;
                      }

                      setState({
                        showErr: true,
                        errorDetail: o.errorDetail,
                      });
                    }}
                  >
                    {!!o.errorDetail && _l('查看')}
                  </div>
                </div>
              );
            })}
            <div className="pageCon TxtCenter mTop24">
              <span
                className={cx('pre', { disable: pageIndex <= 0 })}
                onClick={() => {
                  if (pageIndex <= 0) {
                    return;
                  }

                  setState({
                    pageIndex: pageIndex - 1,
                  });
                }}
              >
                {_l('上一页')}
              </span>
              {pageIndex + 1}
              <span
                className={cx('next', {
                  disable: pageIndex + 1 >= totalPages,
                  // count / pageSize
                })}
                onClick={() => {
                  if (
                    pageIndex + 1 >=
                    totalPages //count / pageSize
                  ) {
                    return;
                  }

                  setState({
                    pageIndex: pageIndex + 1,
                  });
                }}
              >
                {_l('下一页')}
              </span>
            </div>
          </div>
          {showErr && (
            <Dialog
              visible
              title={
                <span>
                  {_l('报错信息')}
                  <Icon
                    type="copy"
                    className="textTertiary Font18 Hand mLeft10 hoverColorPrimary"
                    onClick={() => {
                      copy(errorDetail);
                      alert(_l('复制成功'));
                    }}
                  />
                </span>
              }
              width={680}
              className="connectorErrorDialog"
              showCancel={false}
              okText={_l('关闭')}
              onOk={() => {
                setState({ showErr: false });
              }}
              onCancel={() => {
                setState({ showErr: false });
              }}
            >
              {!!errorDetail && <div className="errorInfo">{errorDetail}</div>}
            </Dialog>
          )}
        </WrapCon>
      </Con>
    </Wrap>
  );
}

export default Monitor;
