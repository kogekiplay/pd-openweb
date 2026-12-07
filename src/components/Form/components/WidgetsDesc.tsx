import React from 'react';
import _ from 'lodash';
import { Icon, Linkify } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import { browserIsMobile } from 'src/utils/common';
import { FROM } from '../core/config';

export interface WidgetsDescState {
  isShow: boolean;
}

interface WidgetsDescProps {
  item: { desc?: string | undefined, type?: number | undefined, isSubList?: boolean | undefined };
  from: number;
}

class WidgetsDesc extends React.Component<WidgetsDescProps, WidgetsDescState> {
  declare formcon: HTMLSpanElement | null | undefined;
  declare formconMoreDesc: HTMLSpanElement | null | undefined;
  declare formconBox: HTMLSpanElement | null | undefined;

  constructor(props: WidgetsDescProps) {
    super(props);
    this.state = {
      isShow: false,
    };
  }

  override componentDidMount() {
    if (this.formcon && this.formcon.clientHeight <= 48 && this.formconMoreDesc) {
      this.formconMoreDesc.style.display = 'none';
    }
  }

  override shouldComponentUpdate(nextProps: WidgetsDescProps, nextState: WidgetsDescState) {
    if (
      !_.isEqual(_.pick(nextProps, ['desc']), _.pick(this.props, ['desc'])) ||
      !_.isEqual(_.pick(nextState, ['isShow']), _.pick(this.state, ['isShow']))
    ) {
      return true;
    }

    return false;
  }

  override render() {
    const { item, from } = this.props;
    const { isShow } = this.state;
    const isMobile = browserIsMobile();
    const hintType = _.get(item, 'advancedSetting.hinttype') || '0';
    const hintShowAsText =
      hintType === '0'
        ? _.includes([FROM.NEWRECORD, FROM.PUBLIC_ADD, FROM.H5_ADD, FROM.DRAFT], from) && !item.isSubList
        : hintType === '2';

    if (!item.desc || item.type === 22 || item.type === 10010) {
      return null;
    }

    if (hintShowAsText) {
      return (
        <p className="descBox pAll0 mAll0 mBottom0 mTop6 Font12 textSecondary w100">
          <span className="descTxt" ref={formcon => { this.formconBox = formcon; }}>
            <span
              ref={formcon => { this.formcon = formcon; }}
              className="descText"
              data-toggle-text={isShow ? _l('收起') : _l('更多')}
              style={{ wordBreak: 'normal', overflowWrap: 'break-word' }}
            >
              <Linkify properties={{ target: '_blank' }}>{item.desc}</Linkify>
            </span>
            <span
              ref={formcon => { this.formconMoreDesc = formcon; }}
              className="moreDesc Hand Font12"
              onClick={() => {
                if (!isShow) {
                  if (this.formconBox) this.formconBox.style.maxHeight = '100%';
                } else {
                  if (this.formconBox) this.formconBox.style.maxHeight = '48px';
                }

                this.setState({ isShow: !isShow });
              }}
            >
              {isShow ? _l('收起') : _l('更多')}
            </span>
          </span>
        </p>
      );
    }

    return (
      <span className="descBoxInfo">
        <Tooltip
          title={
            <span
              className="Block"
              style={{
                maxWidth: 230,
                maxHeight: 200,
                overflowY: 'auto',
                color: 'var(--color-text-inverse)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'normal',
                overflowWrap: 'break-word',
              }}
            >
              {item.desc}
            </span>
          }
          trigger={[isMobile ? 'click' : 'hover']}
          placement="topLeft"
          align={{ offset: [-12, 0] }}
        >
          <Icon icon="info_outline" className="pointer Font16 textTertiary mLeft3 InlineBlock" />
        </Tooltip>
      </span>
    );
  }
}

export default WidgetsDesc;
