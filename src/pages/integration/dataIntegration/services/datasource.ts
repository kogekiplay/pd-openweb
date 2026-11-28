import datasource from '../../api/datasource';
import { connectionRequest, sensitiveRequest } from './sensitiveRequest';

export default {
  ...datasource,
  addDatasource: (args: Record<string, unknown>, options?: ApiOptions) =>
    sensitiveRequest('datasource/addDatasource', args, options),
  test: (args: Record<string, unknown>, options?: ApiOptions) => connectionRequest('datasource/test', args, options),
  updateDatasource: (args: Record<string, unknown>, options?: ApiOptions) =>
    sensitiveRequest('datasource/updateDatasource', args, options),
};
