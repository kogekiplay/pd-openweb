import React from 'react';
import cx from 'classnames';
import _, { get } from 'lodash';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { Icon } from 'ming-ui';
import { getTitleTextFromRelateControl } from 'src/utils/control';
import { renderText as renderCellText } from 'src/utils/control';
import type { FormControl } from 'src/utils/controlTypes';
import RegExpValidator from 'src/utils/expression';

type CoverFile = { ext: string; previewUrl?: string; viewUrl?: string; largeThumbnailUrl?: string; [key: string]: unknown };

function getCoverControlData(data: CoverFile[]) {
  return _.find(data, (file: CoverFile) => RegExpValidator.fileIsPicture(file.ext) || file.previewUrl) as CoverFile | undefined;
}

const SIZE = {
  NORMAL: 1,
  BIG: 2,
};

const baseCle = 'RelateRecordListItem';

const Cover = styled.div(
  ({ size }) => `
  width: ${size}px;
  height: ${size}px;
  margin-right: ${size === SIZE.BIG ? 12 : 8}px;
  img {
    width: ${size}px;
    height: ${size}px;
    border: 1px solid var(--color-overlay-ink-6);
    border-radius: var(--radius-sm);
  }
`,
);
export interface RecordItemState {
  coverError: boolean;
}

export default class RecordItem extends React.PureComponent<any, RecordItemState> {
  static override propTypes = {
    multiple: PropTypes.bool,
    coverCid: PropTypes.string,
    showControls: PropTypes.string,
    control: PropTypes.shape({}),
    selected: PropTypes.bool,
    data: PropTypes.shape({}),
    showCoverAndControls: PropTypes.bool,
    onClick: PropTypes.func,
  };

  static defaultProps = {
    controls: [],
    showControls: [],
    data: {},
  };

  constructor(props: Record<string, unknown>) {
    super(props);
    this.state = {
      coverError: false,
    };
  }

  get cover() {
    const { coverCid, data } = this.props;

    if (!coverCid) {
      return null;
    }

    let coverControlData;

    try {
      coverControlData = getCoverControlData(JSON.parse(data[coverCid]) || []);
    } catch (err) {
      console.log(err);
      return null;
    }

    return coverControlData;
  }

  get cardControls() {
    const { controls, showControls } = this.props;
    const allControls = [
      { controlId: 'ownerid', controlName: _l('拥有者'), type: 26 },
      { controlId: 'caid', controlName: _l('创建人'), type: 26 },
      { controlId: 'ctime', controlName: _l('创建时间'), type: 16 },
      { controlId: 'utime', controlName: _l('最近修改时间'), type: 16 },
    ].concat(controls);
    const cardControls = new Array(showControls.length);
    allControls.forEach((control: FormControl) => {
      const indexOfShowControls = showControls.indexOf(control.controlId);

      if (
        indexOfShowControls > -1 &&
        !(
          (control.attribute == 1 && !get(this.props, 'control.advancedSetting.showtitleid')) ||
          get(this.props, 'control.advancedSetting.showtitleid') === control.controlId
        )
      ) {
        cardControls[indexOfShowControls] = control;
      }
    });
    return cardControls.filter(c => !!c);
  }

  renderControls() {
    const { data, appId } = this.props;
    const { cardControls = [] } = this;
    const texts = cardControls
      .map(control => renderCellText({ ...control, value: data[control.controlId] }, { appId }))
      .filter(text => !!text);
    return (
      <div
        style={{
          marginLeft: '-7px',
        }}
      >
        {texts.map((text, index) => (
          <div key={index} className={`${baseCle}-control`}>
            {text}
          </div>
        ))}
      </div>
    );
  }

  override render() {
    const {
      titleIsBold,
      active,
      multiple,
      coverCid,
      control,
      showControls,
      data,
      selected,
      showCoverAndControls,
      onClick,
    } = this.props;
    const { coverError } = this.state;
    const { cover } = this;
    const titleText = getTitleTextFromRelateControl(control, data);
    const size = showCoverAndControls && showControls.length ? SIZE.BIG : SIZE.NORMAL;
    const height = size === SIZE.BIG ? 56 : 36;
    const coverSize = size === SIZE.BIG ? 44 : 24;
    const style =
      size === SIZE.BIG
        ? {
            lineHeight: height / 2 - 6 + 'px',
            padding: '6px 40px 6px var(--space-3)',
          }
        : {
            lineHeight: height - 12 + 'px',
            padding: '6px 40px 6px var(--space-3)',
          };
    let coverUrl;

    if (cover) {
      coverUrl = RegExpValidator.fileIsPicture(cover.ext)
        ? cover.previewUrl!.replace(/imageView2\/1\/w\/\d+\/h\/\d+/, `|imageView2/1/w/${coverSize}/h/${coverSize}`)
        : cover.previewUrl;
    }

    return (
      <div
        className={cx(baseCle, 'flexRow', {
          selected,
          big: size === SIZE.BIG,
          hover: active,
          isEmpty: data.rowid === 'isEmpty',
        })}
        onClick={onClick}
        style={{ ...style, minHeight: height }}
      >
        {showCoverAndControls && coverCid && (
          <Cover size={coverSize}>
            {coverUrl && !coverError && <img src={coverUrl} onError={() => this.setState({ coverError: true })} />}
          </Cover>
        )}
        <div className="flex overflowHidden">
          <div
            className={cx('title', { Bold: titleIsBold })}
            title={titleText}
            style={{
              color: 'var(--color-text-primary)',
              fontWeight: size === SIZE.BIG ? 'bold' : 'normal',
              lineHeight: showCoverAndControls && !!showControls.length ? '1.5' : '24px',
              marginBottom: showCoverAndControls && !!showControls.length ? 4 : 0,
            }}
          >
            {titleText}
          </div>
          {showCoverAndControls && !!showControls.length && this.renderControls()}
        </div>
        {selected && multiple && (
          <span className={`${baseCle}-selectedIcon`}>
            <Icon icon="done" />
          </span>
        )}
      </div>
    );
  }
}
