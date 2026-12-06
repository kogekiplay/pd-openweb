import DataFormat, { registerFormula, registerRelatedStores } from './DataFormatBase';
import * as formula from './formUtils/activeFormula';
import * as relatedStores from './formUtils/relatedStores';

registerFormula(formula);
registerRelatedStores(relatedStores);

export default DataFormat;
