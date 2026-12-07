import React from 'react';
import { shallowEqual } from 'react-redux';
import cx from 'classnames';
import PropTypes from 'prop-types';

interface EditableBlockProps {
  [key: string]: any;
  value?: any;
  validateFileName?: any;
  onChange?: any;
  ext?: any;
  className?: string;
  canEdit?: boolean | undefined;
}

interface EditableBlockState {
  [key: string]: any;
  value?: any;
  value2?: any;
  isEditing?: boolean;
}

class EditableBlock extends React.Component<EditableBlockProps, EditableBlockState> {
  declare inputFileName: HTMLInputElement | null | undefined;

  static override propTypes = {
    value: PropTypes.string,
    className: PropTypes.string,
    onChange: PropTypes.func,
    canEdit: PropTypes.bool,
    validateFileName: PropTypes.func,
    ext: PropTypes.string,
  };

  constructor(props: EditableBlock['props']) {
    super(props);

    this.state = {
      value: props.value,
      value2: props.value,
      isEditing: false,
    };
  }

  override componentDidUpdate(prevProps: EditableBlock['props']) {
    if (!shallowEqual(prevProps, this.props)) {
      this.setState({
        value: this.props.value,
        value2: this.props.value,
      });
    }
  }

  renameHandle() {
    const value = this.state.value;

    if (!this.props.validateFileName(value)) {
      this.inputFileName!.focus();
      return false;
    }

    if (value !== this.state.value2) {
      this.props.onChange(value);
    }

    this.setState({
      isEditing: false,
    });
    return undefined;
  }

  override render() {
    const isEditing = this.state.isEditing;
    const extOfShow = this.props.ext === '.' ? '' : this.props.ext;
    return (
      <div className={cx('editableBlock', this.props.className)}>
        <span
          className={cx('content', {
            hide: isEditing,
          })}
          title={this.state.value + extOfShow}
          onClick={() => {
            if (!this.props.canEdit) {
              return;
            }

            this.setState(
              {
                isEditing: true,
              },
              () => {
                this.inputFileName!.focus();
              },
            );
          }}
        >
          <span className="fileName ellipsis">{this.state.value}</span>
          {extOfShow}
        </span>
        <input
          name="editableBlockEditableBlock"
          autoComplete="off"
          ref={input => {
            this.inputFileName = input;
          }}
          type="text"
          className={cx({
            hide: !isEditing,
          })}
          value={this.state.value}
          onChange={e => {
            this.setState({
              value: e.target.value,
            });
          }}
          onBlur={this.renameHandle.bind(this)}
          onKeyDown={evt => {
            if (evt.keyCode === 13) {
              (evt.target as HTMLElement).blur();
            }

            evt.stopPropagation();
            evt.nativeEvent.stopImmediatePropagation();
          }}
        />
      </div>
    );
  }
}

export default EditableBlock;
