import { Fragment, useEffect, useLayoutEffect, useState } from 'react';
import _ from 'lodash';
import { Dropdown, LoadDiv } from 'ming-ui';
import homeAppApi from 'src/api/homeApp';
import processApi from 'src/pages/workflow/api/process';
import processVersionApi from 'src/pages/workflow/api/processVersion';
import customApi from 'statistics/api/custom';
import selectPBPDialog from 'src/pages/workflow/components/selectPBPDialog';
import ProcessInput from './ProcessInput';

const otherPBC = [
  {
    text: _l('其它应用下的封装业务流程'),
    value: 'other',
    className: 'textSecondary',
  },
];

export default function SelectProcess(props: any) {
  const { appId, projectId, btnSetting, setBtnSetting } = props;
  const { id: buttonId, processId, config = {} } = btnSetting;

  const [processList, setProcessList] = useState<{ text: string; value: string }[]>([]);
  const [inputList, setInputList] = useState<{ text: string; value: string; required?: boolean }[]>([]);
  const [otherAppProcess, setOtherAppProcess] = useState<{
    appName?: string | undefined;
    processName?: string | undefined;
  } | null>(null);
  const [processLoading, setProcessLoading] = useState(true);

  const shouldLoadList = _.get(btnSetting, ['config', 'text']) === 2 || btnSetting.action === 6;
  useEffect(() => {
    setProcessList([]);
    if (!shouldLoadList) return undefined;

    let active = true;
    processVersionApi
      .list({ relationId: appId, processListType: 10 })
      .then(data => {
        if (!active) return;
        const { processList = [] } = data[0] || {};
        setProcessList(processList.map(({ name, id }: { name: string; id: string }) => ({ text: name, value: id })));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [appId, shouldLoadList]);

  useLayoutEffect(() => {
    let active = true;
    setInputList([]);
    setOtherAppProcess(null);
    setProcessLoading(!!processId);

    const loadProcess = async () => {
      if (!processId) return;
      let { inputs = [], inputsIsEdit } = config;
      if (!inputsIsEdit) {
        inputs = await customApi.transformControlValue({ companyId: projectId, controls: inputs });
        if (!active) return;
      }

      const data = await processApi.getProcessApiInfo({ processId });
      if (!active) return;
      const processInputs = data.inputs.filter(
        (item: { type: number; dataSource?: unknown }) =>
          [2, 6, 9, 16, 26, 27, 36, 48].includes(item.type) && !item.dataSource,
      );

      if (data.relationId !== appId) {
        homeAppApi.getApp({ appId: data.relationId }).then(
          app => {
            if (active) setOtherAppProcess({ appName: app.name, processName: data.name });
          },
          () => {},
        );
      }

      setInputList(
        processInputs.map((item: { controlName: string; controlId: string; required?: boolean | undefined }) => ({
          text: item.controlName,
          value: item.controlId,
          ...(item.required === undefined ? {} : { required: item.required }),
        })),
      );
      setBtnSetting({
        ...btnSetting,
        config: {
          ...config,
          inputsIsEdit: true,
          inputs: processInputs.map((item: { controlId: string }) => {
            const input = _.find(inputs, { controlId: item.controlId });
            return { ...item, value: input ? input.value : [] };
          }),
        },
      });
      setProcessLoading(false);
    };

    void loadProcess().catch(() => {
      if (active) setProcessLoading(false);
    });
    return () => {
      active = false;
    };
  }, [buttonId, processId, appId]);

  const changeProcessId = (value: any) => {
    setOtherAppProcess(null);
    setBtnSetting({
      ...btnSetting,
      processId: value,
      config: {
        ...config,
        inputs: [],
      },
    });
  };

  return (
    <Fragment>
      <div className="settingItem">
        <div className="settingTitle">{_l('选择业务流程')}</div>
        <Dropdown
          border
          openSearch
          value={processId}
          data={[processList, otherPBC]}
          renderTitle={
            otherAppProcess
              ? () => (
                  <Fragment>
                    <span>{otherAppProcess.processName}</span>
                    <span className="textSecondary mLeft5">{`(${otherAppProcess.appName})`}</span>
                  </Fragment>
                )
              : undefined
          }
          onChange={value => {
            if (value === processId) return;
            if (value === 'other') {
              selectPBPDialog({ appId, companyId: projectId, onOk: (data: any) => changeProcessId(data.selectPBCId) });
            } else {
              changeProcessId(value);
            }
          }}
          style={{ width: '100%', background: 'var(--color-background-primary)' }}
          menuStyle={{ width: '100%' }}
          placeholder={_l('请选择业务流程')}
          noData={_l('暂无业务流程，请先在应用里创建')}
        />
      </div>
      {processLoading ? (
        <LoadDiv />
      ) : (
        inputList.map(item => (
          <ProcessInput
            key={item.value}
            projectId={projectId}
            item={item}
            action={btnSetting.action}
            inputData={_.find(_.get(btnSetting, ['config', 'inputs']) || [], { controlId: item.value }) || []}
            onChange={value => {
              const inputs = _.get(btnSetting, ['config', 'inputs']) || [];
              const newInputs = inputs.map((input: any) => {
                if (input.controlId === item.value) {
                  return { ...input, value };
                } else {
                  return input;
                }
              });
              setBtnSetting({
                ...btnSetting,
                config: {
                  ...config,
                  inputsIsEdit: true,
                  inputs: newInputs,
                },
              });
            }}
          />
        ))
      )}
    </Fragment>
  );
}
