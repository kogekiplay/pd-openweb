import { useEffect, useState } from 'react';
import { useSetState } from 'react-use';
import _ from 'lodash';
import { v4 as uuidv4 } from 'uuid';
import { Dialog } from 'ming-ui';
import { checkConditionCanSave } from 'src/pages/FormSet/components/columnRules/config';
import ApiSearchConfig from '../../../ApiSearchConfig';
import { CustomActionWrap } from '../../style';
import type { FormControl } from 'src/utils/controlTypes';

interface OperationFlowState {
  advancedSetting: Record<string, unknown> & { requestmap?: unknown };
  filterItems: unknown[];
  dataSource: string | undefined;
  visible: boolean;
}

interface OperationFlowProps {
  actionData?: { advancedSetting?: Record<string, unknown>; dataSource?: string; filterItems?: unknown[] } | undefined;
  data?: FormControl | undefined;
  handleOk?: ((data: object) => void) | undefined;
  fromCustomFilter?: boolean | undefined;
  allControls?: FormControl[] | undefined;
}

export default function OperationFlow(props: OperationFlowProps) {
  const { actionData = {}, data, handleOk, fromCustomFilter, allControls = [] } = props;
  const [{ advancedSetting, dataSource, filterItems, visible }, setState] = useSetState<OperationFlowState>({
    advancedSetting: actionData.advancedSetting || {},
    filterItems: actionData.filterItems || [],
    dataSource: actionData.dataSource || '',
    visible: true,
  });
  const [requestControls, setControls] = useState<FormControl[]>([]);

  useEffect(() => {
    setState({
      advancedSetting: actionData.advancedSetting || {},
      filterItems: actionData.filterItems || [],
      dataSource: actionData.dataSource || '',
    });
  }, []);

  const canSave = () => {
    const requestMap = safeParse(advancedSetting.requestmap || '[]');
    const canSaveRequest = _.every(requestMap, item => {
      if (
        _.get(
          _.find(requestControls, r => r.controlId === item.id),
          'required',
        )
      ) {
        const defSource = safeParse(item.defsource);
        return _.some(defSource, d => _.get(d, 'cid') || _.get(d, 'staticValue'));
      }

      return true;
    });
    const canSaveFilter = checkConditionCanSave(filterItems);
    return fromCustomFilter ? dataSource && canSaveFilter && canSaveRequest : dataSource && canSaveRequest;
  };

  return (
    <Dialog
      width={560}
      visible={visible}
      okDisabled={!canSave()}
      className="SearchWorksheetDialog"
      title={_l('调封装业务流程')}
      overlayClosable={false}
      onCancel={() => setState({ visible: false })}
      onOk={() => {
        handleOk!({
          ...actionData,
          advancedSetting: { ...advancedSetting, apiEventId: uuidv4() },
          dataSource,
          ...(fromCustomFilter ? { filterItems } : {}),
        });
        setState({ visible: false });
      }}
    >
      <CustomActionWrap className="customApiDialog">
        <ApiSearchConfig
          {...props}
          fromCustom={true}
          allControls={allControls}
          fromCustomEventApi={true}
          fromOperationFlow={true}
          setControls={setControls}
          data={{ ...data, type: 49, advancedSetting, dataSource, filterItems }}
          handleFilters={(value: unknown[]) => setState({ filterItems: value })}
          onChange={(newData: Partial<FormControl>) => {
            setState({
              advancedSetting: {
                ..._.pick(newData.advancedSetting, ['requestmap', 'responsemap', 'authaccount']),
              },
              dataSource: newData.dataSource,
            });
          }}
        />
      </CustomActionWrap>
    </Dialog>
  );
}
