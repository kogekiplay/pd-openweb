import createRootWithAntdConfig from 'src/common/theme/createRootWithAntdConfig';
import { isValidPhoneNumber } from 'libphonenumber-js/max';
import _ from 'lodash';
import DialCodePanel from './DialCodePanel';
import { buildCountryOptions, getDefaultCode, parseDialCode, parseFullNumberInput } from './utils';
import type { CountryInput, CountryOption, LocaleTag } from './utils';

const PANEL_WIDTH = 400;
const PANEL_HEIGHT = 445;
const COMPACT_PANEL_MAX_HEIGHT = 300;
const VIEWPORT_GAP = 8;

/**
 * 挂载区号选择的宿主元素。调用点既可能传真正的 <input>，也可能传区号触发区那个 div，
 * 而代码只读 value（都带 ?. 和 || ''）以及 contains/tagName/事件方法。
 * 写成 HTMLInputElement 会让传 div 的那条路报 TS2740，写成 HTMLElement 又没有 value ——
 * 这个交集形状才是调用点的真实契约。
 */
type DialCodeHostElement = HTMLElement & { value?: string; disabled?: boolean };

/** getSelectedCountryData 对外返回的形状，沿用旧 intl-tel-input 的字段名。 */
export interface SelectedCountryData {
  name: string;
  /** 小写 ISO2 */
  iso2: string;
  /** 不带 + 的区号 */
  dialCode: string;
  /** 带 + 的区号 */
  code: string;
}

/** 下拉面板的尺寸参数，_positionPanel() 算完展开给 DialCodePanel。初值是 {}，所以全是可选。 */
interface DialCodePanelLayout {
  panelWidth?: number;
  maxPanelHeight?: number | undefined;
  hideIndexBar?: boolean;
}

/** DialCodeSelectInstance 的构造参数，键名与构造函数里 options.x 的读取点一一对应。 */
export interface DialCodeSelectOptions {
  /** 既可能是真正的 input，也可能是区号触发区那个 div —— 只读 value/contains/tagName */
  dom?: DialCodeHostElement | null;
  /** 外部拿实例用的 ref，构造末尾会写 ref.current = this */
  ref?: { current: DialCodeSelectInstance | null } | null;
  value?: string;
  defaultCountry?: string;
  preferredCountries?: CountryInput[];
  onlyCountries?: CountryInput[];
  locale?: LocaleTag;
  /** 展开面板时读取当前区号（上游 7.4.5）：避免初始化号码覆盖后来的选择；不给就按 value 解析 */
  getCode?: () => string;
  onSelectCode?: (code: string) => void;
}

/** IntlTelInputAdapter 的构造参数，沿用旧 intl-tel-input 的键名。 */
export interface IntlTelInputOptions {
  initialCountry?: string;
  preferredCountries?: CountryInput[];
  onlyCountries?: CountryInput[];
  locale?: LocaleTag;
  /** 是否把区号做成输入框左侧的独立触发区 */
  showDialCodeInput?: boolean;
  /** 区号触发区与输入内容之间的间距，非有限数时回落 24 */
  dialCodeInputGap?: number;
  /** 覆盖默认 placeholder */
  customPlaceholder?: () => string;
}

const normalizeCode = (code: string) => {
  if (!code) return '';
  return String(code).startsWith('+') ? String(code) : `+${code}`;
};

const normalizeValue = (value: string) => String(value || '').trim();

