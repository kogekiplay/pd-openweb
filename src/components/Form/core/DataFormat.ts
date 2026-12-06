import { getDefaultCode, telIsValidNumber } from 'ming-ui/components/PhoneNumberInput/util';
import DataFormat, { registerFormula, registerRelatedStores } from './DataFormatBase';
import * as formula from './formUtils/activeFormula';
import { registerPhoneValidation } from './formUtils';
import * as relatedStores from './formUtils/relatedStores';

registerFormula(formula);
registerPhoneValidation({ getDefaultCode, telIsValidNumber });
registerRelatedStores(relatedStores);

export default DataFormat;
