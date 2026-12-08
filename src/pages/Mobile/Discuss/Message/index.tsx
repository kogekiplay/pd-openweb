type MessageProps = { item: Parameters<typeof createLinksForMessage>[0] & { accountsInMessage?: Parameters<typeof createLinksForMessage>[0]['rUserList'] }; openPersonalInfoPopup?: ((args: { accountId: string | undefined }) => void) | undefined };

import React, { Component } from 'react';
import filterXSS, { whiteList } from 'xss';
import createLinksForMessage from 'src/utils/createLinksForMessage';

const newWhiteList = Object.assign({}, whiteList, { img: ['src', 'alt', 'title', 'width', 'height', 'class'] });

export default class extends Component<any, any> {
  declare textRef: React.RefObject<HTMLSpanElement | null>;

  constructor(props: MessageProps) {
    super(props);
    this.textRef = React.createRef();
  }

  override componentDidMount() {
    const { openPersonalInfoPopup } = this.props;

    if (this.textRef?.current && openPersonalInfoPopup) {
      this.textRef.current.addEventListener('click', this.handleClick);
    }
  }

  override componentWillUnmount() {
    // 清除事件监听
    if (this.textRef.current) {
      this.textRef.current.removeEventListener('click', this.handleClick);
    }
  }

  handleClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const { openPersonalInfoPopup } = this.props;

    if (openPersonalInfoPopup && target.tagName === 'A') {
      const href = target.getAttribute('href');
      const text = target.textContent || '';

      if (href?.startsWith('/user_') && text.includes('@')) {
        // 阻止 a 标签默认跳转
        e.preventDefault();
        const accountId = href.split('_')[1];
        openPersonalInfoPopup({ accountId });
      }
    }
  };

  renderMessage() {
    const { item } = this.props;
    const message = createLinksForMessage({
      sourceType: item.sourceType,
      message: item.message,
      rUserList: item.accountsInMessage,
    });
    return (
      <span
        ref={this.textRef}
        className="singeText"
        dangerouslySetInnerHTML={{
          __html: filterXSS(message, {
            whiteList: newWhiteList,
          }),
        }}
      />
    );
  }
  override render() {
    return <div>{this.renderMessage()}</div>;
  }
}
