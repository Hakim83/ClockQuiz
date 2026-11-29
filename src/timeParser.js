// Turns what a child types (or, later, says) into a time, in English or Arabic.
// parseTime(text) -> { h: 0-11, m: 0-59 } or null.
// isCorrect(text, h, m) -> true when the answer names the same 12-hour time.

// ---------- shared helpers ----------

const toMinutes = (h, m) => (((h % 12) * 60 + m) % 720 + 720) % 720;

export function isCorrect(text, h, m) {
  const parsed = parseTime(text);
  return parsed !== null && toMinutes(parsed.h, parsed.m) === toMinutes(h, m);
}

export function parseTime(text) {
  if (!text || !text.trim()) return null;
  const s = normalizeDigits(text).replace(/(\d)\s*[:.٫]\s*(\d)/g, '$1 $2');
  // Pure digits first: 10:45, 10.45, 10 45 (1045 is not accepted: too ambiguous).
  const digital = s.trim().match(/^(\d{1,2})\s+(\d{1,2})$/);
  if (digital) return fromHM(+digital[1], +digital[2]);
  return /[\u0600-\u06FF]/.test(s) ? parseArabic(s) : parseEnglish(s);
}

function fromHM(h, m) {
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { h: h % 12, m };
}

// hour followed by a list of signed minute amounts, e.g. 11, [-15] = 10:45
function fromHourAndOffsets(h, offsets) {
  if (h === undefined || h < 0 || h > 23) return null;
  const off = offsets.reduce((a, b) => a + b, 0);
  if (off <= -60 || off >= 60) return null;
  const total = toMinutes(h, 0) + off;
  const t = (total + 720) % 720;
  return { h: Math.floor(t / 60), m: t % 60 };
}

