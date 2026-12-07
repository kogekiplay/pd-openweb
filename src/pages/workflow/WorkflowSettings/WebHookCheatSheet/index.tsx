import { Component } from 'react';
import JsonView from '@mingdaocom/json-view';
import { LoadDiv, ScrollView } from 'ming-ui';
import api from '../../api/flowNode';
import { isChartDarkMode, subscribeChartThemeChange } from 'src/common/theme/chartTheme';
import ErrorState from 'src/components/errorPage/errorState';
import { pathCompletion } from 'src/utils/common';
import './index.less';

interface WebHookProps {
  match: { params: { processId?: string; currentNodeId?: string; selectNodeId?: string } };
}

export default class WebHookCheatSheet extends Component<WebHookProps, any> {
  private unsubscribeChartTheme?: () => void;
  private requestId = 0;

  constructor(props: WebHookProps) {
    super(props);
    const { selectNodeId, processId } = props.match.params;
    this.state = {
      apiData: { data: {}, formatData: [] },
      loading: !!selectNodeId && !!processId,
      errorState: !selectNodeId || !processId,
      isDark: isChartDarkMode(),
    };
  }
  override componentDidMount() {
    this.unsubscribeChartTheme = subscribeChartThemeChange(() => {
      this.setState({ isDark: isChartDarkMode() });
    });
    const { processId, currentNodeId: nodeId, selectNodeId } = this.props.match.params;

    if (processId && selectNodeId) {
      const requestId = ++this.requestId;
      const showError = () => {
        if (requestId === this.requestId) this.setState({ errorState: true, loading: false });
      };
      api.getWebHookData({ selectNodeId, nodeId, processId }).then(apiData => {
        if (requestId !== this.requestId) return;
        if (!apiData?.app || !apiData.process || !Array.isArray(apiData.formatData)) {
          showError();
          return;
        }
        this.setState({ apiData, loading: false, errorState: false });
      }, showError);
    }
  }
  override componentWillUnmount() {
    ++this.requestId;
    this.unsubscribeChartTheme?.();
  }
  goIndex = () => {
    location.href = pathCompletion('/');
  };
  override render() {
    const { apiData, loading, errorState, isDark } = this.state;
    if (errorState) return <ErrorState text={_l('参数错误')} />;
    if (loading) return <LoadDiv />;
    const { app, process, data, formatData } = apiData;
    return (
      <div className="c-workflowWebHookCheatSheet">
        <header onClick={this.goIndex} />
        <div className="detail">
          <div className="header">
            <div className="title Font22">{_l('触发Webhook')}</div>
            <div className="source">
              <div className="flow Font15 textSecondary">{_l('流程: %0', process.name)}</div>
              <div className="sheet Font15 textSecondary">{_l('工作表: %0', app.name)}</div>
            </div>
          </div>
          <ScrollView style={{ height: 750 }}>
            <div className="content">
              <div className="title Font17">{_l('字段对照表')}</div>
              <div className="explain">{_l('将向对应的HTTP地址，以POST方式发送JSON格式数据')}</div>
              <ul>
                <li className="header Font14">
                  <div className="item">{_l('字段名称')}</div>
                  <div className="item">{_l('数据类型')}</div>
                  <div className="item">{_l('API Code')}</div>
                </li>
                {formatData.map((item: { name: string; type: string; code: string }, key: number) => {
                  const { name, type, code } = item;
                  return (
                    <li key={key} className={type}>
                      <div className="item">{name}</div>
                      <div className="item">{type}</div>
                      <div className="item">{code}</div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="jsonExample">
              <JsonView theme={isDark ? 'dark' : 'transparent'} data={data} />
            </div>
          </ScrollView>
        </div>
      </div>
    );
  }
}
