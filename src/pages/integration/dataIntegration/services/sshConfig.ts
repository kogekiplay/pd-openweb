import sshConfig from '../../api/sshConfig';
import { connectionRequest } from './sensitiveRequest';

export default {
  ...sshConfig,
  addSshConfig: (args: Record<string, unknown>, options?: ApiOptions) =>
    connectionRequest('sshConfig/addSshConfig', args, options, 'sshPwd'),
  test: (args: Record<string, unknown>, options?: ApiOptions) =>
    connectionRequest('sshConfig/test', args, options, 'sshPwd'),
  updateSshConfig: (args: Record<string, unknown>, options?: ApiOptions) =>
    connectionRequest('sshConfig/updateSshConfig', args, options, 'sshPwd'),
};
