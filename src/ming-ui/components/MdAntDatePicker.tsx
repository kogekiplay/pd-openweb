import { forwardRef } from 'react';
import en_US from 'antd/es/date-picker/locale/en_US';
import ja_JP from 'antd/es/date-picker/locale/ja_JP';
import zh_CN from 'antd/es/date-picker/locale/zh_CN';
import zh_TW from 'antd/es/date-picker/locale/zh_TW';
import styled from 'styled-components';
import { DatePicker } from './mdAntPickers';

const lang = getCookie('i18n_langtag') || window.getDefaultLangKey();
const datePickerLocale = { en: en_US, ja: ja_JP, 'zh-Hans': zh_CN, 'zh-Hant': zh_TW }[lang] || en_US;

const Comp = styled(DatePicker)`
  width: 100%;
  box-shadow: none !important;
  outline: none !important;
  * {
    box-shadow: none !important;
    outline: none !important;
  }
`;

const MdAntDatePicker = (
  props: React.ComponentPropsWithoutRef<typeof DatePicker>,
  ref: React.ForwardedRef<React.ComponentRef<typeof DatePicker>>,
) => {
  return <Comp ref={ref} locale={datePickerLocale} {...props} />;
};

export default forwardRef(MdAntDatePicker) as React.ForwardRefExoticComponent<
  Record<string, ApiPayload> & React.RefAttributes<ApiPayload>
>;
