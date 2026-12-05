import JSEncrypt from 'jsencrypt';
import moment from 'moment';
import { PUBLIC_KEY } from 'src/utils/enum';

// 加密
export const encrypt = (text: unknown) => {
  if (typeof text === 'symbol') throw new TypeError('Cannot convert a Symbol value to a string');
  const encrypt = new JSEncrypt();
  encrypt.setPublicKey(PUBLIC_KEY);
  return encrypt.encrypt(
    JSON.stringify({
      expire: moment().utc().valueOf(),
      data: encodeURIComponent(String(text)),
    }),
  );
};
