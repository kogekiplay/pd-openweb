import React, { useEffect } from 'react';
import { useSetState } from 'react-use';
import styled from 'styled-components';
import { Icon, LoadDiv } from 'ming-ui';
import AuthParam from 'src/pages/integration/components/AuthParam';
import ConnectAuth from 'src/pages/integration/components/ConnectAuth';
import ConnectItem from 'src/pages/integration/components/ConnectItem';
import ConnectParam from 'src/pages/integration/components/ConnectParam';
import EditIntro from 'src/pages/integration/components/EditDes';
import { getNodeList } from '../util';

const Wrap = styled.div`
  .descContainer {
    width: 880px;
    margin: var(--space-6) auto 0;
    border-radius: var(--radius-lg);
    background: var(--color-background-primary);
    .mdEditorHeader {
    }
    .appIntroHeader {
      box-sizing: border-box;
      height: 55px;
      display: flex;
      justify-content: space-between;
      padding: var(--space-4) var(--space-6);
      border-bottom: 1px solid var(--color-border-secondary);
      .caption {
        font-size: 17px;
        font-weight: bold;
        color: var(--color-text-title);
      }
      .editAppIntro {
        cursor: pointer;
        color: var(--color-text-secondary);
        margin-right: var(--space-2);
        span {
          margin-left: 5px;
        }
      }
    }
    .mdEditor {
      position: relative;
      width: 100%;
      .editorNull {
        padding: 0 var(--space-6);
        color: var(--color-text-placeholder);
        border: 1px solid var(--color-border-secondary);
        border-radius: 0 0 var(--radius-lg) var(--radius-lg);
      }
      .editorContent {
        overflow: hidden !important;
        .ck-content {
          padding: var(--space-3) var(--space-6);
          box-sizing: border-box;
          border-radius: 0 0 var(--radius-lg) var(--radius-lg) !important;
        }
        .ck-editor {
          min-height: 100%;
          height: 100%;
          box-sizing: border-box;
        }
        .ck-editor__main {
          box-sizing: border-box;
          overflow: auto;
        }
        .ck-focused {
          background: var(--color-background-primary) !important;
          border: 1px solid var(--color-primary) !important;
          border-radius: 0 0 var(--radius-lg) var(--radius-lg) !important;
        }
      }
      .mdEditorContent {
        font-size: var(--font-md);
        overflow: auto;
        word-break: break-all;
        img {
          max-width: 100%;
        }
        p {
          padding: 0;
          margin: 0;
          min-height: 20px;
        }
        ul {
          list-style-type: disc;
          margin-left: var(--space-4);
          font-size: var(--font-md);
        }
        ol {
          margin-left: var(--space-4);
          font-size: var(--font-md);
          list-style-type: decimal;

          li {
            list-style-position: outside;
          }
        }
      }
      #editorFiles {
        visibility: hidden;
        position: absolute;
      }
      .mdEditorHeader {
        box-sizing: border-box;
        height: 55px;
        align-items: center;
        padding: 0 var(--space-6);
        .caption {
          font-size: 17px;
          font-weight: bold;
          color: var(--color-text-title);
        }
        .mdEditorTipColor {
          color: var(--color-text-tertiary);
        }
        .mdEditorCancel {
          font-size: var(--font-sm);
          cursor: pointer;

          &:not(:hover) {
            color: var(--color-text-tertiary) !important;
          }
        }
        .mdEditorSave {
          font-size: var(--font-sm);
          cursor: pointer;
          color: var(--color-white);
          border-radius: var(--radius-sm);
          margin-left: var(--space-8);
          height: 32px;
          line-height: 32px;
          padding: 0 22px;
        }
      }
    }
  }
`;

// 是否可编辑：自定义连接(type=1)始终可编辑，安装连接(type=2)需 info.allowEdit 为 true
const getCanEdit = (props: any) => props.isConnectOwner && (props.connectType === 1 || props.allowEdit);

