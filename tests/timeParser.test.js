import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, sayEnglish, sayArabic } from '../src/timeParser.js';

const yes = (h, m, answers) => {
  for (const a of answers) assert.ok(isCorrect(a, h, m), `"${a}" should be ${h}:${m}`);
};
const no = (h, m, answers) => {
  for (const a of answers) assert.ok(!isCorrect(a, h, m), `"${a}" should NOT be ${h}:${m}`);
};

test('English 10:45', () => {
  yes(10, 45, [
    'quarter to 11', 'quarter to eleven', 'a quarter to eleven', 'Ten forty five',
    'ten forty-five', '10:45', '10.45', '10 45', 'fifteen to eleven',
    "it's quarter to 11", '15 minutes to 11', '10:45 pm', '22:45',
  ]);
  no(10, 45, ['quarter past 10', 'quarter to 10', 'ten fifteen', '11:45', 'banana', '']);
});

test('English other times', () => {
  yes(3, 0, ["three o'clock", '3 oclock', 'three', '3:00', '15:00']);
  yes(12, 0, ['twelve', 'noon', '12:00', '0:00']);
  yes(10, 30, ['half past ten', 'half ten', 'ten thirty']);
  yes(10, 5, ['five past ten', 'ten oh five', '10:05', 'five after ten']);
  yes(11, 50, ['ten to twelve', 'eleven fifty', 'ten to 12']);
  yes(4, 25, ['twenty five past four', 'twenty-five past 4', 'four twenty five']);
  yes(12, 40, ['twenty to one', 'twelve forty']);
});

test('Arabic 10:45 (Egyptian + standard, diacritics, Arabic digits)', () => {
  yes(10, 45, [
    'حداشر الا ربع', 'حداشر إلا ربع', 'الساعة حداشر إلا الربع', '10 و خمسة واربعين',
    'عشرة وخمسة وأربعين', 'عشرة خمسة واربعين', '١٠ و ٤٥', '١٠:٤٥', 'الحادية عشرة إلا ربعاً'.replace('ربعاً', 'ربع'),
    'العاشرة و خمسة و أربعون دقيقة'.replace('أربعون', 'اربعين'), '11 الا ربع', 'حداشرَ الّا ربع',
  ]);
  no(10, 45, ['حداشر الا خمسة', 'عشرة وربع', 'حداشر وربع']);
});

test('Arabic other times', () => {
  yes(10, 55, ['حداشر الا خمسة']);
  yes(3, 30, ['تلاتة ونص', 'الثالثة والنصف', '3 و نص']);
  yes(3, 20, ['تلاتة وتلت', 'تلاتة وعشرة'.replace('وعشرة', 'و عشرين')]);
  yes(3, 40, ['أربعة إلا تلت', 'اربعة الا ثلث']);
  yes(3, 25, ['تلاتة ونص الا خمسة', 'تلاتة و خمسة وعشرين']);
  yes(3, 35, ['تلاتة ونص وخمسة']);
  yes(1, 0, ['واحدة', 'الساعة واحدة بالظبط', 'الواحدة']);
  yes(12, 15, ['اتناشر وربع', 'الثانية عشرة والربع', 'اثنا عشر و خمسة عشر']);
  yes(11, 0, ['الحادية عشرة', 'احدى عشر']);
  yes(4, 15, ['اربعة و خمستاشر', 'أربعة وربع']);
});

test('Arabic feedback uses Standard Arabic while Egyptian answers remain valid', () => {
  assert.equal(sayArabic(10, 45), 'الساعة الحادية عشرة إلا الربع');
  assert.equal(sayArabic(3, 25), 'الساعة الثالثة وخمس وعشرون دقيقة');
  assert.equal(sayArabic(12, 0), 'الساعة الثانية عشرة بالضبط');
  yes(10, 45, ['الساعة الحادية عشرة إلا ربعًا', 'الساعة حداشر إلا الربع']);
  yes(3, 20, ['الساعة الثالثة والثلث', 'تلاتة وتلت']);
  yes(3, 40, ['الساعة الرابعة إلا ثلثًا']);
});

test('spoken phrases we show match the checker', () => {
  for (let h = 0; h < 12; h++) {
    for (let m = 0; m < 60; m++) {
      assert.ok(isCorrect(sayEnglish(h, m), h, m), `${sayEnglish(h, m)} != ${h}:${m}`);
      assert.ok(isCorrect(sayArabic(h, m), h, m), `${sayArabic(h, m)} != ${h}:${m}`);
    }
  }
});

test('speech transcripts', async () => {
  const { transcriptVariants } = await import('../src/timeParser.js');
  const ok = (h, m, text) =>
    assert.ok(transcriptVariants(text).some((v) => isCorrect(v, h, m)), `"${text}" should be ${h}:${m}`);
  ok(10, 45, '1045');
  ok(10, 45, '10:45 a.m.');
  ok(10, 45, "It's quarter to 11.");
  ok(10, 45, 'quarter two 11');
  ok(10, 45, 'quarter too eleven');
  ok(10, 45, 'Quarter 2 11');
  ok(10, 45, '11 إلا ربع');
  ok(10, 45, 'الساعه 11 الا ربع');
  ok(2, 0, 'two');
  ok(2, 0, "two o'clock");
  ok(10, 40, '10:40 PM');
  assert.ok(!transcriptVariants('quarter two 11').some((v) => isCorrect(v, 11, 15)));
});
