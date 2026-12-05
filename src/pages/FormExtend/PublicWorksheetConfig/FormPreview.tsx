import React from 'react';
import _ from 'lodash';
import PropTypes from 'prop-types';
import { SYS_CONTROLS_WORKFLOW } from 'src/pages/widgetConfig/config/widget.js';
import { isOldSheetList } from 'src/pages/widgetConfig/util';
import type { FormControl } from 'src/utils/controlTypes';
import PublicFormDisplay from '../../widgetConfig/widgetDisplay/publicFormDisplay';

export default class FormPreview extends React.Component<any, any> {
  static override propTypes = {
    controls: PropTypes.arrayOf(PropTypes.shape({})),
    onChange: PropTypes.func,
    onHideControl: PropTypes.func,
  };

  static defaultProps = {
    controls: [],
    onChange: () => {},
    onHideControl: () => {},
  };

  constructor(props: FormPreview['props']) {
    super(props);
    this.state = {};
  }

  override render() {
    const { advancedSetting, controls, onChange, onHideControl } = this.props;
    return (
      <div className="customWidgetForWorksheetWrap publicWorksheetForm">
        <PublicFormDisplay
          styleInfo={{ info: advancedSetting }}
          controls={controls
            .filter((c: FormControl) => !_.includes(SYS_CONTROLS_WORKFLOW.concat(['rowid']), c.controlId))
            .map((item: FormControl) => {
              // 公开表单关联多条列表(旧)改成卡片显示，让配置能随意拖动
              if (isOldSheetList(item)) {
                return { ...item, advancedSetting: Object.assign({}, item.advancedSetting, { showtype: '1' }) };
              }

              return item;
            })}
          fromType="public"
          onChange={(newControls, hidedControlId) => {
            if (hidedControlId) {
              onHideControl(hidedControlId);
            } else {
              onChange(newControls);
            }
          }}
        />
      </div>
    );
  }
}
