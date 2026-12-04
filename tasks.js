// Daily data-entry tasks. The same user on the same day always gets the same 20 tasks.
// Answers are checked in the browser. The daily limit (20 tasks, 15 coins each) is enforced by firestore.rules.

function makeRng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  let a = h >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const fmtIn = (n) => n.toLocaleString('en-IN');
function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function distinct(r, n, lo, hi) {
  const s = new Set();
  while (s.size < n) { s.add(ri(r, lo, hi)); }
  return Array.from(s);
}

const FIRST = ['Amit', 'Neha', 'Rahul', 'Priya', 'Sanjay', 'Kavita', 'Vikram', 'Anjali', 'Rohit', 'Meera', 'Arjun', 'Pooja', 'Imran', 'Sunita'];
const LAST = ['Sharma', 'Verma', 'Patel', 'Singh', 'Khan', 'Gupta', 'Mehta', 'Nair', 'Reddy', 'Joshi', 'Das', 'Iyer'];
const CITY = ['Pune', 'Jaipur', 'Lucknow', 'Indore', 'Surat', 'Patna', 'Nagpur', 'Kochi', 'Bhopal', 'Ranchi'];
const ITEM = ['Notebook', 'Stapler', 'File folder', 'Marker pen', 'Printer paper', 'Ink cartridge', 'Desk lamp', 'Mouse pad'];
const PHRASE = ['data entry operator', 'quarterly report', 'customer database', 'invoice register', 'spreadsheet cleanup', 'attendance record'];
const WORD = ['report', 'client', 'invoice', 'record', 'update', 'sheet', 'order', 'entry', 'review', 'stock', 'ledger', 'batch', 'check', 'file', 'branch', 'payment', 'delivery', 'audit', 'sample', 'balance', 'account', 'receipt', 'vendor', 'summary'];
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const BUILDERS = [
  // 0 Copy typing
  (r) => {
    const rec = 'INV-' + ri(r, 10000, 99999) + ' | ' + pick(r, FIRST) + ' ' + pick(r, LAST) + ' | Qty ' + ri(r, 2, 40) +
      ' | Rs. ' + ri(r, 1, 99) + ',' + ri(r, 100, 999) + '.' + String(ri(r, 0, 99)).padStart(2, '0');
    return { label: 'Copy typing', q: 'Type this record exactly as shown, including capital letters and symbols.', data: rec, kind: 'exact', a: rec, ph: 'Type the record here' };
  },
  // 1 Total of three amounts
  (r) => {
    const n = [ri(r, 100, 9999), ri(r, 100, 9999), ri(r, 100, 9999)];
    return { label: 'Totals', q: 'Add the three amounts and enter the total.', data: n.map(fmtIn).join(' + '), kind: 'num', a: n[0] + n[1] + n[2], ph: 'Total' };
  },
  // 2 Invoice line total
  (r) => {
    const qty = ri(r, 3, 40), rate = ri(r, 12, 250);
    return { label: 'Invoice', q: 'Enter the line total in rupees (quantity multiplied by rate).', data: 'Item: ' + pick(r, ITEM) + ' | Quantity: ' + qty + ' | Rate: Rs. ' + rate, kind: 'num', a: qty * rate, ph: 'Amount in rupees' };
  },
  // 3 Discount
  (r) => {
    const price = ri(r, 5, 40) * 100, pct = pick(r, [10, 15, 20, 25]);
    return { label: 'Discount', q: 'Enter the amount payable after the discount.', data: 'Price: Rs. ' + fmtIn(price) + ' | Discount: ' + pct + '%', kind: 'num', a: (price / 100) * (100 - pct), ph: 'Amount payable' };
  },
  // 4 Sort ascending
  (r) => {
    const n = distinct(r, 5, 1, 99);
    return { label: 'Sorting', q: 'Sort the numbers from smallest to largest. Separate them with commas.', data: n.join(', '), kind: 'list', a: n.slice().sort((x, y) => x - y).join(','), ph: 'Example: 3, 8, 15' };
  },
  // 5 Largest value
  (r) => {
    const n = distinct(r, 6, 100, 999);
    return { label: 'Largest value', q: 'Find the largest number in the list.', data: n.join(', '), kind: 'num', a: Math.max.apply(null, n), ph: 'Largest number' };
  },
  // 6 Reverse code
  (r) => {
    const code = pick(r, LETTERS.split('')) + pick(r, LETTERS.split('')) + ri(r, 1000, 9999) + pick(r, LETTERS.split(''));
    return { label: 'Code reversal', q: 'Write the code in reverse order, character by character.', data: code, kind: 'text', a: code.split('').reverse().join(''), ph: 'Reversed code' };
  },
  // 7 Uppercase
  (r) => {
    const name = (pick(r, FIRST) + ' ' + pick(r, LAST)).toLowerCase();
    return { label: 'Formatting', q: 'Rewrite the name in CAPITAL letters.', data: name, kind: 'exact', a: name.toUpperCase(), ph: 'Name in capitals' };
  },
  // 8 Date format
  (r) => {
    const d = ri(r, 1, 28), m = ri(r, 1, 12), y = ri(r, 2024, 2026);
    const dd = String(d).padStart(2, '0'), mm = String(m).padStart(2, '0');
    return { label: 'Date format', q: 'Convert the date from DD/MM/YYYY to YYYY-MM-DD.', data: dd + '/' + mm + '/' + y, kind: 'text', a: y + '-' + mm + '-' + dd, ph: 'YYYY-MM-DD' };
  },
  // 9 Extract last 4 digits
  (r) => {
    let ph = String(pick(r, [6, 7, 8, 9]));
    for (let i = 0; i < 9; i++) { ph += ri(r, 0, 9); }
    return { label: 'Data extraction', q: 'Enter the last 4 digits of the phone number.', data: 'Name: ' + pick(r, FIRST) + ' ' + pick(r, LAST) + ' | Phone: ' + ph + ' | City: ' + pick(r, CITY), kind: 'text', a: ph.slice(-4), ph: 'Last 4 digits' };
  },
  // 10 Count a letter
  (r) => {
    const phrase = pick(r, PHRASE), letter = pick(r, ['e', 'a', 't']);
    const count = phrase.split('').filter((c) => c === letter).length;
    return { label: 'Counting', q: 'How many times does the letter "' + letter + '" appear in the text?', data: phrase, kind: 'num', a: count, ph: 'Count' };
  },
  // 11 Unique values
  (r) => {
    const n = [];
    for (let i = 0; i < 8; i++) { n.push(ri(r, 1, 6)); }
    return { label: 'Duplicates', q: 'How many different values are in this list?', data: n.join(', '), kind: 'num', a: new Set(n).size, ph: 'Number of unique values' };
  },
  // 12 Initials
  (r) => {
    const a = pick(r, FIRST), b = pick(r, FIRST), c = pick(r, LAST);
    return { label: 'Initials', q: 'Enter the initials in capital letters, without spaces.', data: a + ' ' + b + ' ' + c, kind: 'exact', a: a[0] + b[0] + c[0], ph: 'Initials' };
  },
  // 13 Average
  (r) => {
    const s = ri(r, 10, 60), d = ri(r, 2, 9);
    const n = [s, s + d, s + 2 * d, s + 3 * d, s + 4 * d];
    return { label: 'Average', q: 'Enter the average of these numbers.', data: n.join(', '), kind: 'num', a: s + 2 * d, ph: 'Average' };
  },
  // 14 Working minutes
  (r) => {
    const sh = ri(r, 8, 10), sm = pick(r, [0, 15, 30, 45]), eh = ri(r, 16, 19), em = pick(r, [0, 15, 30, 45]);
    const p = (n) => String(n).padStart(2, '0');
    return { label: 'Time sheet', q: 'Enter the total working time in minutes.', data: 'Start: ' + p(sh) + ':' + p(sm) + ' | End: ' + p(eh) + ':' + p(em), kind: 'num', a: (eh * 60 + em) - (sh * 60 + sm), ph: 'Minutes' };
  },
  // 15 Percentage
  (r) => {
    const base = ri(r, 2, 30) * 50, pct = pick(r, [10, 20, 30, 40, 60]);
    return { label: 'Percentage', q: 'Calculate ' + pct + '% of the amount.', data: 'Amount: Rs. ' + fmtIn(base), kind: 'num', a: (base * pct) / 100, ph: 'Answer' };
  },
  // 16 Missing number
  (r) => {
    const s = ri(r, 3, 30), d = ri(r, 2, 9), hide = ri(r, 1, 4);
    const n = [];
    for (let i = 0; i < 6; i++) { n.push(s + i * d); }
    const shown = n.map((v, i) => (i === hide ? '__' : String(v)));
    return { label: 'Missing value', q: 'Find the missing number in the series.', data: shown.join(', '), kind: 'num', a: n[hide], ph: 'Missing number' };
  },
  // 17 Email format
  (r) => {
    const f = pick(r, FIRST), l = pick(r, LAST);
    return { label: 'Email format', q: 'Write the email address as firstname.lastname@company.in in lowercase.', data: f + ' ' + l, kind: 'exact', a: (f + '.' + l + '@company.in').toLowerCase(), ph: 'name.surname@company.in' };
  },
  // 18 Word count
  (r) => {
    const n = ri(r, 5, 9), w = [];
    for (let i = 0; i < n; i++) { w.push(pick(r, WORD)); }
    return { label: 'Word count', q: 'How many words are in this line?', data: w.join(' '), kind: 'num', a: n, ph: 'Number of words' };
  },
  // 19 Digit sum
  (r) => {
    let id = '';
    for (let i = 0; i < 8; i++) { id += ri(r, 0, 9); }
    const sum = id.split('').reduce((t, c) => t + Number(c), 0);
    return { label: 'ID check', q: 'Add all the digits of the ID and enter the sum.', data: 'Employee ID: ' + id, kind: 'num', a: sum, ph: 'Sum of digits' };
  }
];

export function makeTasks(seedStr, count) {
  const r = makeRng(String(seedStr));
  const order = shuffle(r, BUILDERS.map((_, i) => i));
  const out = [];
  for (let i = 0; i < (count || 20); i++) {
    out.push(BUILDERS[order[i % order.length]](r));
  }
  return out;
}

export function check(task, input) {
  const s = String(input || '').trim();
  if (!s) { return false; }
  if (task.kind === 'exact') { return s.replace(/\s+/g, ' ') === String(task.a).replace(/\s+/g, ' '); }
  if (task.kind === 'num') {
    const n = Number(s.replace(/rs\.?|₹|,|\s/gi, ''));
    return Number.isFinite(n) && n === Number(task.a);
  }
  if (task.kind === 'list') { return s.replace(/\s+/g, '') === String(task.a); }
  return s.replace(/\s+/g, ' ').toLowerCase() === String(task.a).toLowerCase();
}
