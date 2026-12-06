import _ from 'lodash';
import { permitList } from 'src/pages/FormSet/config.js';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { getCoverStyle } from 'src/pages/worksheet/common/ViewConfig/utils';
import { getTitleControlForCard } from 'src/pages/worksheet/views/util.js';
import { getCardWidth } from 'src/utils/worksheet';
import { RENDER_RECORD_NECESSARY_ATTR } from '../util';
import type { FormControl } from 'src/utils/controlTypes';

type GalleryView = Parameters<typeof getCardWidth>[0] & { displayControls?: string[] };
type GalleryBase = { viewId?: string };

export const getWidth = (props: { base?: GalleryBase; views?: GalleryView[]; width: number }) => {
  const { base = {}, views = [], width } = props;
  const view = views.find(o => o.viewId === base.viewId) || {};
  const { coverPosition = '2' } = getCoverStyle(view);
  const cardWidth = getCardWidth(view);
  const isTopCover = coverPosition === '2';
  const adjustedWidth = width - 16; // padding: var(--space-2) * 2
  const minW = cardWidth ? Number(cardWidth) + 16 : isTopCover ? 246 : 336;
  return minW > adjustedWidth ? minW : Math.floor(adjustedWidth / Math.floor(adjustedWidth / minW));
};

export const getDataWithFormat = (row: Record<string, unknown>, props: {
  base: GalleryBase;
  controls: FormControl[];
  views: GalleryView[];
  sheetSwitchPermit: Parameters<typeof isOpenPermit>[1];
}) => {
  const { base, controls, views, sheetSwitchPermit } = props;
  const view = views.find(o => o.viewId === base.viewId) || {};
  const { displayControls = [] } = view;
  const parsedRow = row;
  const arr = [];

  const titleControl = getTitleControlForCard(view, controls);

  if (titleControl) {
    arr.push({ ..._.pick(titleControl, RENDER_RECORD_NECESSARY_ATTR), value: parsedRow[titleControl.controlId!] });
  }

  const isShowWorkflowSys = isOpenPermit(permitList.sysControlSwitch, sheetSwitchPermit);
  const displayControlsCopy = isShowWorkflowSys
    ? displayControls
    : displayControls.filter(
        it =>
          !_.includes(
            ['wfname', 'wfstatus', 'wfcuaids', 'wfrtime', 'wfftime', 'wfdtime', 'wfcaid', 'wfctime', 'wfcotime'],
            it,
          ),
      );

  displayControlsCopy.forEach(id => {
    const currentControl = _.find(controls, ({ controlId }) => controlId === id);

    if (currentControl) {
      arr.push({ ..._.pick(currentControl, RENDER_RECORD_NECESSARY_ATTR), value: parsedRow[id] });
    }
  });

  return arr;
};

export const canEditForGroupControl = (props: {
  allowAdd?: boolean;
  control?: Pick<FormControl, 'type' | 'fieldPermission' | 'controlPermissions'> | undefined;
}) => {
  const { allowAdd = false, control = {} } = props;
  if (_.get(window, 'shareState.shareId') || control?.type === 30) return false;
  const { fieldPermission = '111', controlPermissions = '111' } = control;
  return allowAdd && (fieldPermission || '111')[1] === '1' && (controlPermissions || '111')[1] === '1';
};
