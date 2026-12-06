import { Component, Fragment } from 'react';
import DocumentTitle from 'mobile/components/DocumentTitle';
import Back from '../components/Back';

const data: Record<string, { url: string; title: string }> = {
  help: {
    url: window.platformENV.isOverseas ? 'https://help.nocoly.com' : 'https://help.mingdao.com',
    title: _l('帮助中心'),
  },
};

type Props = { match: { params: { alias: string } } };

export default class Iframe extends Component<Props, object> {
  constructor(props: Props) {
    super(props);
  }
  override render() {
    const { alias } = this.props.match.params;
    const { url, title } = data[alias]!;
    return (
      <Fragment>
        <DocumentTitle title={title} />
        <iframe
          className="overflowHidden Border0"
          width="100%"
          height={document.documentElement.clientHeight}
          src={url}
        ></iframe>
        <Back
          className="low"
          onClick={() => {
            history.back();
          }}
        />
      </Fragment>
    );
  }
}