function normalizeDigits(s) {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

// ---------- English ----------

const EN_NUM = {
  zero: 0, oh: 0, o: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50,
  quarter: 15, half: 30, noon: 12, midnight: 12,
};
const EN_PAST = new Set(['past', 'after']);
const EN_TO = new Set(['to', 'till', 'til', 'before', 'of']);
const EN_SKIP = new Set([
  'a', 'an', 'the', 'its', "it's", 'it', 'is', 'at', 'and', 'minutes', 'minute',
  'mins', 'min', 'oclock', "o'clock", 'am', 'pm', 'a.m.', 'p.m.', 'exactly', 'sharp',
  'in', 'morning', 'evening', 'afternoon', 'night',
]);

function parseEnglish(raw) {
  const words = raw
    .toLowerCase()
    .replace(/o['’]?\s?clock/g, ' ')
    .replace(/\b[ap]\.?\s?m\b\.?/g, ' ')
    .replace(/[-–,!?.]/g, ' ')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .split(/\s+/)
    .filter((w) => w && !EN_SKIP.has(w));

  // words -> tokens: numbers (tens+units merged) and the past/to keywords
  const tokens = [];
  for (const w of words) {
    let tok;
    if (/^\d{1,2}$/.test(w)) tok = { n: +w };
    else if (w in EN_NUM) tok = { n: EN_NUM[w], word: w };
    else if (EN_PAST.has(w)) tok = { op: 1 };
    else if (EN_TO.has(w)) tok = { op: -1 };
    else return null; // unknown word -> not a time
    if (tok.word === 'oh' || tok.word === 'o') continue; // "ten oh five"
    const prev = tokens[tokens.length - 1];
    if (prev && prev.n >= 20 && prev.n % 10 === 0 && prev.word && tok.n >= 1 && tok.n <= 9 && tok.word) {
      prev.n += tok.n; // "forty five" -> 45
      continue;
    }
    tokens.push(tok);
  }
  if (!tokens.length) return null;

  // "quarter to eleven", "20 past 3"
  const opIdx = tokens.findIndex((t) => t.op);
  if (opIdx !== -1) {
    const before = tokens.slice(0, opIdx);
    const after = tokens.slice(opIdx + 1);
    if (before.length !== 1 || after.length !== 1 || after[0].n === undefined) return null;
    const mins = before[0].n;
    if (mins < 1 || mins > 30) return null;
    return fromHourAndOffsets(after[0].n, [tokens[opIdx].op * mins]);
  }

  if (tokens.some((t) => t.n === undefined)) return null;
  // "half ten" (British) = 10:30
  if (tokens.length === 2 && tokens[0].word === 'half') return fromHM(tokens[1].n, 30);
  if (tokens.length === 1) return fromHM(tokens[0].n, 0); // "ten", "noon"
  if (tokens.length === 2) return fromHM(tokens[0].n, tokens[1].n); // "ten forty five"
  return null;
}

// ---------- Arabic (Egyptian colloquial + Modern Standard) ----------

const AR_NUM = {
  واحد: 1, واحده: 1, الواحده: 1, احدي: 1, احد: 1,
  اتنين: 2, اثنين: 2, اثنان: 2, اثنتين: 2, اثنتان: 2, الثانيه: 2, اثني: 2, اثنا: 2,
  تلاته: 3, ثلاثه: 3, ثلاث: 3, تلات: 3, الثالثه: 3,
  اربعه: 4, اربع: 4, الرابعه: 4,
  خمسه: 5, خمس: 5, الخامسه: 5,
  سته: 6, ست: 6, السادسه: 6,
  سبعه: 7, سبع: 7, السابعه: 7,
  تمانيه: 8, تمنيه: 8, ثمانيه: 8, ثماني: 8, ثمان: 8, تمان: 8, الثامنه: 8,
  تسعه: 9, تسع: 9, التاسعه: 9,
  عشره: 10, عشر: 10, العاشره: 10,
  حداشر: 11, احداشر: 11, حداشير: 11, حداش: 11, الحاديه: 1, احدعشر: 11,
  اتناشر: 12, اطناشر: 12, اتناشير: 12, اثناشر: 12, اتناش: 12,
  تلتاشر: 13, تلاتاشر: 13, اربعتاشر: 14, اربعطاشر: 14,
  خمستاشر: 15, خمسطاشر: 15, ستاشر: 16, سبعتاشر: 17, سبعطاشر: 17,
  تمنتاشر: 18, تمنطاشر: 18, تسعتاشر: 19, تسعطاشر: 19,
  عشرين: 20, عشرون: 20, تلاتين: 30, ثلاثين: 30, ثلاثون: 30,
  اربعين: 40, اربعون: 40, خمسين: 50, خمسون: 50,
  ربع: 15, ربعا: 15, الربع: 15, نص: 30, نصف: 30, نصفا: 30, النص: 30, النصف: 30,
  تلت: 20, ثلث: 20, ثلثا: 20, التلت: 20, الثلث: 20,
};
const AR_PAST = new Set(['و', 'بعد']);
const AR_TO = new Set(['الا', 'لا', 'قبل']);
const AR_TEEN = new Set(['عشر', 'عشره']); // after 1-9: "خمسه عشر" = 15
const AR_SKIP = new Set([
  'الساعه', 'ساعه', 'الساعة', 'دقيقه', 'دقايق', 'دقائق', 'دقيقتين', 'تمام', 'بالظبط',
  'بالضبط', 'صباحا', 'مساء', 'الصبح', 'بالليل', 'الضهر', 'الظهر', 'العصر', 'المغرب',
  'ص', 'م', 'هي', 'دلوقتي', 'الان', 'يا',
]);

function normalizeArabic(s) {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // diacritics + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[،؛؟!?,.\-–]/g, ' ')
    .replace(/(\d)([\u0600-\u06FF])/g, '$1 $2')
    .replace(/([\u0600-\u06FF])(\d)/g, '$1 $2');
}

const arKnown = (w) => w in AR_NUM || AR_TO.has(w) || AR_TEEN.has(w) || /^\d{1,2}$/.test(w);

function parseArabic(raw) {
  const words = [];
  for (let w of normalizeArabic(raw).split(/\s+/)) {
    if (!w || AR_SKIP.has(w)) continue;
    // split the attached "و" (and): "وربع" -> "و ربع", but keep "واحد"
    if (w.length > 1 && w[0] === 'و' && !arKnown(w) && arKnown(w.slice(1))) {
      words.push('و');
      w = w.slice(1);
    }
    if (AR_SKIP.has(w)) continue;
    words.push(w);
  }

  // tokens: numbers and signs; minutes after the hour are summed with their sign
  let hour;
  const offsets = [];
  let sign = 1;
  let lastWasNumber = false;
  for (const w of words) {
    if (AR_PAST.has(w)) { sign = 1; lastWasNumber = false; continue; }
    if (AR_TO.has(w)) { sign = -1; lastWasNumber = false; continue; }
    if (AR_TEEN.has(w) && lastWasNumber) {
      // "احدي عشر" / "خمسه عشر": add ten to the number just read
      if (offsets.length) offsets[offsets.length - 1] += sign * 10;
      else hour += 10;
      lastWasNumber = false;
      continue;
    }
    let n;
    if (/^\d{1,2}$/.test(w)) n = +w;
    else if (w in AR_NUM) n = AR_NUM[w];
    else return null;
    if (hour === undefined) hour = n;
    else offsets.push(sign * n); // "عشره خمسه واربعين" -> 5 + 40
    lastWasNumber = n >= 1 && n <= 9;
  }
  if (hour === undefined || hour > 12) return null;
  return fromHourAndOffsets(hour, offsets);
}

// ---------- speech-to-text helpers ----------

// Recognisers sometimes write "1045", "10:45 a.m." or hear "to" as "two"/"too"/"2".
// Returns the transcript plus readable variants; the answer is right if any variant is.
export function transcriptVariants(text) {
  const t = text.trim().replace(/^(\d{1,2})(\d{2})$/, '$1:$2');
  const variants = [t];
  const fixedTo = t.replace(/\s(?:two|too|2)\s(?=\S+$)/i, ' to ');
  if (fixedTo !== t) variants.push(fixedTo);
  return variants;
}

// ---------- how to say a time (shown after a correct answer) ----------

const EN_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
export function sayEnglish(h, m) {
  const hr = (x) => EN_WORDS[x % 12];
  if (m === 0) return `${hr(h)} o'clock`;
  if (m === 15) return `quarter past ${hr(h)}`;
  if (m === 30) return `half past ${hr(h)}`;
  if (m === 45) return `quarter to ${hr(h + 1)}`;
  return m < 30 ? `${m} past ${hr(h)}` : `${60 - m} to ${hr(h + 1)}`;
}

const AR_HOURS = [
  'الثانية عشرة', 'الواحدة', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة',
  'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة',
];
const AR_MIN = {
  5: 'خمس دقائق', 10: 'عشر دقائق', 15: 'الربع', 20: 'الثلث',
  25: 'خمس وعشرون دقيقة', 30: 'النصف', 35: 'خمس وثلاثون دقيقة',
};
export function sayArabic(h, m) {
  const hr = (x) => AR_HOURS[x % 12];
  if (m === 0) return `الساعة ${hr(h)} بالضبط`;
  if (AR_MIN[m]) return `الساعة ${hr(h)} و${AR_MIN[m]}`;
  if (m % 5 === 0 && 60 - m <= 20) return `الساعة ${hr(h + 1)} إلا ${AR_MIN[60 - m]}`;
  return `الساعة ${hr(h)} و${m} دقيقة`;
}