export class DialCodeSelectInstance {
  // 这些字段全部只在构造函数里 this.x = ... 赋值。TS 不把构造函数赋值当作字段声明，
  // 不写这几行每次读取都报 TS2339（本类因此有 101 条）。
  // declare 是纯类型声明，babel 的 TS preset 整行擦除，运行时无影响。
  declare element: DialCodeHostElement | null;
  declare ref: { current: DialCodeSelectInstance | null } | null;
  declare value: string;
  declare defaultCountry: string;
  declare preferredCountries: CountryInput[];
  declare onlyCountries: CountryInput[];
  declare locale: LocaleTag;
  declare getCode: (() => string) | undefined;
  declare onSelectCode: (code: string) => void;
  /** 当前区号，形如 '+86' */
  declare code: string;
  declare isOpen: boolean;
  /** 面板挂载的容器节点，关闭时销毁 */
  declare container: HTMLElement | null;
  declare root: ReturnType<typeof createRootWithAntdConfig> | null;
  declare panelLayout: DialCodePanelLayout;
  declare _onTriggerClick: (event: MouseEvent) => void;
  declare _onTriggerKeydown: (event: KeyboardEvent) => void;
  // 同时注册给 mousedown 与 touchstart（见 _openPanel），触屏上收到的是 TouchEvent；两者都有 target，只用到它
  declare _onOutsideClick: (event: MouseEvent | TouchEvent) => void;
  declare _onEsc: (event: KeyboardEvent) => void;
  declare _onReposition: () => void;
  declare _destroy: () => void;

  constructor(options: DialCodeSelectOptions = {}) {
    this.element = options.dom || null;
    this.ref = options.ref;
    this.value = normalizeValue(options.value || this.element?.value || '');
    this.defaultCountry = String(options.defaultCountry || 'cn').toLowerCase();
    this.preferredCountries = options.preferredCountries || [];
    this.onlyCountries = options.onlyCountries || [];
    this.locale = options.locale;
    this.getCode = options.getCode;
    this.onSelectCode = options.onSelectCode || (() => {});
    this.code = parseDialCode({
      value: this.value,
      defaultCountry: this.defaultCountry,
      currentCode: getDefaultCode(this.defaultCountry),
    });
    this.isOpen = false;
    this.container = null;
    this.root = null;
    this.panelLayout = {};

    this._onTriggerClick = event => {
      event.preventDefault();
      event.stopPropagation();
      this._togglePanel();
    };

    this._onTriggerKeydown = event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      this._togglePanel();
    };

    this._onOutsideClick = event => {
      const target = event.target as Node;
      if (this.element?.contains(target) || this.container?.contains(target)) return;
      this._closePanel();
    };

    this._onEsc = event => {
      if (event.key === 'Escape') {
        this._closePanel();
      }
    };

    this._onReposition = () => {
      if (!this.isOpen) return;
      if (this._positionPanel()) {
        this._renderPanel();
      }
    };

    this._destroy = () => {
      this._closePanel();

      if (this.element) {
        this.element.removeEventListener('click', this._onTriggerClick);
        this.element.removeEventListener('keydown', this._onTriggerKeydown);
      }

      if (this.root) {
        this.root.unmount();
        this.root = null;
      }

      if (this.container?.parentNode) {
        this.container.parentNode.removeChild(this.container);
      }

      this.container = null;
    };

    if (this.element) {
      this.element.addEventListener('click', this._onTriggerClick);
      this.element.addEventListener('keydown', this._onTriggerKeydown);
    }

