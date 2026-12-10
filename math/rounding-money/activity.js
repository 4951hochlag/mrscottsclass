'use strict';

const levels = {
  1: { note: 'Only the hundredths digit can change.', counts: { down: 4, up: 4 } },
  2: { note: 'The hundredths and tenths digits can change. The dollars stay the same.', counts: { down: 2, up: 2, tenths: 4 } },
  3: { note: 'The hundredths, tenths and ones (dollars) digits can change.', counts: { down: 2, up: 2, tenths: 2, dollars: 2 } },
};
const submissionKey = 'mrscottRoundingMoneySubmissionCount';
const submissionLimit = 3;

const byId = id => document.getElementById(id);
const levelPicker = byId('level');
const answer = byId('answer');
const feedback = byId('feedback');
const check = byId('check');
const next = byId('next');
const send = byId('send-teacher');
const digitHelp = byId('digit-help');
const digitLine = byId('digit-line');
const digitFeedback = byId('digit-feedback');

let level;
let questions = [];
let questionIndex = 0;
let results = [];
let attempts = 0;
let firstAnswer;
let solved = false;
let sent = false;

function roundedCents(thousandths) {
  return Math.floor((thousandths + 5) / 10);
}

function formatAmount(thousandths) {
  return '$' + (thousandths / 1000).toFixed(3);
}

function formatCents(cents) {
  return '$' + (cents / 100).toFixed(2);
}

