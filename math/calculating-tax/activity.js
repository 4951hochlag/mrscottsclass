const TAX_PERCENT = 15;
const QUESTIONS_PER_ROUND = 7;
const products = [
  { name: 'Backpack', image: 'backpack', cents: 2800 },
  { name: 'Water bottle', image: 'water-bottle', cents: 1200 },
  { name: 'Basketball', image: 'basketball', cents: 1980 },
  { name: 'Pencil case', image: 'pencil-case', cents: 650 },
  { name: 'Soccer ball', image: 'soccer-ball', cents: 2450 },
  { name: 'Headphones', image: 'headphones', cents: 3999 },
  { name: 'Notebook', image: 'notebook', cents: 400 },
  { name: 'Flashlight', image: 'flashlight', cents: 999 },
  { name: 'Lunch box', image: 'lunch-box', cents: 1750 },
  { name: 'Sneakers', image: 'sneakers', cents: 4500 },
  { name: 'Hoodie', image: 'hoodie', cents: 3250 },
  { name: 'Bicycle helmet', image: 'bicycle-helmet', cents: 3499 },
];

const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
const formatMoney = cents => currency.format(cents / 100);

function taxFor(cents) {
  return Math.floor((cents * TAX_PERCENT + 50) / 100);
}

function readCents(value) {
  const match = value.trim().match(/^\$?\s*(\d+)(?:[.,](\d{1,2}))?$/);
  if (!match) return null;

  const dollars = Number(match[1]);
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  return dollars * 100 + cents;
}

function shuffledProducts() {
  const shuffled = [...products];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled.slice(0, QUESTIONS_PER_ROUND);
}

const byId = id => document.getElementById(id);
const answer = byId('answer');
const feedback = byId('feedback');
const check = byId('check');
const next = byId('next');

let round;
let questionIndex;
let correctOnFirstTry;
let attempts;
let solved;

function updateScore() {
  const answered = questionIndex + Number(solved);
  byId('score').textContent = answered
    ? `First-try score: ${correctOnFirstTry} of ${answered}`
    : '';
}

function showQuestion(moveFocus) {
  const product = round[questionIndex];
  attempts = 0;
  solved = false;

  byId('progress').textContent = `Question ${questionIndex + 1} of ${round.length}`;
  const name = byId('product');
  name.textContent = product.name;
  byId('photo').src = `images/${product.image}.webp`;
  const price = formatMoney(product.cents);
  byId('price').textContent = price;
  byId('hint-price').textContent = price;

  byId('hint').open = false;
  answer.readOnly = false;
  answer.value = '';
  answer.removeAttribute('aria-invalid');
  feedback.textContent = '';
  feedback.className = '';
  check.hidden = false;
  next.hidden = true;
  updateScore();

  if (moveFocus) name.focus();
}

function startRound(moveFocus) {
  round = shuffledProducts();
  questionIndex = 0;
  correctOnFirstTry = 0;
  byId('question').hidden = false;
  byId('results').hidden = true;
  showQuestion(moveFocus);
}

byId('answer-form').addEventListener('submit', event => {
  event.preventDefault();
  if (solved) return;

  const entered = readCents(answer.value);
  if (entered === null) {
    feedback.className = 'retry';
    feedback.textContent = 'Enter a price like 12.50.';
    answer.setAttribute('aria-invalid', 'true');
    answer.focus();
    return;
  }

  answer.removeAttribute('aria-invalid');
  attempts++;
  const { cents: price } = round[questionIndex];
  const tax = taxFor(price);
  const total = price + tax;
  if (entered !== total) {
    feedback.className = 'retry';
    feedback.textContent = entered === tax
      ? 'You found the tax! Add it to the price to find the total.'
      : 'Try again. Find 15% of the price, then add the tax to the price.';
    answer.focus();
    answer.select();
    return;
  }

  solved = true;
  if (attempts === 1) correctOnFirstTry++;
  updateScore();
  feedback.className = 'correct';
  feedback.textContent = `Correct! ${formatMoney(price)} + ${formatMoney(tax)} tax = ${formatMoney(total)}.`;
  answer.readOnly = true;
  check.hidden = true;
  next.textContent = questionIndex + 1 === round.length ? 'See results' : 'Next question';
  next.hidden = false;
  next.focus();
});

next.addEventListener('click', () => {
  if (!solved) return;
  if (questionIndex + 1 < round.length) {
    questionIndex++;
    showQuestion(true);
    return;
  }

  byId('question').hidden = true;
  byId('results').hidden = false;
  byId('progress').textContent = 'Round complete';
  byId('score').textContent = '';
  const percent = Math.round(100 * correctOnFirstTry / round.length);
  byId('results-score').textContent = `You got ${correctOnFirstTry} of ${round.length} correct on the first try (${percent}%).`;
  byId('results-title').focus();
});

byId('restart').addEventListener('click', () => startRound(true));
startRound(false);

const lesson = byId('tax-lesson-form');
const blanks = [...lesson.querySelectorAll('input[data-answer]')];
const lessonFeedback = byId('tax-lesson-feedback');

function checkBlank(blank) {
  const value = blank.value.trim().replace(',', '.');
  const format = blank.dataset.format;
  const number = format === 'percent' ? value.replace(/\s*%$/, '') : value;
  const correct = format === 'digits'
    ? number === blank.dataset.answer
    : /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(number) && Number(number) === Number(blank.dataset.answer);
  const message = byId(`${blank.id}-feedback`);

  blank.setAttribute('aria-invalid', String(!correct));
  message.textContent = correct ? 'Correct' : value ? 'Try again' : 'Fill this in';
  return correct;
}

lesson.addEventListener('submit', event => {
  event.preventDefault();
  const correctCount = blanks.filter(checkBlank).length;
  if (correctCount === blanks.length) {
    lessonFeedback.textContent = `All ${blanks.length} blanks are correct!`;
    return;
  }

  lessonFeedback.textContent = `${correctCount} of ${blanks.length} correct. Try the marked blanks again.`;
  lesson.querySelector('[aria-invalid="true"]').focus();
});

lesson.addEventListener('input', event => {
  const blank = event.target;
  if (!blank.hasAttribute('data-answer')) return;
  blank.removeAttribute('aria-invalid');
  byId(`${blank.id}-feedback`).textContent = '';
  lessonFeedback.textContent = '';
});
