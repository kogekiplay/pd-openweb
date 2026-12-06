import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { RelateDetail } from '../../styled';
import { toEditWidgetPage } from '../../util';

type RelatedSheet = { name?: string | undefined; appId?: string | undefined; appName?: string | undefined; resultCode?: number | undefined };
type RelateDetailProps = {
  data: { sourceControl?: { controlId?: string | undefined } | undefined; dataSource?: string | undefined };
  globalSheetInfo?: RelatedSheet | undefined;
  sheetInfo?: RelatedSheet | undefined;
  fromPortal?: boolean | undefined;
  relateToNewPage: (open: () => void) => void;
};

export default function RelateDetailInfo(props: RelateDetailProps) {
  const { data, globalSheetInfo = {}, sheetInfo = {}, fromPortal } = props;
  const { sourceControl = {}, dataSource } = data;
  const { controlId: sourceControlId } = sourceControl;
  const { name, appId } = globalSheetInfo;

  return (
    <RelateDetail>
      <div className="text flexWidth" title={name}>
        {name}
      </div>
      <Icon icon={!sourceControlId ? 'right' : 'sync1'} className="Font16 textTertiary mRight6" />
      <span
        className={cx('colorPrimary Bold flexWidth', { pointer: !fromPortal })}
        title={sheetInfo.name}
        onClick={() => {
          if (fromPortal) return;
          const toPage = () =>
            toEditWidgetPage({
              sourceId: dataSource!,
              ...(!sourceControlId ? {} : { targetControl: sourceControlId }),
              fromURL: 'newPage',
            });
          props.relateToNewPage(toPage);
        }}
      >
        {sheetInfo.resultCode === 4 ? <span className="Red">{_l('已删除')}</span> : sheetInfo.name}
      </span>
      {!_.isEmpty(sheetInfo) && appId !== sheetInfo.appId && sheetInfo.resultCode !== 4 && (
        <span className="mLeft6 flexWidth" title={sheetInfo.appName}>
          ({sheetInfo.appName})
        </span>
      )}
    </RelateDetail>
  );
}
