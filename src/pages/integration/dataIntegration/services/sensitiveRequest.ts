import JSEncrypt from 'jsencrypt';
import { cloneDeep } from 'lodash';
import base, { controllerName } from '../../api/base';
import { isUnauthorizedError } from 'src/utils/services/request/error';

type Payload = Record<string, unknown>;
type Options = ApiOptions & { isAggTable?: boolean };
type PasswordField = 'password' | 'sshPwd';
type Key = { enabled: false } | { enabled: true; id: string; expiresAfter: number; encryptor: JSEncrypt };
type EnabledKey = Extract<Key, { enabled: true }>;
type KeyEntry = { cached?: { key: EnabledKey; expiresAt: number }; pending?: Promise<Key> };
type Abortable<T> = Promise<T> & { abort(): void };

const keyCache = new Map<string, KeyEntry>();
const sslPasswordFields = ['trustStorePwd', 'keyStorePwd', 'keyPrivatePwd'] as const;
const cipherPrefix = 'ENC:1:';

function record(value: unknown): Payload | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Payload) : undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((message): message is string => Boolean(text(message))) : [];
}

function requestError(response: Payload | undefined, fallback: string) {
  const data = record(response?.['data']);
  const errorMsgList = strings(data?.['errorMsgList']);
  const message =
    text(response?.['msg']) || errorMsgList[0] || text(data?.['errorMsg']) || text(response?.['exception']) || fallback;
  return Object.assign(new Error(message), { errorCode: response?.['state'], errorMessage: message, errorMsgList });
}

export function getSensitiveRequestErrorMessages(error: unknown, fallback: string): string[] {
  const details = record(error);
  if (details?.['name'] === 'AbortError' || isUnauthorizedError(error)) return [];
  const messages = strings(details?.['errorMsgList']);
  return messages.length ? messages : [text(details?.['errorMessage']) || fallback];
}

function abortError(): DOMException {
  return new DOMException('Request aborted', 'AbortError');
}

function checkAborted(signal: AbortSignal): void {
  if (signal.aborted) throw abortError();
}

function awaitRequest<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(abortError());
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    void pending.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

async function request(server: string, path: string, args: Payload, options: Options = {}) {
  try {
    const response: unknown = await mdyAPI(controllerName, path.replace('/', ''), args, {
      ...options,
      customParseResponse: true,
      silent: true,
      ajaxOptions: {
        ...options.ajaxOptions,
        url: server + path,
        type: path === 'crypto/publicKey' ? 'GET' : 'POST',
        contentType: 'application/json',
      },
    });
    return record(response);
  } catch (error) {
    if (options.abortController) checkAborted(options.abortController.signal);
    const unauthorized = isUnauthorizedError(error);
    if (unauthorized && !/^localhost:/.test(location.host) && !window.isPublicApp) {
      const { navigateToLogin } = await import('src/router/navigateTo');
      navigateToLogin({ needSecondCheck: true });
    }

    const errorMessage = _l('请求失败，请稍后重试');
    throw Object.assign(new Error(errorMessage), {
      errorCode: unauthorized ? 401 : record(error)?.['status'],
      errorMessage,
    });
  }
}

function validateKey(data: unknown): Key {
  const key = record(data);
  if (key?.['enabled'] === false) return { enabled: false };
  if (
    key?.['enabled'] !== true ||
    key['algorithm'] !== 'RSA' ||
    key['transformation'] !== 'RSA/ECB/PKCS1Padding' ||
    key['keySize'] !== 2048 ||
    key['cipherPrefix'] !== cipherPrefix ||
    typeof key['keyId'] !== 'string' ||
    !/^[a-f0-9]{32}$/.test(key['keyId']) ||
    typeof key['publicKey'] !== 'string' ||
    !key['publicKey'] ||
    typeof key['expireSeconds'] !== 'number' ||
    !Number.isFinite(key['expireSeconds']) ||
    key['expireSeconds'] <= 0
  ) {
    throw requestError(undefined, _l('加密公钥或加密协议无效，请稍后重试'));
  }

  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(key['publicKey']);
  const modulus = Reflect.get(encryptor.getKey(), 'n') as { bitLength(): number } | null;
  if (modulus?.bitLength() !== 2048) {
    throw requestError(undefined, _l('加密公钥无效，请稍后重试'));
  }
  return { enabled: true, id: key['keyId'], expiresAfter: key['expireSeconds'], encryptor };
}

