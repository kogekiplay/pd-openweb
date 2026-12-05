import React from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { LoadDiv } from 'ming-ui';
import type { AppDispatch, RootState } from 'src/redux/types';
import ColumnRulesCon from '../components/columnRules/ColumnRulesCon';
import * as columnRules from '../components/columnRules/redux/actions/columnRules';

class ColumnRules extends React.Component<any, any> {
  override componentDidMount() {
    const { loadColumnRules } = this.props;
    loadColumnRules(this.props);
  }

  override render() {
    const { formSet } = this.props;
    return (
      <React.Fragment>
        {formSet.loading ? (
          <LoadDiv />
        ) : (
          <div className="displayRulesCon">
            <ColumnRulesCon {...this.props} />
          </div>
        )}
      </React.Fragment>
    );
  }
}
const mapStateToProps = (state: RootState) => ({
  formSet: state.formSet,
});
const mapDispatchToProps = (dispatch: AppDispatch) => bindActionCreators(columnRules, dispatch);

export default connect(mapStateToProps, mapDispatchToProps)(ColumnRules);
