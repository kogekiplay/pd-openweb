import { getDefaultCode, telIsValidNumber } from 'ming-ui/components/PhoneNumberInput/util';
import * as currencyWords from 'src/utils/domain/control/currencyWords';
import DataFormat, { registerCurrencyWords, registerFormula, registerRelatedStores } from './DataFormatBase';
import * as formula from './formUtils/activeFormula';
import { registerPhoneValidation } from './formUtils';
import * as relatedStores from './formUtils/relatedStores';

registerFormula(formula);
registerPhoneValidation({ getDefaultCode, telIsValidNumber });
registerRelatedStores(relatedStores);
registerCurrencyWords(currencyWords);

export default DataFormat;
