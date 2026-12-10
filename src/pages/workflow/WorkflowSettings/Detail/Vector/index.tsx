import { Component, Fragment } from 'react';
import { shallowEqual } from 'react-redux';
import _ from 'lodash';
import { LoadDiv, ScrollView } from 'ming-ui';
import flowNode from '../../../api/flowNode';
import { DetailFooter, DetailHeader, VectorKnowledge } from '../components';

interface VectorProps {
  selectNodeId: string;
  selectNodeName: string;
  haveChange: (changed: boolean) => void;
  processId: string;
  selectNodeType: number;
  updateNodeData: (data: ApiPayload) => void;
  closeDetail: () => void;
  instanceId?: string;
}

interface VectorState {
  data: ApiPayload;
  saveRequest: boolean;
}

export default class Vector extends Component<any, any> {
  declare props: Readonly<VectorProps> & Record<string, unknown>;
  declare state: Readonly<VectorState>;
  declare cacheResult: Awaited<ReturnType<typeof flowNode.getNodeDetail>>;
  private detailRequestId = 0;

  constructor(props: VectorProps) {
    super(props);
    this.state = {
      data: {},
      saveRequest: false,
    };
  }

  override componentDidMount() {
    this.getNodeDetail(this.props);
  }

  override componentWillUnmount() {
    this.detailRequestId++;
  }

  /**
   * 获取节点详情
   */

  override componentDidUpdate(prevProps: VectorProps) {
    if (!shallowEqual(prevProps, this.props)) {
      if (this.props.selectNodeId !== prevProps.selectNodeId) {
        this.getNodeDetail(this.props);
      }

      if (
        this.props.selectNodeName &&
        this.props.selectNodeName !== prevProps.selectNodeName &&
        this.props.selectNodeId === prevProps.selectNodeId &&
        !_.isEmpty(this.state.data)
      ) {
        this.updateSource({
          name: this.props.selectNodeName,
        });
      }
    }
  }

  /**
   * 获取节点详情
   */
  getNodeDetail(props: VectorProps) {
    const { processId, selectNodeId, selectNodeType, instanceId } = props;
    const requestId = ++this.detailRequestId;

    flowNode
      .getNodeDetail({ processId, nodeId: selectNodeId, flowNodeType: selectNodeType, instanceId })
      .then(result => {
        if (requestId !== this.detailRequestId) return;

        if (!result.searchMode) {
          result.searchMode = 'vector';
        }

        this.cacheResult = _.cloneDeep(result);
        this.setState({ data: result });
      });
  }

  /**
   * 更新data数据
   */
  updateSource = (obj: ApiPayload, callback = () => {}) => {
    this.props.haveChange(true);
    this.setState({ data: Object.assign({}, this.state.data, obj) }, callback);
  };

  /**
   * 保存
   */
  onSave = () => {
    const { data, saveRequest } = this.state;
    const { name, actionId, knowledgeIds, query, types, searchMode, topK, rrfK, minRelevance } = data;

    if (!knowledgeIds.length) {
      alert(_l('请选择知识库'), 2);
      return;
    }

    if (!query) {
      alert(_l('请输入检索内容'), 2);
      return;
    }

    if (saveRequest || _.isEqual(data, this.cacheResult)) {
      return;
    }

    flowNode
      .saveNode({
        processId: this.props.processId,
        nodeId: this.props.selectNodeId,
        flowNodeType: this.props.selectNodeType,
        actionId,
        name: name.trim(),
        knowledgeIds,
        query,
        types,
        searchMode,
        topK,
        rrfK,
        minRelevance,
      })
      .then(result => {
        this.props.updateNodeData(result);
        this.props.closeDetail();
      });

    this.setState({ saveRequest: true });
  };

  override render() {
    const { data } = this.state;

    if (_.isEmpty(data)) {
      return <LoadDiv className="mTop15" />;
    }

    return (
      <Fragment>
        <DetailHeader
          {...this.props}
          data={{ ...data }}
          icon="icon-a-knowledge_search"
          bg="BGDarkViolet"
          updateSource={this.updateSource}
        />
        <div className="flex overflowHidden">
          <ScrollView>
            <div className="workflowDetailBox">
              <VectorKnowledge {...this.props} data={data} updateSource={this.updateSource} />
            </div>
          </ScrollView>
        </div>
        <DetailFooter
          {...this.props}
          isCorrect={data.knowledgeIds.length && !_.isEqual(data, this.cacheResult)}
          onSave={this.onSave}
        />
      </Fragment>
    );
  }
}
