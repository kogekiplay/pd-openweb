import { Component } from 'react';
import type { SyntheticEvent } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import PropTypes from 'prop-types';
import { changeStateOfAttachment } from '../actions/action';
import { PREVIEW_TYPE } from '../constant/enum';
import './VideoPlayer.less';

function supportsVideo() {
  return !!document.createElement('video').canPlayType;
}

export interface VideoPlayerState {
  showMask: boolean;
}

class VideoPlayer extends Component<any, VideoPlayerState> {
  declare videoContent: HTMLVideoElement | null | undefined;

  static override propTypes = {
    src: PropTypes.string,
    attachment: PropTypes.object,
    changeStateOfAttachment: PropTypes.func,
  };
  constructor(props: ApiPayload) {
    super(props);
    this.state = {
      showMask: true,
    };
  }
  override componentDidMount() {
    this.loadVideo(this.props['src']);
  }

  override componentDidUpdate(prevProps: { src: ApiPayload; }) {
    if (this.props['src'] !== prevProps.src) {
      this.loadVideo(this.props['src']);
    }
  }

  handleError = (event: SyntheticEvent<HTMLVideoElement>, attachment: unknown) => {
    if (event.currentTarget === this.videoContent && attachment === this.props['attachment']) {
      this.loadInOther();
    }
  };

  loadVideo(src: string) {
    const browserSupport = supportsVideo();
    const videoContent = this.videoContent;
    videoContent!.controls = false;
    if (browserSupport) {
      videoContent!.src = src;
      this.setState({
        showMask: true,
      });
    } else {
      this.loadInOther();
    }
  }
  loadInOther() {
    const newAttachment = this.props['attachment'];
    newAttachment.previewType = PREVIEW_TYPE.OTHER;
    newAttachment.msg = _l('此文件格式不支持在线播放，您可以下载后使用其他应用打开');
    this.props['changeStateOfAttachment']();
  }
  override render() {
    const { attachment, canDownload, src } = this.props;
    return (
      <div className="videoPlayer">
        <video
          key={src}
          className="videoContent"
          ref={content => {
            this.videoContent = content;
          }}
          preload="metadata"
          controlsList="nodownload"
          onError={event => this.handleError(event, attachment)}
          onContextMenu={e => {
            if (!canDownload) {
              e.preventDefault();
            }
          }}
          style={{
            maxWidth: window.innerWidth * 0.8 + 'px',
            maxHeight: window.innerHeight * 0.8 + 'px',
          }}
        />
        {this.state.showMask && (
          <div className="mask">
            <div
              className="playControl"
              onClick={() => {
                this.videoContent!.play();
                this.videoContent!.controls = true;
                this.setState({
                  showMask: false,
                });
              }}
            >
              <span className="icon icon-arrow-right" />
            </div>
          </div>
        )}
      </div>
    );
  }
}

function mapDispatchToProps(dispatch: ApiPayload) {
  return {
    changeStateOfAttachment: bindActionCreators(changeStateOfAttachment, dispatch),
  };
}

export default connect(() => ({}), mapDispatchToProps)(VideoPlayer);