    if (this.ref && typeof this.ref === 'object') {
      this.ref.current = this;
    }
  }

  _getCurrentValue = (value?: string): string => normalizeValue(value || this.element?.value || this.value);

  _syncCodeByValue = (value?: string): string => {
    const nextCode = parseDialCode({
      value,
      defaultCountry: this.defaultCountry,
      currentCode: this.code || getDefaultCode(this.defaultCountry),
    });

    if (nextCode) {
      this.code = nextCode;
    }

    return nextCode;
  };

  _ensurePanel = () => {
    if (this.container) return;
    const hostDialog = this.element?.closest?.('[role="dialog"][aria-modal="true"]') as HTMLElement | null;
    const hostParent = hostDialog || document.body;
    let computedZIndex = 1050;
    if (hostDialog && typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      let cursor: HTMLElement | null = hostDialog;
      while (cursor && cursor !== document.body) {
        const z = Number.parseInt(window.getComputedStyle(cursor).zIndex || '', 10);
        if (Number.isFinite(z)) {
          computedZIndex = Math.max(computedZIndex, z + 1);
        }
        cursor = cursor.parentElement;
      }
    }
    this.container = document.createElement('div');
    this.container.style.position = 'fixed';
    this.container.style.zIndex = String(computedZIndex);
    hostParent.appendChild(this.container);
    this.root = createRootWithAntdConfig(this.container);
  };

  _positionPanel = () => {
    if (!this.element || !this.container) return undefined;
    const rect = this.element.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
    const renderedPanelHeight = Math.ceil(this.container.firstElementChild?.getBoundingClientRect?.().height || 0);
    const expectedPanelHeight = renderedPanelHeight || PANEL_HEIGHT;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;
    const canFitBelow = spaceBelow >= expectedPanelHeight;
    const canFitAbove = spaceAbove >= expectedPanelHeight;
    const isCompact = (!canFitBelow && !canFitAbove) || viewportWidth < PANEL_WIDTH + VIEWPORT_GAP * 2;
    const panelWidth = Math.min(PANEL_WIDTH, Math.max(0, viewportWidth - VIEWPORT_GAP * 2));
    const panelHeight =
      renderedPanelHeight ||
      (isCompact ? Math.min(COMPACT_PANEL_MAX_HEIGHT, Math.max(0, viewportHeight - VIEWPORT_GAP * 2)) : PANEL_HEIGHT);
    const showAbove = !canFitBelow && (canFitAbove || spaceAbove > spaceBelow);
    const canFitRight = viewportWidth - rect.left >= PANEL_WIDTH;
    const canFitLeft = rect.right >= PANEL_WIDTH;
    const alignLeft = !canFitRight && (canFitLeft || rect.left > viewportWidth - rect.right);
    const maxLeft = Math.max(VIEWPORT_GAP, viewportWidth - panelWidth - VIEWPORT_GAP);
    const rawLeft = alignLeft ? rect.right - panelWidth : rect.left;
    const rawTop = showAbove ? rect.top - panelHeight : rect.bottom;
    const left = Math.min(Math.max(rawLeft, VIEWPORT_GAP), maxLeft);
    const top = Math.min(
      Math.max(rawTop, VIEWPORT_GAP),
      Math.max(VIEWPORT_GAP, viewportHeight - panelHeight - VIEWPORT_GAP),
    );
    const nextLayout = {
      panelWidth,
      maxPanelHeight: isCompact ? panelHeight : undefined,
      hideIndexBar: isCompact,
    };
    const layoutChanged = !_.isEqual(this.panelLayout, nextLayout);

    this.container.style.left = `${left}px`;
    this.container.style.top = `${top}px`;
    this.panelLayout = nextLayout;

    return layoutChanged;
  };

  _positionPanelAfterRender = () => {
    const reposition = () => {
      if (this.isOpen) {
        this._positionPanel();
      }
    };

    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(reposition);
    } else {
      setTimeout(reposition, 0);
    }
  };

  _renderPanel = () => {
    if (!this.root || !this.isOpen) return;
    this.root.render(
      <DialCodePanel
        countryOptions={this.getCountryOptions()}
        code={this.code}
        preferredCountries={this.preferredCountries}
        locale={this.locale}
        {...this.panelLayout}
        onSelectCode={nextCode => {
          this.code = nextCode;
          this.onSelectCode(nextCode);
          this._closePanel();
        }}
      />,
    );
  };

  _openPanel = () => {
    if (!this.element || this.isOpen) return;
    this.isOpen = true;
    this._ensurePanel();
    this._syncCodeByValue(this.getCode?.() || this._getCurrentValue());
    this._positionPanel();
    this._renderPanel();
    this._positionPanelAfterRender();
    document.addEventListener('mousedown', this._onOutsideClick, true);
    document.addEventListener('touchstart', this._onOutsideClick, true);
    document.addEventListener('keydown', this._onEsc, true);
    document.addEventListener('scroll', this._onReposition, true);
    window.addEventListener('resize', this._onReposition, true);
    window.addEventListener('scroll', this._onReposition, true);
  };

  _closePanel = () => {
    if (!this.isOpen) return;
    this.isOpen = false;
    document.removeEventListener('mousedown', this._onOutsideClick, true);
    document.removeEventListener('touchstart', this._onOutsideClick, true);
    document.removeEventListener('keydown', this._onEsc, true);
    document.removeEventListener('scroll', this._onReposition, true);
    window.removeEventListener('resize', this._onReposition, true);
    window.removeEventListener('scroll', this._onReposition, true);
    this.root?.render(<></>);
  };

  _togglePanel = () => {
    if (this.isOpen) {
      this._closePanel();
    } else {
      this._openPanel();
    }
  };

  // 参数写成可选：调用点多数不传（this.getCountryOptions()），
  // 箭头函数的参数默认是【必填】，不加 ? 会报 TS2554「Expected 1 arguments, but got 0」。
  getCountryOptions = (options?: Parameters<typeof buildCountryOptions>[0]): CountryOption[] => {
    return buildCountryOptions({
      preferredCountries: this.preferredCountries,
      onlyCountries: this.onlyCountries,
      locale: this.locale,
      ...(options || {}),
    });
  };

  _getCountryByCode = (code: string) => {
    // 兜底要带类型：写成裸 {} 的话返回类型变成 CountryOption | {}，
    // 调用点读 .localName / .iso2 全部报 TS2339。
    return this.getCountryOptions().find(option => option.code === code) || ({} as CountryOption);
  };

  getSelectedCountryData = value => {
    const currentValue = this._getCurrentValue(value);
    const nextCode = this._syncCodeByValue(currentValue);
    const country = this._getCountryByCode(nextCode);

    return {
      name: country.localName || '',
      iso2: (country.iso2 || '').toLowerCase(),
      dialCode: String(country.dialCode || '').replace(/^\+/, ''),
      code: country.code || nextCode || '',
    };
  };

  getNumber = value => {
    const currentValue = this._getCurrentValue(value);
    if (!currentValue) return '';

    if (currentValue.startsWith('+')) {
      const currentCode = this._syncCodeByValue(currentValue);

      if (currentCode && currentValue.startsWith(currentCode)) {
        return currentValue.slice(currentCode.length).replace(/\s+/g, '');
      }

      return currentValue.replace(/^\+\d{1,4}/, '').replace(/\s+/g, '');
    }

    return currentValue.replace(/\s+/g, '');
  };

  isValidNumber = value => {
    const currentValue = this._getCurrentValue(value);
    if (!currentValue) return false;
    this._syncCodeByValue(currentValue);
    const fullNumber = currentValue.startsWith('+')
      ? currentValue.replace(/\s+/g, '')
      : `${normalizeCode(this.code || getDefaultCode(this.defaultCountry))}${currentValue.replace(/\s+/g, '')}`;
    return !!fullNumber && isValidPhoneNumber(fullNumber);
  };
}

