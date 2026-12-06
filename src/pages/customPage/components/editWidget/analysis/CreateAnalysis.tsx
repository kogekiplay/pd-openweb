import _ from 'lodash';
import SheetModal from 'statistics/components/DataSource/components/SheetModal';

type AnalysisSource = { worksheetId: string; viewId: string; appType: number };
type CreateAnalysisProps = {
  ids?: { appId?: string | undefined } | undefined;
  projectId?: string | undefined;
  dataSource?: React.ComponentProps<typeof SheetModal>['worksheetInfo'];
  setDataSource: (source: AnalysisSource) => void;
  onClose?: (() => void) | undefined;
  onCreate?: (() => void) | undefined;
};

function CreateAnalysis(props: CreateAnalysisProps) {
  const { ids = {}, projectId, dataSource, setDataSource, onClose = _.noop, onCreate = _.noop } = props;
  const { appId } = ids;

  return (
    <SheetModal
      sourceType={1}
      dialogVisible={true}
      appId={appId!}
      projectId={projectId!}
      viewId={''}
      worksheetInfo={dataSource!}
      onChange={(worksheetId: string, viewId: string, appType) => {
        if (worksheetId) {
          setDataSource({ worksheetId, viewId, appType } as AnalysisSource);
          onCreate();
        } else {
          alert(_l('请选择一个工作表来创建图表'), 3);
        }
      }}
      onChangeDialogVisible={onClose}
    />
  );
}

export default CreateAnalysis;
