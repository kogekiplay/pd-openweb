import React from 'react';
import styled from 'styled-components';
import { Dialog, Icon } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import packageVersionAjax from 'src/pages/workflow/api/packageVersion';
import APIWrap from 'src/pages/integration/apiIntegration/APIWrap/index.jsx';
import { navigateTo } from 'src/router/navigateTo';

const Wrap = styled.div`
  .apiCont {
    width: 100% !important;
    box-shadow: none !important;
    .tabCon {
      text-align: center;
    }
  }
`;
interface IntegrationApiProps {
  match?: { params?: { apiId?: string | undefined } | undefined } | undefined;
  [key: string]: unknown;
}

export default class IntegrationApi extends React.Component<IntegrationApiProps, any> {
  constructor(props: IntegrationApiProps) {
    super(props);
  }

  override componentDidMount() {
    $('html').addClass('integrationApi');
  }

  override componentWillUnmount() {
    $('html').removeClass('integrationApi');
  }

  override render() {
    const { match = {} } = this.props;
    const { params = {} } = match;
    const { apiId } = params;

    /**
     * 删除api
     */
    const onDel = async (item: { id: string; name: string }) => {
      const cite = await packageVersionAjax.getApiRelationList(
        {
          id: item.id,
          isPublic: true,
        },
        { isIntegration: true },
      );
      Dialog.confirm({
        title: (
          <span className="Red">
            {cite.length > 0 ? <Icon type="warning" className="mRight8" /> : ''}
            {_l('删除“%0”', item.name)}
          </span>
        ),
        description: (
          <div>
            {cite.length > 0 ? (
              <React.Fragment>
                <span className="Font14 Bold textPrimary">{_l('注意：当前API正在被组织内引用')}</span>
                <p className="textSecondary Font14 mTop8">{_l('请务必确认引用位置不再需要此API，再执行此操作')}</p>
              </React.Fragment>
            ) : (
              _l('API 删除后将不可恢复，确认删除吗？')
            )}
          </div>
        ),
        buttonType: 'danger',
        onOk: () => {
          packageVersionAjax.deleteApi({ id: item.id }, { isIntegration: true }).then(res => {
            if (res) {
              alert(_l('删除成功'));
              navigateTo('/integration');
            }
          });
        },
      });
    };

    return (
      <Wrap className="Con">
        <DocumentTitle title={_l('集成')} />
        <APIWrap
          {...this.props}
          data={{}}
          connectInfo={null}
          onChange={null}
          listId={apiId}
          className="apiCont"
          forPage
          onDel={(data: Parameters<typeof onDel>[0]) => onDel(data)}
        />
      </Wrap>
    );
  }
}
