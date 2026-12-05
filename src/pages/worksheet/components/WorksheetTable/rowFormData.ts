import type { FormControl, RecordRow } from 'src/utils/controlTypes';

export function createRowFormDataReader(controls: FormControl[], masterControls: FormControl[]) {
  const cache = new WeakMap<
    RecordRow,
    {
      data: FormControl[];
      permissions: Record<string, FormControl['fieldPermission']>;
      settings: Record<string, FormControl['advancedSetting']>;
    }
  >();

  return (
    rows: RecordRow[],
    permissions: Record<string, FormControl['fieldPermission']>,
    settings: Record<string, FormControl['advancedSetting']>,
  ) =>
    new Proxy<Record<number, FormControl[] | undefined>>(
      {},
      {
        get(_target, index) {
          if (typeof index !== 'string' || !/^(0|[1-9]\d*)$/.test(index)) return undefined;
          const row = rows[Number(index)];
          if (!row) return undefined;

          const previous = cache.get(row);
          if (previous?.permissions === permissions && previous.settings === settings) return previous.data;
          const unchanged =
            previous &&
            controls.every((control, position) => {
              const key = `${row.rowid}-${control.controlId}`;
              const old = previous.data[position];
              return (
                old?.fieldPermission === (permissions[key] || control.fieldPermission) &&
                old?.advancedSetting === (settings[key] || control.advancedSetting)
              );
            });
          const data = unchanged
            ? previous.data
            : controls
                .map<FormControl>(control => {
                  const key = `${row.rowid}-${control.controlId}`;
                  const advancedSetting = settings[key];
                  return {
                    ...control,
                    value: row[String(control.controlId)],
                    fieldPermission: permissions[key] || control.fieldPermission,
                    ...(advancedSetting ? { advancedSetting } : {}),
                  };
                })
                .concat(masterControls);
          cache.set(row, { data, permissions, settings });
          return data;
        },
      },
    );
}
