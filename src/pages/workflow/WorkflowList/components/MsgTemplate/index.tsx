import { Component } from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { func } from 'prop-types';
import { Checkbox, Dialog, Icon, ScrollView } from 'ming-ui';
import EmptyStatus from '../../components/Empty';
import './index.less';

interface MessageTemplate extends Record<string, ApiPayload> {
  id: string;
  status?: number | undefined;
}

type TemplateSort = { isAsc: boolean | undefined; sortId: string | undefined; pageIndex: number };

export default class MsgTemplate extends Component<any, any> {
  declare state: Readonly<{ data: MessageTemplate[] } & Record<string, ApiPayload>>;

  private requestId = 0;
  private pending: number | undefined;
  private readonly deletedTemplateIds = new Set<string>();
  private unmounted = false;

  static override propTypes = {
    closeLayer: func,
  };
  static defaultProps = {
    closeLayer: () => {},
  };
  constructor(props: MsgTemplate['props']) {
    super(props);
    this.state = {
      messageTemplateIds: [],
      data: [],
      pageIndex: 1,
      pageSize: 20,
      haveMoreData: true,
    };
  }
  override componentDidMount() {
    this.unmounted = false;
    this.getData();
  }

  override componentWillUnmount() {
    this.unmounted = true;
    this.requestId++;
  }

  getData = (sort?: TemplateSort) => {
    const { companyId, api } = this.props;
    const { data, pageSize, haveMoreData } = this.state;
    if (!sort && (!haveMoreData || this.pending === this.requestId)) return;

    const requestId = ++this.requestId;
    this.pending = requestId;
    const { pageIndex, isAsc, sortId } = sort ?? this.state;
    if (sort) this.setState({ ...sort, haveMoreData: true });

    const finish = () => {
      if (requestId === this.requestId) this.pending = undefined;
    };
    api({ companyId, pageIndex, pageSize, isAsc, sortId })
      .then((res: ApiPayload) => {
        if (requestId !== this.requestId) return;
        this.setState(
          {
            data: (pageIndex === 1 ? (res as MessageTemplate[]) : data.concat(res)).filter(
              item => !this.deletedTemplateIds.has(item.id),
            ),
            pageIndex: pageIndex + 1,
            haveMoreData: res.length >= pageSize,
          },
          finish,
        );
      })
      .catch(finish);
  };

  handleScroll = () => {
    this.getData();
  };

  handleSorter = (params: TemplateSort) => {
    this.getData(params);
  };

  handleDelete = (messageTemplateIds: string[]) => {
    const { deleteSMSTemplate } = this.props;
    const onFailure = () => {
      if (!this.unmounted) alert(_l('删除失败'), 2);
    };
    deleteSMSTemplate({ messageTemplateIds }).then((res: boolean) => {
      if (this.unmounted) return;
      if (!res) {
        onFailure();
        return;
      }
      const deletedIds = new Set(messageTemplateIds);
      deletedIds.forEach(id => this.deletedTemplateIds.add(id));
      this.setState(({ data }: MsgTemplate['state']) => ({ data: data.filter(item => !deletedIds.has(item.id)) }));
      alert(_l('删除成功'));
    }, onFailure);
  };

  delTemplate = () => {
    const _this = this;
    const { messageTemplateIds = [] } = this.state;
    Dialog.confirm({
      width: 550,
      title: _l('您确认删除模板?'),
      description: (
        <span className="textPrimary">
          {_l('删除后，工作流中新添加的短信节点将不能在选到此模板，之前已使用此模板的节点不受影响')}
        </span>
      ),
      onOk: () => {
        _this.handleDelete(messageTemplateIds);
        this.setState({ messageTemplateIds: [] });
      },
    });
  };
  override render() {
    const { closeLayer } = this.props;
    let { messageTemplateIds = [], isAsc, data } = this.state;
    return (
      <div className="workflowMsgTemplateDialogWrap">
        <Dialog
          title={
            <div className="flexRow templateTitle">
              <div>{_l('短信模版')}</div>
              {!_.isEmpty(messageTemplateIds) && (
                <div className="actBox Font13">
                  <span className="mRight10">{_l('已选择%0个模板', messageTemplateIds.length)}</span>
                  <span className="del Hand" onClick={this.delTemplate}>
                    {_l('删除')}
                  </span>
                </div>
              )}
            </div>
          }
          className="workflowMsgTemplateDialog"
          visible
          footer={null}
          onCancel={closeLayer}
        >
          {data.length ? (
            <ul>
              <li className="header">
                <div className="content flex">{_l('短信内容')}</div>
                <div className="type">{_l('类型')}</div>
                <div
                  className={cx('msgTemplateCreateTime', { theneColor: !_.isUndefined(isAsc) })}
                  onClick={() => {
                    let val = _.isUndefined(isAsc) ? true : isAsc === true ? false : undefined;
                    this.setState({ isAsc: val }, () => {
                      this.handleSorter({
                        isAsc: val,
                        sortId: _.isUndefined(val) ? undefined : 'createDate',
                        pageIndex: 1,
                      });
                    });
                  }}
                >
                  {_l('创建时间')}
                  {(isAsc === true || isAsc === false) && (
                    <Icon icon={isAsc ? 'score-up' : 'score-down'} className="textSecondary" />
                  )}
                </div>
              </li>
              <ScrollView className="workflowMsgTemplateScrollView" onScrollEnd={this.handleScroll}>
                {data.map((template, index: number) => {
                  const { companySignature, messageContent, createDate, type } = template;
                  return (
                    <li key={index} className="templates">
                      <Checkbox
                        disabled={template.status === 0}
                        checked={_.includes(messageTemplateIds, template.id)}
                        onClick={(checked: boolean) => {
                          let copyCheckedIds = [...messageTemplateIds];

                          if (!checked) {
                            copyCheckedIds.push(template.id);
                          } else {
                            copyCheckedIds = copyCheckedIds.filter(item => item !== template.id);
                          }

                          this.setState({ messageTemplateIds: copyCheckedIds });
                        }}
                      />
                      <div className="content flex">
                        [{companySignature}] {messageContent}
                      </div>
                      <div className="type">
                        {type === 2 ? _l('营销推广') : type === 3 ? _l('金融交易') : _l('行业通知')}
                      </div>
                      <div className="msgTemplateCreateTime">{createDate}</div>
                    </li>
                  );
                })}
              </ScrollView>
            </ul>
          ) : (
            <EmptyStatus icon="forum" explain={_l('还没有短信模版')} className="workflowMsgTemplateEmpty">
              <div className="moreTips textSecondary mTop12">{_l('短信模版可在编辑短信节点时创建')}</div>
            </EmptyStatus>
          )}
        </Dialog>
      </div>
    );
  }
}
