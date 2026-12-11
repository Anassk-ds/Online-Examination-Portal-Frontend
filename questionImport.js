// Bulk-import multiple-choice questions from a CSV file (Excel -> Save As -> CSV).
// Columns: question, optionA, optionB, optionC, optionD, correct, marks
// "correct" is A, B, C or D (1-4 also works). "marks" is optional and defaults to 1.

export const TEMPLATE_CSV = [
  'question,optionA,optionB,optionC,optionD,correct,marks',
  'Which language runs in the browser?,Python,JavaScript,C,Java,B,1',
  '"What is 2 + 2, in decimal?",3,4,5,6,B,1',
  'Which HTML tag creates a hyperlink?,<a>,<p>,<div>,<img>,A,2'
].join('\r\n');

// Small CSV reader that understands quoted fields, commas/newlines inside quotes and "" escapes.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const source = text.replace(/^\uFEFF/, ''); // strip the BOM Excel adds

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inQuotes) {
      if (ch === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field); field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

// Returns { questions, errors }. Bad rows are skipped and reported by row number.
export function parseQuestionCsv(text, makeEmptyQuestion) {
  const rows = parseCsv(text);
  const questions = [];
  const errors = [];
  if (rows.length === 0) return { questions, errors: ['The file is empty.'] };

  // Skip the header row if the first cell says "question"
  const hasHeader = /^question/i.test(rows[0][0].trim());
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const firstRowNumber = hasHeader ? 2 : 1;

  dataRows.forEach((cells, i) => {
    const rowNumber = firstRowNumber + i;
    const [text, a, b, c, d, correctRaw = '', marksRaw = ''] = cells.map((cell) => cell.trim());

    if (!text) return errors.push(`Row ${rowNumber}: question text is empty.`);
    if (!a || !b) return errors.push(`Row ${rowNumber}: needs at least option A and option B.`);

    const letter = ({ 1: 'A', 2: 'B', 3: 'C', 4: 'D' }[correctRaw] || correctRaw.toUpperCase());
    if (!['A', 'B', 'C', 'D'].includes(letter)) {
      return errors.push(`Row ${rowNumber}: "correct" must be A, B, C or D.`);
    }
    const options = { A: a, B: b, C: c, D: d };
    if (!options[letter]) return errors.push(`Row ${rowNumber}: the correct option ${letter} is empty.`);

    const marks = marksRaw === '' ? 1 : Number(marksRaw);
    if (!(marks > 0)) return errors.push(`Row ${rowNumber}: marks must be a number greater than 0.`);

    questions.push({
      ...makeEmptyQuestion(),
      type: 'mcq',
      text,
      optionA: a,
      optionB: b,
      optionC: c || '',
      optionD: d || '',
      correct: letter,
      marks
    });
  });

  return { questions, errors };
}

export function downloadTemplate() {
  const blob = new Blob(['\uFEFF' + TEMPLATE_CSV], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'questions-template.csv';
  link.click();
  URL.revokeObjectURL(url);
}
