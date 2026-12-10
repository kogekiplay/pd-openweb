import { getDefaultCode, telIsValidNumber } from 'ming-ui/components/PhoneNumberInput/util';
import execValueFunction from 'src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/exec';
import * as currencyWords from 'src/utils/domain/control/currencyWords';
import DataFormat, { registerCurrencyWords, registerFormula, registerRelatedStores } from './DataFormatBase';
import * as formula from './formUtils/activeFormula';
import { registerDefaultValueExecutor, registerPhoneValidation } from './formUtils';
import * as relatedStores from './formUtils/relatedStores';

registerFormula(formula);
registerPhoneValidation({ getDefaultCode, telIsValidNumber });
registerDefaultValueExecutor(execValueFunction);
registerRelatedStores(relatedStores);
registerCurrencyWords(currencyWords);

export default DataFormat;
