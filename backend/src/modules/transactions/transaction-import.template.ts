import ExcelJS from 'exceljs';

export interface ImportTemplateOptions {
  accountNames: string[];
  categoryLabels: string[];
}

const SHEET_NAME = 'Transactions';
const LISTS_SHEET_NAME = 'Lists';
const LAST_DATA_ROW = 1000;

const DIRECTIONS = ['spent', 'received'];
const YES_NO = ['yes', 'no'];

// Column order must match the headers the parser resolves (see HEADER_ALIASES).
const COLUMNS = [
  { header: 'Account Name', key: 'account', width: 24 },
  { header: 'Category Label', key: 'category', width: 22 },
  { header: 'Amount', key: 'amount', width: 14 },
  { header: 'Date', key: 'date', width: 14 },
  { header: 'Direction', key: 'direction', width: 14 },
  { header: 'Notes', key: 'notes', width: 32 },
  { header: 'Affects Balance', key: 'affectsBalance', width: 18 },
] as const;

type ColumnKey = (typeof COLUMNS)[number]['key'];

function columnLetter(key: ColumnKey): string {
  return String.fromCharCode('A'.charCodeAt(0) + COLUMNS.findIndex((c) => c.key === key));
}

/**
 * Writes `values` into column `columnIndex` of the Lists sheet and returns the
 * absolute range that data validation can point at. Using a range (instead of an
 * inline "a,b,c" list) keeps names containing commas intact and avoids Excel's
 * 255 character limit on inline lists.
 */
function writeList(
  listsSheet: ExcelJS.Worksheet,
  columnIndex: number,
  title: string,
  values: string[],
): string | null {
  listsSheet.getCell(1, columnIndex).value = title;
  values.forEach((value, i) => {
    listsSheet.getCell(i + 2, columnIndex).value = value;
  });

  if (values.length === 0) return null;

  const letter = String.fromCharCode('A'.charCodeAt(0) + columnIndex - 1);
  return `${LISTS_SHEET_NAME}!$${letter}$2:$${letter}$${values.length + 1}`;
}

function addListValidation(
  sheet: ExcelJS.Worksheet,
  key: ColumnKey,
  source: string | null,
  errorTitle: string,
  error: string,
): void {
  if (!source) return;

  const letter = columnLetter(key);
  for (let row = 2; row <= LAST_DATA_ROW; row += 1) {
    sheet.getCell(`${letter}${row}`).dataValidation = {
      type: 'list',
      allowBlank: key !== 'account' && key !== 'category' && key !== 'direction',
      formulae: [source],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle,
      error,
    };
  }
}

export async function buildImportTemplateBuffer(options: ImportTemplateOptions): Promise<Buffer> {
  const { accountNames, categoryLabels } = options;

  const workbook = new ExcelJS.Workbook();
  // The parser reads the first sheet, so the data sheet must be added first.
  const sheet = workbook.addWorksheet(SHEET_NAME);
  const listsSheet = workbook.addWorksheet(LISTS_SHEET_NAME, { state: 'hidden' });

  sheet.columns = COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.getRow(1).font = { bold: true };

  // Keep dates as plain text so Excel does not reinterpret them per locale.
  sheet.getColumn('date').numFmt = '@';

  const accountRange = writeList(listsSheet, 1, 'Accounts', accountNames);
  const categoryRange = writeList(listsSheet, 2, 'Categories', categoryLabels);
  const directionRange = writeList(listsSheet, 3, 'Directions', DIRECTIONS);
  const yesNoRange = writeList(listsSheet, 4, 'Yes/No', YES_NO);

  addListValidation(
    sheet,
    'account',
    accountRange,
    'Unknown account',
    'Pick an account from the dropdown. Create it in the app first if it is missing.',
  );
  addListValidation(
    sheet,
    'category',
    categoryRange,
    'Unknown category',
    'Pick a category from the dropdown. Create it in the app first if it is missing.',
  );
  addListValidation(sheet, 'direction', directionRange, 'Invalid direction', 'Choose spent or received.');
  addListValidation(sheet, 'affectsBalance', yesNoRange, 'Invalid value', 'Choose yes or no.');

  const amountLetter = columnLetter('amount');
  for (let row = 2; row <= LAST_DATA_ROW; row += 1) {
    sheet.getCell(`${amountLetter}${row}`).dataValidation = {
      type: 'decimal',
      operator: 'greaterThan',
      allowBlank: false,
      formulae: [0],
      showErrorMessage: true,
      errorStyle: 'stop',
      errorTitle: 'Invalid amount',
      error: 'Amount must be a number greater than zero.',
    };
  }

  // Example rows use the user's real accounts and categories so they pass validation.
  if (accountNames.length > 0 && categoryLabels.length > 0) {
    const account = accountNames[0];
    const category = categoryLabels[0];
    sheet.addRows([
      {
        account,
        category,
        amount: 450,
        date: '2026-06-11',
        direction: 'spent',
        notes: 'Example: delete or overwrite this row',
        affectsBalance: 'yes',
      },
      {
        account,
        category: categoryLabels[1] ?? category,
        amount: 200,
        date: '2026-06-05',
        direction: 'received',
        notes: 'Example: tracked only, no balance change',
        affectsBalance: 'no',
      },
    ]);
  }

  const output = await workbook.xlsx.writeBuffer();
  return Buffer.from(output);
}