function readCents(value) {
  const match = value.trim().match(/^\$?\s*(\d{1,7})[.,](\d{2})$/);
  return match ? Number(match[1]) * 100 + Number(match[2]) : null;
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function newAmount(kind) {
  const dollars = randomInt(0, 8);
  const tenths = kind === 'dollars' ? 9 : randomInt(0, kind === 'tenths' ? 8 : 9);
  const hundredths = kind === 'tenths' || kind === 'dollars' ? 9 : randomInt(0, kind === 'up' ? 8 : 9);
  const thousandths = kind === 'down' ? randomInt(1, 4) : randomInt(5, 9);
  return dollars * 1000 + tenths * 100 + hundredths * 10 + thousandths;
}

function makeRound(number) {
  const round = [];
  for (const [kind, count] of Object.entries(levels[number].counts)) {
    const amounts = new Set();
    while (amounts.size < count) amounts.add(newAmount(kind));
    round.push(...amounts);
  }
  for (let index = round.length - 1; index > 0; index--) {
    const swap = randomInt(0, index);
    [round[index], round[swap]] = [round[swap], round[index]];
  }
  return round;
}

function roundingReason(amount) {
  const digit = amount % 10;
  const keptCents = Math.floor(amount / 10);
  if (digit < 5) return `The third digit is ${digit}. Keep the hundredths digit and drop the third digit.`;
  if (keptCents % 100 === 99) return `The third digit is ${digit}, so round up. Both 9s turn to 0 and the dollars go up by 1.`;
  if (keptCents % 10 === 9) return `The third digit is ${digit}, so round up. The hundredths 9 turns to 0 and the tenths go up by 1.`;
  return `The third digit is ${digit}. Add 1 to the hundredths digit and drop the third digit.`;
}

function selectDigit(selected, digit) {
  digitLine.querySelector('button[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  selected.setAttribute('aria-pressed', 'true');
  const amount = questions[questionIndex];
  const match = digit === amount % 10;
  digitFeedback.dataset.match = String(match);
  if (!match) {
    digitFeedback.textContent = `You chose ${digit}. Look at the third digit of ${formatAmount(amount)} and try again.`;
    return;
  }
  const rule = digit >= 5 ? 'Round up.' : 'Round down.';
  digitFeedback.textContent = `You placed the marker at ${formatAmount(amount)}. ${rule}`;
}

const digitButtons = [];
for (let digit = 1; digit <= 9; digit++) {
  const tick = document.createElement('button');
  tick.type = 'button';
  tick.className = 'number-tick';
  tick.textContent = String(digit);
  tick.setAttribute('aria-pressed', 'false');
  tick.addEventListener('click', () => selectDigit(tick, digit));
  digitLine.lastElementChild.before(tick);
  digitButtons.push(tick);
}

function updateNumberLine(amount) {
  const lower = Math.floor(amount / 10);
  const lowerLabel = formatCents(lower);
  const higherLabel = formatCents(lower + 1);
  byId('lower-cent').textContent = lowerLabel;
  byId('higher-cent').textContent = higherLabel;
  byId('cent-line-label').textContent = `Number line from ${lowerLabel} to ${higherLabel}. Tick 5 is halfway.`;
  digitButtons.forEach((tick, index) => {
    const digit = index + 1;
    tick.setAttribute('aria-label', `Tick ${digit}, ${formatAmount(lower * 10 + digit)}`);
    tick.setAttribute('aria-pressed', 'false');
  });
  digitFeedback.textContent = '';
  delete digitFeedback.dataset.match;
}

function showQuestion() {
  attempts = 0;
  firstAnswer = null;
  solved = false;
  byId('progress').textContent = `Question ${questionIndex + 1} of ${questions.length}`;
  const amount = questions[questionIndex];
  byId('amount').textContent = formatAmount(amount);
  answer.value = '';
  answer.readOnly = false;
  answer.removeAttribute('aria-invalid');
  feedback.className = '';
  feedback.textContent = '';
  updateNumberLine(amount);
  check.hidden = false;
  next.hidden = true;
  byId('question-title').focus();
}

function updateLevelNote() {
  byId('level-note').textContent = levels[levelPicker.value].note;
}

levelPicker.addEventListener('change', updateLevelNote);
byId('level-form').addEventListener('submit', event => {
  event.preventDefault();
  level = Number(levelPicker.value);
  questions = makeRound(level);
  results = [];
  questionIndex = 0;
  sent = false;
  digitHelp.open = false;
  byId('round-level').textContent = `Level ${level}`;
  byId('results').hidden = true;
  byId('question').hidden = false;
  showQuestion();
});

byId('answer-form').addEventListener('submit', event => {
  event.preventDefault();
  if (solved) return;

  const entered = readCents(answer.value);
  if (entered === null) {
    feedback.className = 'retry';
    feedback.textContent = 'Enter an amount with two digits after the decimal, like 4.50.';
    answer.setAttribute('aria-invalid', 'true');
    answer.focus();
    return;
  }

  attempts++;
  if (attempts === 1) firstAnswer = entered;
  const amount = questions[questionIndex];
  const expected = roundedCents(amount);
  if (entered !== expected) {
    feedback.className = 'retry';
    feedback.textContent = 'Try again. ' + roundingReason(amount);
    answer.setAttribute('aria-invalid', 'true');
    answer.focus();
    answer.select();
    return;
  }

  solved = true;
  results.push({ amount, expected, firstAnswer, attempts });
  answer.removeAttribute('aria-invalid');
  feedback.className = 'correct';
  feedback.textContent = `Correct! ${formatAmount(amount)} rounds to ${formatCents(expected)}. ${roundingReason(amount)}`;
  answer.readOnly = true;
  check.hidden = true;
  next.textContent = questionIndex + 1 === questions.length ? 'See results' : 'Next question';
  next.hidden = false;
  next.focus();
});

function firstTryScore() {
  return results.filter(result => result.attempts === 1).length;
}

function submissionCount() {
  return Number(sessionStorage.getItem(submissionKey)) || 0;
}

function updateSendAvailability() {
  const count = submissionCount();
  const limitReached = count >= submissionLimit;
  send.disabled = sent || limitReached || !window.MrScottSendToTeacher;
  byId('send-note').textContent = sent
    ? 'This round was sent to your teacher.'
    : !window.MrScottSendToTeacher
      ? 'Sending is unavailable. Refresh the page before starting a new round.'
      : limitReached
        ? 'You have sent three rounds this session.'
        : `${count} of ${submissionLimit} submissions used this session.`;
}

function showResults() {
  byId('question').hidden = true;
  byId('results').hidden = false;
  byId('results-score').textContent = `Level ${level} · ${firstTryScore()} of ${results.length} correct on the first try`;
  const review = results.map(({ amount, expected, attempts }) => {
    const line = document.createElement('li');
    line.textContent = `${formatAmount(amount)} rounds to ${formatCents(expected)}`;
    if (attempts === 1) {
      const mark = document.createElement('span');
      mark.className = 'first-try';
      mark.textContent = ' · ✓ First try';
      line.append(mark);
    }
    return line;
  });
  byId('review').replaceChildren(...review);
  updateSendAvailability();
  byId('results-title').focus();
}

next.addEventListener('click', () => {
  if (!solved) return;
  questionIndex++;
  if (questionIndex === questions.length) {
    showResults();
    return;
  }
  showQuestion();
});

function makeResultsPdf() {
  if (!window.jspdf?.jsPDF) throw new Error('The PDF tool did not load.');
  const pdf = new window.jspdf.jsPDF();
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text('Rounding Money', 18, 24);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(12);
  pdf.text(`Level ${level} | First-try score: ${firstTryScore()} of ${results.length}`, 18, 34);
  const columns = [
    { x: 18, heading: 'Question' },
    { x: 46, heading: 'Amount' },
    { x: 84, heading: 'First answer' },
    { x: 124, heading: 'Correct answer' },
    { x: 170, heading: 'Tries' },
  ];
  pdf.setFont('helvetica', 'bold');
  columns.forEach(({ x, heading }) => pdf.text(heading, x, 50));
  pdf.setDrawColor(150);
  pdf.line(18, 53, 192, 53);
  pdf.setFont('helvetica', 'normal');
  results.forEach(({ amount, firstAnswer, expected, attempts }, index) => {
    const values = [String(index + 1), formatAmount(amount), formatCents(firstAnswer), formatCents(expected), String(attempts)];
    columns.forEach(({ x }, column) => pdf.text(values[column], x, 62 + index * 9));
  });
  return pdf.output('datauristring');
}

if (window.MrScottSendToTeacher) {
  window.MrScottSendToTeacher.mount({
    button: send,
    activity: 'Math - Rounding Money',
    getPdfBase64: makeResultsPdf,
    beforeSend: () => !sent && results.length === questions.length && submissionCount() < submissionLimit,
    onSuccess: () => {
      sent = true;
      sessionStorage.setItem(submissionKey, String(submissionCount() + 1));
      updateSendAvailability();
    },
  });
}

updateLevelNote();

for (const button of document.querySelectorAll('.carry-toggle')) {
  const example = button.parentElement;
  const roundedAmount = example.querySelector('.carry-high').textContent;
  const originalAmount = example.querySelector('.carry-amount').textContent;
  const status = example.querySelector('.carry-status');
  button.hidden = false;
  button.addEventListener('click', () => {
    const rounded = example.classList.toggle('carry-rounded');
    button.textContent = rounded ? 'Show the original amount' : 'Round to the nearest cent';
    status.textContent = rounded ? `Rounded up to ${roundedAmount}.` : `Back to ${originalAmount}.`;
  });
}
