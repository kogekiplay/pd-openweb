import { useState } from 'react';
import styled from 'styled-components';
import { Icon, Support } from 'ming-ui';
import SourceSelectModal from '../components/SourceSelectModal';
import { AddOrEditSource, SourceList } from './components';

const DataSourceWrapper = styled.div`
  background: var(--color-background-primary);
  min-height: 100%;
  padding: var(--space-8);

  .headerWrapper {
    display: inline-flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;

    .addSourceButton {
      padding: var(--space-2) var(--space-6);
      background: var(--color-primary-solid);
      border-radius: var(--radius-pill);
      color: var(--color-white);
      display: inline-block;
      cursor: pointer;

      &:hover {
        background: var(--color-primary-dark);
      }
    }
  }
`;

export default function DataSource(props: { currentProjectId?: string | undefined; [key: string]: unknown }) {
  const [flag, refreshComponents] = useState(+new Date());
  const [selectModalVisible, setSelectModalVisible] = useState(false);
  const [addSourceVisible, setAddSourceVisible] = useState(false);
  const [dataSource, setDataSource] = useState<{ projectId: string }>();

  return (
    <DataSourceWrapper className="flexColumn h100">
      <div className="headerWrapper">
        <div>
          <h3 className="Bold Font24">{_l('数据源')}</h3>
          <p className="Font15 mBottom0 flexRow alignItemsCenter">
            {_l('管理外部数据源和目的地')}
            <Support type={3} href="https://help.mingdao.com/integration/data-integration" text={_l('使用帮助')} />
          </p>
        </div>
        <div className="addSourceButton" onClick={() => setSelectModalVisible(true)}>
          <Icon icon="add" className="Font13" />
          <span className="mLeft5 bold">{_l('数据源')}</span>
        </div>
      </div>

      <SourceList {...props} flag={flag} />

      {selectModalVisible && (
        <SourceSelectModal
          projectId={props.currentProjectId!}
          isCreateConnector={false}
          onChange={(data: { projectId: string }) => {
            setDataSource(data);
            setAddSourceVisible(true);
            setSelectModalVisible(false);
          }}
          onClose={() => setSelectModalVisible(false)}
        />
      )}

      {addSourceVisible && (
        <AddOrEditSource
          isCreateDialog={true}
          source={dataSource}
          onClose={() => setAddSourceVisible(false)}
          onRefresh={refreshComponents}
        />
      )}
    </DataSourceWrapper>
  );
}
