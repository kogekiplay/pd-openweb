import SheetView from '../SheetView';

export default function TreeTableView(props: import('react').ComponentProps<typeof SheetView>) {
  return <SheetView {...props} isTreeTableView />;
}
