import React, { useEffect, useRef } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { LoadDiv } from 'ming-ui';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import dataMirrorAjax from 'src/pages/integration/api/dw.js';
import ControlsDataTable from 'src/pages/worksheet/components/ControlsDataTable';

const Wrap = styled.div`
  background: var(--color-background-primary);
  padding: 30px var(--space-5);
  .header {
    border-bottom: 1px solid var(--color-border-primary);
    padding: var(--space-4) 10px;
    background: var(--color-background-primary);
  }
  .pagination {
    margin-top: -3px;
    .icon-arrow-left-border,
    .icon-arrow-right-border {
      font-size: var(--font-lg);
    }
  }
  .statusIcon {
    color: var(--color-text-disabled);
    font-size: 84px;
  }
  .icon-task-later {
    margin-top: -2px;
  }
  .dataMirrorPreview {
    border: 1px solid var(--color-border-primary);
  }
`;

export default function Preview(props: { match?: { params?: { id?: string } } | undefined }) {
  const id = props.match?.params?.id;
  const request = useRef<{ handle?: ReturnType<typeof dataMirrorAjax.preview> } | undefined>(undefined);
  const [{ controls, loading, data, tableName, error }, setState] = useSetState({
    controls: [] as { controlName: string; controlId: string; type: number }[],
    loading: !!id,
    data: [],
    tableName: '',
    error: '',
  });

  useEffect(() => {
    void getData();
    return () => {
      const previous = request.current;
      request.current = undefined;
      previous?.handle?.abort?.();
    };
  }, [id]);

  const getData = async () => {
    if (!id) {
      setState({ loading: false });
      return;
    }
    const previous = request.current;
    const current: NonNullable<typeof request.current> = {};
    request.current = current;
    setState({ loading: true, error: '' });

    try {
      previous?.handle?.abort?.();
      const handle = dataMirrorAjax.preview({ id });
      current.handle = handle;
      const res = await handle;
      if (request.current !== current) return;
      const { errorMsgList } = res;

      if (errorMsgList?.length) {
        const message = errorMsgList[0] || _l('预览失败，请稍后再试');
        setState({ loading: false, error: message });
        alert(message, 2);
        return;
      }

      const data = safeParse(res.data, 'array');
      const isNull = data.length <= 1 && Object.keys(data[0] || {}).filter(o => !!_.get(data, `[0][${o}]`)).length <= 0;
      setState({
        data: isNull ? [] : data,
        tableName: res.tableName,
        controls:
          data.length > 0
            ? Object.keys(data[0] || {}).map(o => {
                return { controlName: o, controlId: o, type: 2 };
              })
            : [],
        loading: false,
      });
    } catch {
      if (request.current === current) setState({ loading: false, error: _l('预览失败，请稍后再试') });
    } finally {
      if (request.current === current) request.current = undefined;
    }
  };

  if (loading) {
    return <LoadDiv className="mTop100" />;
  }

  return (
    <Wrap className="h100 flexColumn">
      <DocumentTitle title={`${_l('集成')} - ${_l('镜像数据')}`} />
      {error ? (
        <div role="alert">
          <div>{error}</div>
          <button type="button" className="Hand" onClick={getData}>
            {_l('重试')}
          </button>
        </div>
      ) : (
        <React.Fragment>
          <div className="textSecondary Normal Font13 mTop5">{_l('预览%0的前100行数据', tableName)}</div>
          <div className="overflowHidden flex mTop36 dataMirrorPreview">
            <ControlsDataTable
              wrapControlName
              loading={loading}
              controls={controls}
              data={data}
              chatButton={false}
              emptyText={_l('暂无数据')}
              enableRules={false}
              lineNumberBegin={0}
              showEmptyForResize={false}
            />
          </div>
        </React.Fragment>
      )}
    </Wrap>
  );
}
