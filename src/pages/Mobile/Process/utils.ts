import _ from 'lodash';

interface ProcessQuery {
  apkId?: string | undefined;
  processId?: string | undefined;
  createAccount?: { accountId?: string | undefined } | undefined;
  date?: { startDate?: string | undefined; endDate?: string | undefined } | undefined;
  status?: number | string | undefined;
  companyId?: string | undefined;
  operationType?: string | number | undefined;
}

export const formatQueryParam = (queryParam: ProcessQuery) => {
  const data: Pick<ProcessQuery, 'apkId' | 'processId' | 'status' | 'companyId'> & {
    createAccountId?: string | undefined;
    startDate?: string | undefined;
    endDate?: string | undefined;
    operationType?: number | undefined;
    type?: number | undefined;
  } = {
    apkId: _.get(queryParam, 'apkId'),
    processId: _.get(queryParam, 'processId'),
    createAccountId: _.get(queryParam.createAccount, 'accountId'),
    startDate: _.get(queryParam.date, 'startDate'),
    endDate: _.get(queryParam.date, 'endDate'),
    status: _.get(queryParam, 'status'),
    companyId: _.get(queryParam, 'companyId'),
  };

  if (queryParam.operationType && typeof queryParam.operationType === 'string') {
    let [oType, type] = queryParam.operationType.split('-');
    data.operationType = Number(oType);
    data.type = Number(type);
  }

  return data;
};
