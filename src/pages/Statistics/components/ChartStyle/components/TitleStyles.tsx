import { Input } from 'antd';

type TitleStylesProps = {
  currentReport?: { name?: string; desc?: string };
  onChangeStyle?: unknown;
  onChangeCurrentReport: (changes: { name?: string; desc?: string }, save: boolean) => void;
};

export default (props: TitleStylesProps) => {
  const { currentReport, onChangeCurrentReport } = props;
  const { name, desc } = currentReport!;

  return (
    <div className="mBottom12">
      <div className="mBottom8">{_l('显示标题')}</div>
      <Input
        value={name}
        className="chartInput w100 mBottom12"
        placeholder={_l('添加图表标题')}
        onChange={event => {
          onChangeCurrentReport(
            {
              name: event.target.value,
            },
            false,
          );
        }}
      />
      <div className="mBottom8">{_l('显示说明')}</div>
      <Input.TextArea
        rows={4}
        className="chartInput w100"
        autoSize={{ minRows: 4, maxRows: 6 }}
        placeholder={_l('添加图表描述')}
        value={desc}
        onChange={event => {
          onChangeCurrentReport(
            {
              desc: event.target.value,
            },
            false,
          );
        }}
      />
    </div>
  );
};
