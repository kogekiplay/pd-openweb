import { Component, Fragment } from 'react';
import { createPortal } from 'react-dom';
import DocumentTitle from 'ming-ui/components/DocumentTitle';
import './index.less';

type FullScreenCurtainProps = {
  needChat?: boolean | undefined;
  documentTitle?: string | undefined;
  children?: React.ReactNode;
  [key: string]: unknown;
};

export default class FullScreenCurtain extends Component<FullScreenCurtainProps> {
  declare container: HTMLDivElement;

  constructor(props: FullScreenCurtainProps) {
    super(props);
    this.container = document.createElement('div');
    this.container.classList.add('fullScreenCurtain');
    if (props.needChat) {
      this.container.classList.add('needChat');
      document.querySelector('#containerWrapper')!.appendChild(this.container);
    } else {
      document.body.appendChild(this.container);
    }
  }
  override componentWillUnmount() {
    this.container.parentNode && this.container.parentNode.removeChild(this.container);
  }
  override render() {
    const { children, documentTitle } = this.props;
    const Curtain = documentTitle ? (
      <DocumentTitle title={documentTitle}>{children}</DocumentTitle>
    ) : (
      <Fragment>{children}</Fragment>
    );
    return createPortal(Curtain, this.container);
  }
}
