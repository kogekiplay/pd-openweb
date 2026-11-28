import type { ExtractionProgress } from '../extractProgress';
import LoadingDots from './LoadingDots';

export default function ExtractStatus({ progress }: { progress: ExtractionProgress }) {
  const { names, count, status, failed, target } = progress;
  const summary = names
    .slice(0, 2)
    .map(name => (name.length > 28 ? `${name.slice(0, 25)}…` : name))
    .join('、');
  const generic = target === 'image' ? _l('%0 张图片', count) : _l('%0 个文档', count);
  const files = summary ? (names.length > 2 ? _l('%0 等%1项', summary, count) : summary) : generic;
  const text =
    status === 'running'
      ? _l('%0 正在解析中…', files)
      : failed >= count
        ? _l('%0 解析失败', files)
        : failed
          ? _l('%0 解析完成，%1 个失败', files, failed)
          : _l('%0 解析完成', files);
  return (
    <div
      className={`flexRow alignItemsCenter Font13 mBottom5 ${failed ? 'textError' : 'textSecondary'}`}
      title={names.join('、')}
    >
      {status === 'running' && <LoadingDots dotNumber={3} />}
      <span className="mLeft5">{text}</span>
    </div>
  );
}