//连接设置
function ConnectSet(props: any) {
  const { updateIntroduce } = props;
  const canEdit = getCanEdit(props);
  const [{ data1, flowDts, dataCode, loading }, setState] = useSetState<{ data1: ({ id?: string | undefined } & Record<string, any>) | undefined; flowDts: { id?: string | undefined; nextId?: string | undefined; typeId?: string | number | undefined }[]; dataCode: { nextId?: string | undefined; typeId?: string | number | undefined }; loading: boolean }>({
    data1: {},
    flowDts: [],
    dataCode: {},
    loading: true,
  });
  useEffect(() => {
    const nodeList = getNodeList(props);
    const flowDts = nodeList.filter(o => o.typeId === 22);
    setState({
      data1: nodeList.find(o => o.typeId === 0),
      flowDts: flowDts,
      dataCode: nodeList.find(o => o.typeId === 14) || {},
      loading: false,
    });
  }, [props.flowNodeMap]);

  if (loading) {
    return <LoadDiv />;
  }

  const renderFlowDts = (data: any, notAuthCode: boolean, index?: number | undefined) => {
    if (data.appType === 30) {
      return null;
    }

    if (notAuthCode) {
      return (
        <React.Fragment>
          {data.appType === 32 && canEdit && (
            <React.Fragment>
              <Icon
                icon={'arrow'}
                className="Font24 TxtCenter InlineBlock"
                style={{ color: 'var(--color-border-primary)' }}
              />
              <ConnectItem
                {...props}
                info={{ id: props.id, relationId: props.relationId, relationType: props.relationType }}
                prveId={data1!.id}
                id={props.id}
                node={dataCode}
                connectType={props.connectType}
                onChange={() => {
                  props.fetchInfo();
                }}
                canEdit={canEdit}
                showAdd={true}
              />
            </React.Fragment>
          )}
          <Icon
            icon={'arrow'}
            className="Font24 TxtCenter InlineBlock"
            style={{ color: 'var(--color-border-primary)' }}
          />
          <ConnectAuth
            {...props}
            id={props.id}
            node={data}
            connectType={props.connectType}
            onChange={(v: any) => {
              setState({ flowDts: flowDts.map(o => (o.id === data.id ? { ...data, ...v } : o)) });
              props.hasChange();
            }}
            canEdit={canEdit}
            forIntegration
          />
        </React.Fragment>
      );
    }

    return (
      <React.Fragment>
        <Icon
          icon={'arrow'}
          className="Font24 TxtCenter InlineBlock"
          style={{ color: 'var(--color-border-primary)' }}
        />
        <AuthParam
          {...props}
          id={props.id}
          node={data}
          href={'https://help.mingdao.com/integration/api#enter-parameters'}
          index={index}
          connectType={props.connectType}
          onChange={(v: any) => {
            setState({ flowDts: flowDts.map(o => (o.id === data.id ? { ...data, ...v } : o)) });
            props.hasChange();
          }}
          canEdit={canEdit}
        />
      </React.Fragment>
    );
  };

  return (
    <Wrap className="flexColumn">
      {props.hasAuth && !props.isConnectOwner ? null : (
        <>
          <ConnectParam
            {...props}
            id={props.id}
            node={data1}
            connectType={props.connectType}
            onChange={(v: any) => {
              setState({ data1: { ...data1, ...v } });
              props.hasChange();
            }}
            canEdit={props.isConnectOwner} //有权限就能编辑
          />
          {props.hasAuth ? flowDts.map((o, i) => renderFlowDts(o, false, i)) : renderFlowDts(flowDts[0], true)}
        </>
      )}
      {((!props.introduce && canEdit) || !!props.introduce) && (
        <div className="descContainer">
          <EditIntro
            key={props.id}
            summary={props.introduce}
            canEditing={canEdit}
            cacheKey={'remarkDes_description' + props.id}
            onSave={value => {
              updateIntroduce(value);
            }}
            // maxHeight={320}
            minHeight={320}
            title={_l('使用说明')}
          />
        </div>
      )}
    </Wrap>
  );
}

export default ConnectSet;
