import { useEffect } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import { LoadDiv, ScrollView } from 'ming-ui';
import sheetAjax from 'src/api/worksheet';
import OtherSettings from './OtherSettings';
import { Con } from './style';
import SubmitButtonSettings from './SubmitButtonSettings';

type Props = { worksheetId?: string | undefined; worksheetInfo?: { appId?: string | undefined; views?: readonly import('worksheet/types').WorksheetView[] | undefined } | undefined };

function SubmitFormSetting(props: Props) {
  const { worksheetId } = props;
  const { appId } = _.get(props, 'worksheetInfo') || {};
  const [{ advancedSetting, loading }, setState] = useSetState({
    advancedSetting: {},
    loading: true,
  });

  useEffect(() => {
    if (!appId || !worksheetId) {
      return undefined;
    }

    let active = true;
    setState({ loading: true });
    const request = sheetAjax.getFormSubmissionSettings({ workSheetId: worksheetId, appId: appId });
    request.then(
      res => {
        if (!active) return;
        const { advancedSetting = {} } = res;
        setState({ loading: false, advancedSetting });
      },
      () => {
        // The API reports load failures. Keep the editor gated on a successful response.
      },
    );

    return () => {
      active = false;
      request.abort();
    };
  }, [appId, worksheetId]);

  const onChangeSetting = (data: Record<string, unknown>) => {
    setState({ advancedSetting: { ...advancedSetting, ...data } });
    sheetAjax
      .editWorksheetSetting({
        workSheetId: worksheetId,
        appId: appId,
        advancedSetting: data,
        editAdKeys: Object.keys(data),
      })
      .then(res => {
        if (!res) {
          alert(_l('修改失败，请稍后再试'), 2);
          return;
        }
      });
  };

  if (loading) {
    return <LoadDiv />;
  }

  return (
    <ScrollView>
      <Con className="">
        <h5>{_l('表单标题')}</h5>
        <input
          name="submitFormSetting"
          autoComplete="off"
          type="text"
          className="title mTop12"
          placeholder={_l('创建记录')}
          defaultValue={_.get(advancedSetting, 'title')}
          onBlur={e => {
            onChangeSetting({
              title: e.target.value.trim(),
            });
          }}
        />

        <SubmitButtonSettings {...props} advancedSetting={advancedSetting} onChangeSetting={onChangeSetting} />

        <OtherSettings {...props} advancedSetting={advancedSetting} onChangeSetting={onChangeSetting} />
      </Con>
    </ScrollView>
  );
}

export default SubmitFormSetting;
