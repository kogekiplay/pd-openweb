type Destination = {
  dsType?: string;
  tableName?: string | undefined;
  iconBgColor?: string;
  className?: string;
  sourceName?: string;
};
type ConnectorData = {
  dest: {
    id: string;
    type: string;
    iconBgColor: string;
    className: string;
    sourceName: string;
    formData?: { extraParams?: { topic?: string | undefined } };
  };
};
type EditDestProps = {
  dest?: Destination | undefined;
  height?: number | undefined;
  projectId?: string | undefined;
  canEdit?: boolean | undefined;
  onUpdate: (config: any) => void;
  [key: string]: any;
};

import { useSetState } from 'react-use';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import autoSize from 'ming-ui/components/AutoSize';
import ExistSourceModal from 'src/pages/integration/dataIntegration/components/ExistSourceModal';

const Wrap = styled.div`
  .addSource {
    background: var(--color-background-primary);
    border: 1px dashed var(--color-border-primary);
    border-radius: var(--radius-sm);
    color: var(--color-primary-text);
    &:hover {
      border: 1px dashed var(--color-primary);
    }
  }
  .sourceCard {
    padding: var(--space-3) var(--space-5);
    background: var(--color-background-primary);
    border: 1px solid var(--color-border-secondary);
    border-radius: var(--radius-md);
    .imgCon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      svg {
        width: 18px;
        height: 18px;
      }
    }
  }
`;

//新增源|目的地
function EditDest(props: EditDestProps) {
  const { onUpdate, dest = {} } = props;
  const { dsType, tableName, iconBgColor, className } = dest || {};
  const [{ show }, setState] = useSetState<{ show: boolean; visible?: boolean }>({
    show: false,
  });

  return (
    <Wrap>
      <div
        onClick={() => {
          setState({
            show: true,
            visible: false,
          });
        }}
      >
        {!dsType ? (
          <div
            className="addSource Bold Hand TxtCenter"
            style={{ height: `${props.height || 58}px`, lineHeight: `${props.height || 58}px` }}
          >
            <Icon icon="add_circle_outline" className="mRight5" />
            {_l('选择数据源')}
          </div>
        ) : (
          <div className="sourceCard flexRow mTop12">
            <div className="imgCon flexRow alignItemsCenter justifyContentCenter" style={{ background: iconBgColor }}>
              <svg className="icon svg-icon" aria-hidden="true">
                <use xlinkHref={`#icon${className}`}></use>
              </svg>
            </div>
            <div className="flex mLeft8">
              <div className="name Bold flexRow alignItemsCenter">{dest.sourceName}</div>
              <div className="des textTertiary">{tableName}</div>
            </div>
            {props.canEdit && <Icon icon="expand_more" className="Font20 Hand Block" />}
          </div>
        )}
      </div>
      {show && (
        <ExistSourceModal
          {...props}
          from="dataMirror"
          currentProjectId={props.projectId}
          roleType={'dest'}
          onClose={() => {
            setState({
              show: false,
            });
          }}
          setConnectorConfigData={(data: ConnectorData) => {
            const infoTxt = 'dest';
            const { className, id, iconBgColor, type, sourceName, formData } = data[infoTxt];
            let param: { dataDestId: string; dbName?: string | undefined; tableName?: string | undefined } = {
              dataDestId: id,
            };

            if (className === 'kafka') {
              param.dbName = _.get(formData, 'extraParams.topic');
              param.tableName = _.get(formData, 'extraParams.topic');
            }

            let config: Destination & typeof param & { schema: string; workSheetId: string; appId: string; fieldsMapping?: unknown[] } = {
              dbName: '',
              tableName: '',
              dsType: type,
              schema: '',
              className,
              iconBgColor,
              workSheetId: '',
              appId: '',
              sourceName,
              ...param,
            };

            config = { ...config, fieldsMapping: [] };

            onUpdate(config);
          }}
        />
      )}
    </Wrap>
  );
}

export default autoSize(EditDest);
