import cx from 'classnames';
import { Icon } from 'ming-ui';
import { RelateDetail } from 'src/pages/widgetConfig/styled';
import { toEditWidgetPage } from '../../util';

export default function RelateSheetInfo({ name, id }: { name?: string; [key: string]: any }) {
  return (
    <RelateDetail>
      <Icon icon="link_record" className="Font16 textTertiary" />
      <div className="text">{_l('工作表')}</div>
      <div
        className={cx('name Bold overflow_ellipsis', { needLink: !!id })}
        onClick={() => id && toEditWidgetPage({ sourceId: id, fromURL: 'newPage' })}
      >
        {name}
      </div>
    </RelateDetail>
  );
}