export class IntlTelInputAdapter {
  // 同上，不声明每次读取都报 TS2339（本类因此有 125 条）。
  declare element: DialCodeHostElement | null;
  declare options: IntlTelInputOptions;
  declare locale: LocaleTag;
  /** 为了给触发区定位而临时改过 position 的父节点，销毁时要还原 */
  declare parentElement: HTMLElement | null;
  declare parentPosition: string;
  declare needRestoreParentPosition: boolean;
  declare inputPaddingLeft: string;
  declare dialCodeTrigger: HTMLElement | null;
  declare dialCodeLabel: HTMLElement | null;
  declare showDialCodeInput: boolean;
  declare dialCodeInputGap: number;
  declare defaultCountry: string;
  declare preferredCountries: CountryInput[];
  declare onlyCountries: CountryInput[];
  // 用 ReturnType 而不是另写一份形状：buildCountryOptions 现在还没标返回类型，
  // 写死会和它对不上；这样等 ./utils 标了类型，这里自动跟着精确起来。
  declare countryOptions: ReturnType<typeof buildCountryOptions>;
  declare code: string;
  declare instance: DialCodeSelectInstance;
  declare handleElementInput: (event: Event) => void;

  constructor(element: DialCodeHostElement | null, options: IntlTelInputOptions = {}) {
    this.element = element;
    this.options = options;
    this.locale = options.locale;
    this.parentElement = null;
    this.parentPosition = '';
    this.needRestoreParentPosition = false;
    this.inputPaddingLeft = '';
    this.dialCodeTrigger = null;
    this.dialCodeLabel = null;
    this.showDialCodeInput = !!options.showDialCodeInput && this.element?.tagName === 'INPUT';
    this.dialCodeInputGap = Number.isFinite(options.dialCodeInputGap) ? options.dialCodeInputGap : 24;
    this.defaultCountry = String(options.initialCountry || 'cn').toLowerCase();
    this.preferredCountries = options.preferredCountries || [];
    this.onlyCountries = options.onlyCountries || [];
    this.countryOptions = buildCountryOptions({
      preferredCountries: this.preferredCountries,
      onlyCountries: this.onlyCountries,
      locale: this.locale,
    });
    this.code = parseDialCode({ value: element?.value || '', defaultCountry: this.defaultCountry });

    this.setupDialCodeInput();

    this.instance = new DialCodeSelectInstance({
      dom: this.dialCodeTrigger || element,
      value: element?.value || '',
      defaultCountry: this.defaultCountry,
      preferredCountries: this.preferredCountries,
      onlyCountries: this.onlyCountries,
      locale: this.locale,
      // 展开时读取当前区号，避免初始化号码覆盖后续选择。
      getCode: () => this.code,
      onSelectCode: nextCode => {
        const prevCode = this.code;
        this.code = nextCode;
        this.updateDialCodeInput();
        // 兼容旧 intl-tel-input 事件契约，仅通知现有监听方同步 dialCode/DefaultCountry，不改输入值。
        if (prevCode !== nextCode) {
          this.element?.dispatchEvent(new Event('countrychange', { bubbles: true }));
        }

        this.element?.dispatchEvent(new Event('close:countrydropdown', { bubbles: true }));
      },
    });

    this.handleElementInput = () => {
      if (!this.element) return;
      const nextCode = parseDialCode({
        value: this.getNumber(),
        defaultCountry: this.defaultCountry,
        currentCode: this.code,
      });

      if (nextCode) {
        this.code = nextCode;
        this.updateDialCodeInput();
      }
    };

    if (this.element) {
      this.element.addEventListener('input', this.handleElementInput, true);
      this.element.addEventListener('change', this.handleElementInput, true);
      if (_.isFunction(options.customPlaceholder)) {
        this.element.setAttribute('placeholder', options.customPlaceholder());
      }
    }

    if (this.element?.value) {
      this.setNumber(this.element.value);
    }

    this.updateDialCodeInput();
  }