function getPublicKey(server: string, invalidKeyId?: string): Promise<Key> {
  const entry = keyCache.get(server) || {};
  keyCache.set(server, entry);
  if (entry.cached?.key.id === invalidKeyId) delete entry.cached;
  if (entry.cached && Date.now() < entry.cached.expiresAt) return Promise.resolve(entry.cached.key);
  if (entry.pending) return entry.pending;

  const startedAt = Date.now();
  entry.pending = request(server, 'crypto/publicKey', {})
    .then(response => {
      if (response?.['state'] !== 1) throw requestError(response, _l('获取加密公钥失败，请稍后重试'));
      const key = validateKey(response['data']);
      if (key.enabled) {
        entry.cached = { key, expiresAt: startedAt + Math.max(0, key.expiresAfter - 5) * 1000 };
      }
      return key;
    })
    .finally(() => {
      delete entry.pending;
    });
  return entry.pending;
}

function encryptField(value: unknown, key: EnabledKey): unknown {
  if (value == null || value === '' || value === '************') return value;
  if (typeof value !== 'string') throw requestError(undefined, _l('密码格式不正确'));
  if (/[\uD800-\uDFFF]/.test(value)) throw requestError(undefined, _l('密码包含当前加密方式不支持的字符'));
  if (new TextEncoder().encode(value).length > 245) {
    throw requestError(undefined, _l('密码超过加密长度限制（245字节）'));
  }
  const encrypted = key.encryptor.encrypt(value);
  if (!encrypted) throw requestError(undefined, _l('敏感信息加密失败，请稍后重试'));
  return `${cipherPrefix}${key.id}:${encrypted}`;
}

function encryptPayload(payload: Payload, key: Key, passwordField: PasswordField): Payload {
  const result = cloneDeep(payload);
  if (!key.enabled) return result;
  const encrypt = (target: Payload, name: string) => {
    if (Object.prototype.hasOwnProperty.call(target, name)) target[name] = encryptField(target[name], key);
  };
  encrypt(result, passwordField);
  const extraParams = record(result['extraParams']);
  if (passwordField === 'password' && extraParams) {
    sslPasswordFields.forEach(field => encrypt(extraParams, field));
  }
  return result;
}

export function sensitiveRequest(
  path: string,
  args: Payload,
  options: Options = {},
  passwordField: PasswordField = 'password',
): Abortable<unknown> {
  const controller = options.abortController || new AbortController();
  const { signal } = controller;
  const server = `${base.server(options).replace(/\/+$/, '')}/`;
  const payload = cloneDeep(args);

  const submit = async () => {
    checkAborted(signal);
    let key = await awaitRequest(getPublicKey(server), signal);
    const send = () => {
      checkAborted(signal);
      return awaitRequest(
        request(server, path, encryptPayload(payload, key, passwordField), { ...options, abortController: controller }),
        signal,
      );
    };

    let response = await send();
    if (key.enabled && (response?.['state'] === 90001 || response?.['state'] === 90003)) {
      key = await awaitRequest(getPublicKey(server, key.id), signal);
      response = await send();
    }
    checkAborted(signal);
    if (response?.['state'] === 1) return response['data'];
    throw requestError(response, _l('请求失败，请稍后重试'));
  };

  return Object.assign(submit(), { abort: () => controller.abort() });
}

export function connectionRequest(path: string, args: Payload, options?: Options, passwordField?: PasswordField) {
  const request = sensitiveRequest(path, args, options, passwordField);
  const result = request.then(value => {
    const data = record(value);
    return {
      isSucceeded: data?.['isSucceeded'] === true,
      id: text(data?.['id']),
      errorMsgList: strings(data?.['errorMsgList']),
    };
  });
  return Object.assign(result, { abort: request.abort });
}
