import { get } from 'lodash';
import moment from 'moment';
import { installUrlCanParse } from './urlCanParsePolyfill';

export function installWebViewBuiltins() {
  const define = (target: object, name: string, value: Function) =>
    Object.defineProperty(target, name, { value, configurable: true, writable: true });
  const relativeIndex = (index: unknown, length: number) => {
    const integer = Math.trunc(+(index as number)) || 0;
    return integer < 0 ? length + integer : integer;
  };

  if (typeof Object.hasOwn !== 'function') {
    define(Object, 'hasOwn', {
      hasOwn(object: object, key: PropertyKey) {
        if (object == null) throw new TypeError('Object.hasOwn requires an object');
        return Object.prototype.hasOwnProperty.call(object, key);
      },
    }.hasOwn);
  }
  if (typeof Array.prototype.at !== 'function') {
    define(Array.prototype, 'at', {
      at(this: ArrayLike<unknown>, index: number) {
        if (this == null) throw new TypeError('Array.prototype.at requires a receiver');
        const length = Math.min(Math.max(Math.trunc(+this.length) || 0, 0), Number.MAX_SAFE_INTEGER);
        const position = relativeIndex(index, length);
        return position >= 0 && position < length ? this[position] : undefined;
      },
    }.at);
    const unscopables = Array.prototype[Symbol.unscopables];
    if (unscopables) {
      Object.defineProperty(unscopables, 'at', { value: true, configurable: true, enumerable: true, writable: true });
    }
  }
  if (typeof String.prototype.at !== 'function') {
    define(String.prototype, 'at', {
      at(this: string, index: number) {
        const text = String.prototype.concat.call(this);
        const position = relativeIndex(index, text.length);
        return position >= 0 && position < text.length ? text[position] : undefined;
      },
    }.at);
  }
}

installUrlCanParse();
installWebViewBuiltins();

function isSameOriginWithTop() {
  try {
    return window.top?.location.origin === window.location.origin;
  } catch {
    // 跨源嵌入无法读取顶层地址，继续使用本地语言缓存。
    return false;
  }
}

/**
 * 安全地将数据存储到本地存储中
 * @param {...any} args - 传递给 localStorage.setItem() 方法的参数
 */
window.safeLocalStorageSetItem = (...args) => {
  try {
    // WebIDL converts null to the text "null"; retain native argument forwarding/coercion.
    window.localStorage.setItem(...(args as [string, string]));
  } catch (err) {
    console.log(err);
  }
};

/**
 * Cookies 写入
 * @param {string} name - Cookie名称
 * @param {string} value - Cookie值
 * @param {Date} expire - 过期时间
 */
window.setCookie = function setCookie(name: string, value, expire) {
  if (get(window, 'md.global.Config.HttpOnly') && name === 'md_pss_id') {
    safeLocalStorageSetItem(name, value);
    return;
  }

  if (window.top !== window.self && name === 'i18n_langtag') {
    safeLocalStorageSetItem(name, value);

    // 同源嵌入优先读取 Cookie，切换语言时也需同步写入。
    if (!isSameOriginWithTop()) return;
  }

  // 过期时间处理
  const expiration = expire ? moment(expire).toDate() : moment().add(10, 'days').toDate();
  const secure = location.protocol.indexOf('https') > -1 ? 'Secure;' : '';
  const cookieString = [
    // 【原来写的是 toGMTString()】那是 Annex B 的遗留别名，规范规定它与 toUTCString
    // 【是同一个函数对象】（实测 Date.prototype.toGMTString === Date.prototype.toUTCString），
    // 输出逐字相同；但它已从 TS 的 lib 声明里移除，所以一直在报 TS2551。
    // 【千万别按编译器的提示改成 toString()】那个提示是按名字相近猜的：
    //   toUTCString() -> 'Wed, 16 Sep 2026 06:30:38 GMT'   ← cookie 要的 RFC 格式
    //   toString()    -> 'Wed Sep 16 2026 14:30:38 GMT+0800 (China Standard Time)'
    // 后者不是合法的 expires 值，浏览器会当成会话 cookie —— 关掉浏览器就掉登录。
    `expires=${expiration.toUTCString()}`,
    'path=/',
    `domain=${document.domain.indexOf('mingdao.com') === -1 ? '' : '.mingdao.com'}`,
    'SameSite=Lax',
  ].join(';');

  document.cookie = `${name}=${escape(value)};${secure}${cookieString}`;
};

/**
 * Cookies 读取
 * @param {string} name - Cookie名称
 * @returns {string|null} - Cookie值
 */
window.getCookie = function getCookie(name: string) {
  if (get(window, 'md.global.Config.HttpOnly') && name === 'md_pss_id') {
    return localStorage.getItem(name) || null;
  }

  const isEmbeddedLanguage = window.top !== window.self && name === 'i18n_langtag';

  if (isEmbeddedLanguage && !isSameOriginWithTop()) {
    return localStorage.getItem(name) || null;
  }

  const cookieRegex = new RegExp(`(^| )${name}=([^;]*)(;|$)`);
  const cookieMatch = document.cookie.match(cookieRegex);

  const cookieValue = cookieMatch ? decodeURIComponent(cookieMatch[2]!) : null;
  return isEmbeddedLanguage ? cookieValue || localStorage.getItem(name) || null : cookieValue;
};

/**
 * Cookies 删除
 * @param {string} name - Cookie名称
 */
window.delCookie = function delCookie(name: string) {
  const cookieValue = getCookie(name);

  if (cookieValue) {
    const cookieOptions = {
      expires: moment().subtract(10, 'seconds').toDate().toUTCString(),
      path: '/',
      domain: document.domain.indexOf('.mingdao.com') !== -1 ? '.mingdao.com' : '',
    };
    document.cookie = `${name}=${cookieValue};expires=${cookieOptions.expires};path=${cookieOptions.path};domain=${cookieOptions.domain}`;
  }
};
