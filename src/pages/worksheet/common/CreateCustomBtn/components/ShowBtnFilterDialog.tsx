import React from 'react';
import { Dialog } from 'ming-ui';
import { SYS } from 'src/pages/widgetConfig/config/widget.js';
import FilterConfig from 'src/pages/worksheet/common/WorkSheetFilter/common/FilterConfig';

interface ShowBtnFilterChange {
  filters: import('src/pages/worksheet/common/WorkSheetFilter/filterModelTypes').FilterWireItem[];
  isShowBtnFilterDialog: boolean;
  showType: number | undefined;
  isOk: boolean;
}

type FilterColumn = import('src/utils/controlTypes').FormControl & { segmentation?: boolean };
interface ShowBtnFilterProps {
  filters?: import('src/pages/worksheet/common/WorkSheetFilter/filterModelTypes').FilterWireItem[] | null | undefined;
  showType?: number | undefined;
  setValue: (change: ShowBtnFilterChange) => void;
  isShowBtnFilterDialog?: boolean | undefined;
  projectId?: string | undefined;
  columns: FilterColumn[];
  sheetSwitchPermit?: unknown[] | undefined;
  appId?: string | undefined;
  description?: React.ReactNode;
  title?: string | undefined;
}

const segmentation = (columns: FilterColumn[]) => {
  for (let i = 0; i < columns.length; i++) {
    if (SYS.includes(columns[i]!.controlId!)) {
      columns[i]!.segmentation = true;
      break;
    }
  }

  return columns;
};

class ShowBtnFilterDialog extends React.Component<ShowBtnFilterProps> {
  override state = {
    filters: this.props.filters || [],
  };

  override render() {
    const {
      setValue,
      isShowBtnFilterDialog,
      projectId,
      columns,
      sheetSwitchPermit,
      appId,
      description = null,
      title,
    } = this.props;
    return (
      <Dialog
        title={title || _l('筛选')}
        okText={_l('确定')}
        cancelText={_l('取消')}
        description={description}
        className="showBtnFilterDialog"
        onCancel={() => {
          setValue({
            ...this.state,
            filters: this.props.filters || [],
            isShowBtnFilterDialog: false,
            showType: this.state.filters.length <= 0 ? 1 : this.props.showType,
            isOk: false,
          });
        }}
        onOk={() => {
          setValue({
            ...this.state,
            filters: this.state.filters,
            isShowBtnFilterDialog: false,
            showType: this.state.filters.length <= 0 ? 1 : this.props.showType,
            isOk: true,
          });
        }}
        visible={isShowBtnFilterDialog}
      >
        <FilterConfig
          sheetSwitchPermit={sheetSwitchPermit as Parameters<typeof FilterConfig>[0]['sheetSwitchPermit']}
          from="custombutton"
          canEdit
          feOnly
          supportGroup
          filterColumnClassName="showBtnFilter"
          projectId={projectId}
          appId={appId}
          offset={[0, 0]}
          filterResigned={false}
          columns={segmentation(columns)}
          conditions={this.state.filters}
          onConditionsChange={conditions => {
            this.setState({
              filters: conditions,
            });
          }}
        />
      </Dialog>
    );
  }
}

export default ShowBtnFilterDialog;
