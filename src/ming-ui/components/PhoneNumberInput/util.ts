import _ from 'lodash';
import { MDIntlTelInput } from './DialCodeSelect';

export { getDefaultCode } from './DialCodeSelect/utils';

export const specialTelVerify = (value?: string | null) => {
  // 香港 OFCA 2026-11-03 已分配的补充号段，5251 按业务要求放行。
  return /\+61\d{9,10}$|\+861[3-9]\d{9}$|\+84\d{9,10}$|^\+852(?:3849|406[0-3]|5251|7104|555[01]|845[01])\d{4}$/.test(
    value || '',
  );
};

export const getDefaultCountry = () => {
  return window.localStorage.getItem('DefaultCountry') || _.get(md, 'global.Config.DefaultRegion') || 'cn';
};

export const getPhoneInputLocale = () => {
  return getCookie('i18n_langtag') || window.getDefaultLangKey();
};

export const getPreferredCountries = () => {
  return _.get(md, 'global.Config.DefaultConfig.preferredCountries') || [getDefaultCountry()];
};

export const createIntlTelInput = (element: Parameters<typeof MDIntlTelInput>[0], options: Parameters<typeof MDIntlTelInput>[1] = {}) => {
  return MDIntlTelInput(element, {
    initialCountry: getDefaultCountry(),
    preferredCountries: getPreferredCountries(),
    locale: getPhoneInputLocale(),
    ...options,
  });
};

type PhoneInputWindow = Window & { initIntlTelInput?: ReturnType<typeof createIntlTelInput> };

export const initIntlTelInput = () => {
  if ((window as PhoneInputWindow).initIntlTelInput) {
    return (window as PhoneInputWindow).initIntlTelInput!;
  }

  const con = document.createElement('div');
  const input = document.createElement('input');
  con.style.display = 'none';
  con.appendChild(input);
  document.body.appendChild(con);

  (window as PhoneInputWindow).initIntlTelInput = createIntlTelInput(input);

  return (window as PhoneInputWindow).initIntlTelInput!;
};

export const telIsValidNumber = (value: string) => {
  const iti = initIntlTelInput();
  iti.setNumber(value);

  return iti.isValidNumber() && _.get(iti.getSelectedCountryData(), 'dialCode') === '86'
    ? specialTelVerify(_.startsWith(value, '+86') ? value : '+86' + value)
    : iti.isValidNumber() || specialTelVerify(value);
};
