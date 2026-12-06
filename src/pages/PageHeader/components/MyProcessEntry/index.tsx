import { Fragment, lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import MyProcessEntry from 'src/pages/workflow/MyProcess/Entry';

const LoadableMyProcess = lazy(() => import('src/pages/workflow/MyProcess'));

type EntryProps = import('react').ComponentProps<typeof MyProcessEntry>;
type CountData = Parameters<EntryProps['updateCountData']>[0];

export default (props: { type: EntryProps['type']; renderContent?: EntryProps['renderContent'] }) => {
  const { type, renderContent } = props;
  const [countData, setCountData] = useState<Partial<CountData>>({});
  const [myProcessVisible, setMyProcessVisible] = useState(false);

  return (
    <Fragment>
      <MyProcessEntry
        type={type}
        renderContent={renderContent as NonNullable<EntryProps['renderContent']>}
        countData={countData}
        onClick={() => {
          setMyProcessVisible(true);
        }}
        updateCountData={(countData: CountData) => {
          setCountData(countData);
        }}
      />
      {myProcessVisible &&
        createPortal(
          <Suspense fallback={null}>
            <LoadableMyProcess
              countData={countData}
              onCancel={() => {
                setMyProcessVisible(false);
              }}
              updateCountData={(countData: CountData) => {
                setCountData(countData);
              }}
            />
          </Suspense>,
          document.querySelector('#containerWrapper')!,
        )}
    </Fragment>
  );
};
