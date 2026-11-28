import React from 'react';
import cx from 'classnames';
import PropTypes from 'prop-types';
import previewAttachments, { transformQiniuUrl } from 'src/components/previewAttachments/previewAttachments';
import { getVotePreviewArgs } from './utils';

/**
 * 单条投票项
 */
class VoteItem extends React.Component<any, any> {
  static override propTypes = {
    voteID: PropTypes.string,
    checked: PropTypes.bool,
    option: PropTypes.object,
    optionType: PropTypes.string,
    changeSelect: PropTypes.func,
  };

  override render() {
    const { voteID, option, optionType, checked, changeSelect, ...restProps } = this.props;
    const itemDomId = voteID + option.optionIndex + Math.random();
    return (
      <li {...restProps}>
        <div className="voteItemContainer">
          <input
            className={cx({
              'with-gap': optionType === 'radio',
              'filled-in': optionType === 'checkbox',
            })}
            defaultChecked={option.selected}
            name={voteID}
            id={itemDomId}
            checked={checked}
            onChange={e => changeSelect(option.optionIndex, e)}
            type={optionType}
          />
          <label htmlFor={itemDomId}>{option.name}</label>
        </div>
        {option.file && option.file !== 'undefined' ? (
          <div
            onClick={() => {
              const { file, ext } = getVotePreviewArgs(option.file);
              previewAttachments(transformQiniuUrl(file, ext ? { ext } : {}));
            }}
          >
            <img className="mTop10 mLeft30" height={90} src={option.thumbnailFile} />
          </div>
        ) : undefined}
      </li>
    );
  }
}

export default VoteItem;
