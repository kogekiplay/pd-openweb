import type { ComponentProps } from 'react';
import _ from 'lodash';
import styled from 'styled-components';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util.js';
import MapView from 'src/pages/worksheet/views/MapView';
import ViewErrorPage from '../components/ViewErrorPage';
import SearchRecord from './SearchRecord';

const Wrap = styled.div`
  position: relative;
`;

type Props = ComponentProps<typeof MapView> & {
  view: { name: string; viewControl?: string | undefined; [key: string]: unknown };
  controls: Parameters<typeof setSysWorkflowTimeControlFormat>[0];
  sheetSwitchPermit: Parameters<typeof setSysWorkflowTimeControlFormat>[1];
};

export default function MobileMapView(props: Props) {
  const { view, controls, sheetSwitchPermit } = props;
  const { viewControl } = view;
  const isHaveSelectControl =
    viewControl &&
    _.find(setSysWorkflowTimeControlFormat(controls, sheetSwitchPermit), item => item.controlId === viewControl);

  if (!isHaveSelectControl) {
    return <ViewErrorPage icon="location_map" viewName={view.name + _l('视图')} color="var(--color-error)" />;
  }

  return (
    <Wrap>
      <SearchRecord view={view} />
      <MapView {...props} />
    </Wrap>
  );
}
