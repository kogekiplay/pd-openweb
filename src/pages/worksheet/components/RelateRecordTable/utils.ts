import { find, identity } from 'lodash';
import type { FormControl } from 'src/utils/controlTypes';

// 业务规则
function overrideControls(control: FormControl, controls: FormControl[]) {
  return controls.map((c: FormControl) => {
    const resetControl = find(control.relationControls, { controlId: c.controlId });

    if (resetControl) {
      c.required = resetControl.required;
      c.fieldPermission = resetControl.fieldPermission;
    }

    return c;
  });
}

export function getVisibleControls(control: FormControl, controls: FormControl[], sheetHiddenColumnIds: string[] = [], disableMaskDataControls: Record<string, unknown> = {}): ApiPayload[] {
  const overriddenControls = overrideControls(control, controls)
    .filter(c => !find(sheetHiddenColumnIds, id => c.controlId === id))
    .map(c =>
      disableMaskDataControls[c.controlId!]
        ? {
            ...c,
            advancedSetting: Object.assign({}, c.advancedSetting, {
              datamask: '0',
            }),
          }
        : c,
    );
  return (control.showControls as unknown as string[]).map((sid: string) => find(overriddenControls, { controlId: sid })).filter(identity);
}
