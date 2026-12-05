import { Component } from 'react';

export default class DragPreview extends Component<any, any> {
  constructor(props: { preview?: string | undefined; width?: number | string | undefined }) {
    super(props);
  }

  override render() {
    return (
      <div
        className="taskDetailDragPreview"
        dangerouslySetInnerHTML={{ __html: (this.props as { preview?: string | undefined }).preview! }}
        style={{ width: (this.props as { width?: number | string | undefined }).width }}
      />
    );
  }
}
