type GalleryRow = RecordRow & { allowedit?: boolean | undefined; allowdelete?: boolean | undefined; [key: string]: any };
type GalleryProps = { controls?: FormControl[] | undefined; [key: string]: any };
import type { RecordRow } from 'src/utils/controlTypes';
import _ from 'lodash';
import { getEmbedValue } from 'src/components/Form/core/formUtils/helper';
import { transferValue } from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/util';
import { getAdvanceSetting } from 'src/utils/control';
import { getRecordColorConfig } from 'src/utils/record';
import { getRecordAttachments } from '../../util';
import { getDataWithFormat } from '../util';
import type { FormControl } from 'src/utils/controlTypes';

// 将接口行数据整理成 EditableCard 需要的卡片数据结构。
export const formatGalleryItem = (item: GalleryRow, props: GalleryProps, currentView: { coverCid?: string | undefined; advancedSetting?: any; [key: string]: any }) => {
  const { worksheetInfo, base = {}, controls = [] }: { controls?: FormControl[] | undefined; [key: string]: any } = props;
  const { coverCid } = currentView;
  const { abstract = '' } = getAdvanceSetting(currentView);
  const formData = controls.map((o: FormControl) => ({ ...o, value: item[o.controlId!] }));
  const { coverImage, allAttachments } = getRecordAttachments(item[coverCid!]);
  let coverData = { ...(controls.find((it: FormControl) => it.controlId === coverCid) || {}), value: item[coverCid!] };

  // 嵌入控件被配置为封面时，需按当前记录上下文解析出实际展示地址。
  if (coverData.type === 45) {
    const dataSource = transferValue(coverData.value);
    const urlList = dataSource.map(
      o =>
        o.staticValue ||
        getEmbedValue(
          {
            projectId: worksheetInfo.projectId,
            appId: base.appId,
            groupId: base.groupId,
            worksheetId: base.worksheetId,
            viewId: base.viewId,
            recordId: item.rowid,
          },
          o.cid,
        ),
    );
    coverData = { ...coverData, value: urlList.join('') };
  }

  const abstractData = controls.find((it: FormControl) => it.controlId === abstract) || {};

  return {
    coverData,
    coverImage,
    allAttachments,
    allowEdit: item.allowedit,
    allowDelete: item.allowdelete,
    rawRow: item,
    recordColorConfig: getRecordColorConfig(currentView),
    fields: getDataWithFormat(item, props as Parameters<typeof getDataWithFormat>[1]),
    formData,
    rowId: item.rowid,
    abstractControl: abstract ? { ...abstractData, value: item[abstract] } : '',
  };
};

// 为卡片的移动分组操作准备可选分组和分组控件信息。
export const getGalleryItemGroupInfo = (item: GalleryRow, rowKey: string | undefined, props: GalleryProps, currentView: { coverCid?: string | undefined; advancedSetting?: any; [key: string]: any }) => {
  const { controls = [], galleryview = {} }: { controls?: FormControl[] | undefined; [key: string]: any } = props;
  const { gallery = [] } = galleryview;
  const { groupsetting } = getAdvanceSetting(currentView);
  const groupControlId = _.get(safeParse(groupsetting, 'array'), '[0].controlId');
  const groupControl = groupsetting && item.allowedit ? controls.find((o: FormControl) => o.controlId === groupControlId) : null;

  if (!groupControl) return {};

  // 移动分组只需要可选目标分组信息，rows 不参与操作面板展示。
  return {
    allowEditForGroup: true,
    groups: gallery.filter((o: { key?: string; rows?: unknown[]; [key: string]: any }) => o.key !== rowKey).map((o: { key?: string; rows?: unknown[]; [key: string]: any }) => _.omit(o, ['rows'])),
    groupControl,
  };
};
