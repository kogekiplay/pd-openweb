import cx from 'classnames';

type FilterValue = { type: number; [key: string]: unknown };
type FilterItem = { name: string; value: FilterValue };
type Props = {
  data: readonly FilterItem[];
  checked?: FilterValue;
  doneTypeCount?: Record<string, number>;
  onChange(value: FilterValue): void;
};

export default function FilterNav({ data, checked, doneTypeCount = {}, onChange }: Props) {
  const current = data.find(item => item.value.type === checked?.type) || data[0];
  return (
    <div className="filterNav flexRow valignWrapper">
      {data.map(item => {
        const count = doneTypeCount[item.value.type];
        return (
          <div key={item.value.type} className={cx('item', { active: item === current })} onClick={() => onChange(item.value)}>
            {item.name}
            {!!count && <span className="mLeft2">{count}</span>}
          </div>
        );
      })}
    </div>
  );
}