  _getCountryByCode = (code: string) => {
    return this.countryOptions.find(item => item.code === code) || ({} as CountryOption);
  };

  _getCountryByIso2 = iso2 => {
    return this.countryOptions.find(item => item.iso2 === String(iso2).toUpperCase()) || ({} as CountryOption);
  };

  setupDialCodeInput = () => {
    if (!this.showDialCodeInput || !this.element?.parentElement) return;

    this.parentElement = this.element.parentElement;
    this.parentPosition = this.parentElement.style.position || '';
    this.inputPaddingLeft = this.element.style.paddingLeft || '';

    if (window.getComputedStyle(this.parentElement).position === 'static') {
      this.parentElement.style.position = 'relative';
      this.needRestoreParentPosition = true;
    }

    this.dialCodeTrigger = document.createElement('div');
    this.dialCodeTrigger.className = 'mdIntlTelDialCodeTrigger';
    this.dialCodeTrigger.setAttribute('role', 'button');
    this.dialCodeTrigger.tabIndex = this.element.disabled ? -1 : 0;
    this.dialCodeTrigger.style.cssText = [
      'position:absolute',
      'padding-left:var(--space-3)',
      'top:0',
      'display:flex',
      'align-items:center',
      'gap:var(--space-1)',
      'padding-right:var(--space-1)',
      'cursor:pointer',
      'z-index:2',
      'user-select:none',
      'line-height:normal',
    ].join(';');

    this.dialCodeLabel = document.createElement('span');
    this.dialCodeLabel.className = 'mdIntlTelDialCodeLabel';

    const arrow = document.createElement('span');
    arrow.className = 'mdIntlTelDialCodeArrow';
    arrow.style.cssText = 'font-size:var(--font-xs);line-height:1;';
    arrow.textContent = '▾';

    this.dialCodeTrigger.appendChild(this.dialCodeLabel);
    this.dialCodeTrigger.appendChild(arrow);
    this.parentElement.appendChild(this.dialCodeTrigger);
  };

  updateDialCodeInput = () => {
    if (!this.showDialCodeInput || !this.dialCodeLabel || !this.element) return;

    const inputRect = this.element.getBoundingClientRect();
    const inputHeight = Math.ceil(inputRect.height || this.element.offsetHeight || 0);
    const inputOffsetTop = this.element.offsetTop || 0;

    if (inputHeight > 0) {
      this.dialCodeTrigger.style.top = `${inputOffsetTop}px`;
      this.dialCodeTrigger.style.height = `${inputHeight}px`;
    }

    this.dialCodeLabel.textContent = this.code || getDefaultCode(this.defaultCountry);
    const triggerWidth = Math.ceil(this.dialCodeTrigger?.getBoundingClientRect().width || 0);
    this.element.style.paddingLeft = `${triggerWidth + this.dialCodeInputGap}px`;
  };

  teardownDialCodeInput = () => {
    if (!this.showDialCodeInput || !this.element) return;

    this.element.style.paddingLeft = this.inputPaddingLeft;

    if (this.dialCodeTrigger?.parentNode) {
      this.dialCodeTrigger.parentNode.removeChild(this.dialCodeTrigger);
    }

    this.dialCodeTrigger = null;
    this.dialCodeLabel = null;

    if (this.needRestoreParentPosition && this.parentElement) {
      this.parentElement.style.position = this.parentPosition;
    }

    this.parentElement = null;
    this.needRestoreParentPosition = false;
  };

  getRawInputValue = () => {
    return String(this.element?.value || '').trim();
  };

  getNumber = (inputValue = this.getRawInputValue()) => {
    const raw = String(inputValue || '').trim();
    if (!raw) return '';
    if (raw.startsWith('+')) return raw.replace(/\s+/g, '');
    const localNumber = this.instance.getNumber(raw);
    return `${this.code || getDefaultCode(this.defaultCountry)}${localNumber}`;
  };

  setNumber = (value: string) => {
    const raw = String(value || '').trim();
    const parsed = parseFullNumberInput({
      inputValue: raw,
      defaultCountry: this.defaultCountry,
      fallbackCode: this.code,
    });

    if (parsed) {
      this.code = parsed.code;
      this.updateDialCodeInput();

      if (this.element) {
        this.element.value = parsed.numberValue;
      }

      return parsed.e164;
    }

    this.code = parseDialCode({ value: raw, defaultCountry: this.defaultCountry, currentCode: this.code });
    this.updateDialCodeInput();

    if (this.element) {
      this.element.value = raw.startsWith(this.code) ? raw.slice(this.code.length) : raw;
    }

    return this.getNumber(raw);
  };

  setCountry = iso2 => {
    if (!iso2) return;
    const target = this._getCountryByIso2(iso2);

    if (target.code) {
      this.code = target.code;
      this.updateDialCodeInput();
    }
  };

  setCode = code => {
    if (!code) return;
    this.code = String(code).startsWith('+') ? String(code) : `+${code}`;
    this.updateDialCodeInput();
  };

  getSelectedCountryData = () => {
    const target = this._getCountryByCode(this.code);
    return {
      name: target.localName || '',
      iso2: (target.iso2 || '').toLowerCase(),
      dialCode: String(target.dialCode || '').replace(/^\+/, ''),
    };
  };

  isValidNumber = (value = this.getNumber()) => {
    return this.instance.isValidNumber(value);
  };

  destroy = () => {
    if (this.element) {
      this.element.removeEventListener('input', this.handleElementInput, true);
      this.element.removeEventListener('change', this.handleElementInput, true);
    }

    this.instance?._destroy?.();
    this.teardownDialCodeInput();
  };
}

export const MDIntlTelInput = (element, options = {}) => {
  return new IntlTelInputAdapter(element, options);
};

export default DialCodeSelectInstance;
