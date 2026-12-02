'use strict';

const products = [
  ['Bookmarks', 'bookmarks'],
  ['Greeting cards', 'greeting-cards'],
  ['Gift boxes', 'gift-boxes'],
  ['Moving animal puppet kits', 'puppet-kits'],
  ['Stickers', 'stickers'],
  ['Notebooks', 'notebooks'],
  ['Pencil cases', 'pencil-cases'],
  ['Tote bags', 'tote-bags'],
  ['Key chains', 'key-chains'],
  ['Picture frames', 'picture-frames'],
  ['Fidgets', 'fidgets'],
];

const shiftSizes = {
  quick: { name: 'Quick Check', choices: [1, 2] },
  small: { name: 'Small Stock Check', choices: [3, 4] },
  large: { name: 'Large Stock Check', choices: [5, 6, 7] },
  full: { name: 'Full Inventory', choices: [11] },
};
const statusLabels = { low: 'Need more', equal: 'Just right', high: 'Too many' };
const shelfCapacity = 4;
const itemsPerShelfRow = 5;

const byId = id => document.getElementById(id);
const setupForm = byId('setup-form');
const productCount = byId('product-count');
const countAnswer = byId('count-answer');
const restockAnswer = byId('restock-answer');
const nextButton = byId('next-product');
const compareButtons = [...document.querySelectorAll('[data-status]')];
const feedback = byId('feedback');
const screens = ['setup', 'shift', 'summary'];
const restartDialog = byId('restart-dialog');
let shift;

function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function shuffle(values) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const other = randomInt(0, index);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function imagePath(product) {
  return `images/${product.id}.webp`;
}

function updateCountOptions() {
  const { choices } = shiftSizes[setupForm.elements.size.value];
  productCount.replaceChildren(...choices.map(count => new Option(count, count)));
}

function showScreen(screen) {
  for (const id of screens) byId(id).hidden = id !== screen;
}

function startShift() {
  const { name } = shiftSizes[setupForm.elements.size.value];
  const selected = shuffle(products).slice(0, Number(productCount.value));
  const items = selected.map(([name, id]) => ({
    name, id,
    actual: randomInt(0, 10),
    target: randomInt(2, 10),
    stage: 'count',
    attempts: { count: 0, restock: 0 },
    marked: new Set(),
  }));
  const shelfOrder = shuffle(items);
  const shelves = [];
  for (let index = 0; index < shelfOrder.length; index += shelfCapacity) {
    const shelf = shelfOrder.slice(index, index + shelfCapacity);
    for (const item of shelf) item.shelf = shelves.length;
    shelves.push(shelf);
  }
  shift = { name, support: setupForm.elements.support.value, items, shelves, current: items[0], shelf: 0 };
  byId('shift-title').textContent = name;
  showScreen('shift');
  selectProduct(items[0]);
}

function announce(message = '', success = false) {
  feedback.textContent = message;
  feedback.classList.toggle('success', success);
}

function renderChecklist() {
  let finished = 0;
  const rows = shift.items.map(product => {
    const done = product.stage === 'done';
    const button = make('button', done ? `✓ ${product.name}` : product.name, done ? 'checked' : '');
    button.type = 'button';
    button.disabled = done;
    if (done) {
      finished++;
      button.setAttribute('aria-label', `${product.name}, checked`);
    }
    if (product === shift.current) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => selectProduct(product));
    const row = make('li');
    row.append(button);
    return row;
  });
  byId('checklist').replaceChildren(...rows);
  byId('progress').textContent = `${finished} of ${shift.items.length} checked`;
  nextButton.textContent = finished === shift.items.length ? 'See results' : 'Next product';
}

function canMark(product) {
  return shift.support === 'guided' && product === shift.current && product.stage === 'count';
}

function updateTally() {
  const tally = byId('tally');
  tally.hidden = !canMark(shift.current) || shift.current.shelf !== shift.shelf;
  tally.textContent = `Counted so far: ${shift.current.marked.size}`;
}

function makeUnit(product, index) {
  const image = make('img');
  image.src = imagePath(product);
  image.alt = '';
  if (canMark(product)) {
    const button = make('button', '', 'unit');
    button.type = 'button';
    button.setAttribute('aria-label', `${product.name}, item ${index + 1}`);
    button.setAttribute('aria-pressed', product.marked.has(index));
    button.addEventListener('click', () => {
      if (product.marked.has(index)) product.marked.delete(index);
      else product.marked.add(index);
      button.setAttribute('aria-pressed', product.marked.has(index));
      updateTally();
    });
    button.append(image);
    return button;
  }
  const unit = make('div', '', 'unit');
  unit.setAttribute('role', 'img');
  unit.setAttribute('aria-label', `${product.name}, one item`);
  unit.append(image);
  return unit;
}

function renderShelf(focusShelfButton = false) {
  const nav = byId('shelf-nav');
  const controls = shift.shelves.map((_, index) => {
    const button = make('button', `Shelf ${index + 1}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', index === shift.shelf);
    button.setAttribute('aria-controls', 'shelves');
    button.addEventListener('click', () => {
      shift.shelf = index;
      renderShelf(true);
    });
    return button;
  });
  nav.replaceChildren(...controls);
  nav.hidden = controls.length === 1;
  if (focusShelfButton) controls[shift.shelf].focus();

  const spots = shift.shelves[shift.shelf].map(product => {
    const spot = make('section', '', canMark(product) ? 'shelf-spot highlight' : 'shelf-spot');
    const label = make('h4', product.name, 'shelf-label');
    label.id = `spot-${product.id}`;
    spot.setAttribute('aria-labelledby', label.id);
    spot.append(label);
    const rowCount = Math.max(1, Math.ceil(product.actual / itemsPerShelfRow));
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const row = make('div', '', 'shelf-row');
      const firstItem = rowIndex * itemsPerShelfRow;
      const lastItem = Math.min(firstItem + itemsPerShelfRow, product.actual);
      for (let index = firstItem; index < lastItem; index++) row.append(makeUnit(product, index));
      if (product.actual === 0) row.append(make('p', 'Empty shelf spot', 'empty-spot'));
      spot.append(row);
    }
    return spot;
  });
  byId('shelves').replaceChildren(...spots);
  const instructions = byId('shelf-instructions');
  instructions.hidden = shift.current.stage !== 'count';
  byId('back-to-count').hidden = instructions.hidden;
  const instruction = shift.support === 'guided'
    ? 'Tap each item you count.'
    : 'Find the product on the shelves and count each item.';
  instructions.textContent = shift.current.id === 'stickers'
    ? `${instruction} Count sticker sheets.`
    : instruction;
  updateTally();
}

function stockStatus(product) {
  if (product.actual < product.target) return 'low';
  if (product.actual > product.target) return 'high';
  return 'equal';
}

function restockAmount(product) {
  return Math.max(0, product.target - product.actual);
}

function renderTask() {
  const product = shift.current;
  const { stage } = product;
  const picture = byId('product-photo');
  picture.src = imagePath(product);
  picture.hidden = false;
  byId('current-product').textContent = product.name;
  byId('count-form').hidden = stage !== 'count';
  byId('compare').hidden = stage !== 'compare' && stage !== 'restock';
  byId('restock-form').hidden = stage !== 'restock';
  nextButton.hidden = stage !== 'done';
  byId('actual').textContent = product.actual;
  byId('target').textContent = product.target;
  for (const button of compareButtons) {
    button.disabled = stage !== 'compare';
    button.setAttribute('aria-pressed', stage === 'restock' && button.dataset.status === 'low');
  }
}

function selectProduct(product) {
  shift.current = product;
  if (shift.support === 'guided') shift.shelf = product.shelf;
  for (const input of [countAnswer, restockAnswer]) {
    input.value = '';
    input.removeAttribute('aria-invalid');
  }
  announce();
  renderChecklist();
  renderTask();
  renderShelf();
  byId('current-product').focus();
}

function checkNumber(input, expected, attemptType, retryMessage) {
  const value = input.value.trim();
  const wholeNumber = /^\d{1,2}$/.test(value);
  if (wholeNumber) shift.current.attempts[attemptType]++;
  if (!wholeNumber || Number(value) !== expected) {
    input.setAttribute('aria-invalid', 'true');
    announce(wholeNumber ? retryMessage : 'Enter a whole number.');
    input.focus();
    input.select();
    return false;
  }
  input.removeAttribute('aria-invalid');
  return true;
}

function completeProduct(message) {
  shift.current.stage = 'done';
  renderTask();
  renderChecklist();
  if (shift.support === 'guided') renderShelf();
  announce(message, true);
  nextButton.focus();
}

function markFirstTry(element, attempts) {
  if (attempts === 1) {
    const mark = make('span', '✓', 'first-try-mark');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', 'Correct on the first try');
    element.append(mark);
  }
  return element;
}

function showSummary() {
  const countsOnly = shift.support === 'guided';
  const showRestock = shift.support === 'independent';
  const toRestock = shift.items.filter(product => restockAmount(product) > 0);
  byId('summary-message').textContent = `You checked ${shift.items.length} ${shift.items.length === 1 ? 'product' : 'products'}.`;
  byId('restock-summary').hidden = !showRestock;
  byId('no-restock').hidden = toRestock.length > 0;
  byId('restock-list').hidden = toRestock.length === 0;
  byId('restock-list').replaceChildren(...toRestock.map(product =>
    markFirstTry(make('li', `Bring ${restockAmount(product)} more · ${product.name}`), product.attempts.restock)
  ));
  byId('summary-target').hidden = countsOnly;
  byId('summary-status').hidden = countsOnly;
  const rows = shift.items.map(product => {
    const row = make('tr');
    const heading = make('th', product.name);
    heading.scope = 'row';
    row.append(heading, markFirstTry(make('td', String(product.actual)), product.attempts.count));
    if (!countsOnly) {
      row.append(make('td', String(product.target)), make('td', statusLabels[stockStatus(product)]));
    }
    return row;
  });
  byId('results').replaceChildren(...rows);
  showScreen('summary');
  byId('summary-title').focus();
}

function openSettings() {
  showScreen('setup');
  byId('setup-title').focus();
}

setupForm.addEventListener('change', event => {
  if (event.target.name === 'size') updateCountOptions();
});
setupForm.addEventListener('submit', event => {
  event.preventDefault();
  startShift();
});
byId('count-form').addEventListener('submit', event => {
  event.preventDefault();
  const product = shift.current;
  if (!checkNumber(countAnswer, product.actual, 'count', 'Check the shelf again and count each item once.')) return;
  if (shift.support === 'guided') {
    completeProduct(`Count recorded: ${product.actual}.`);
    return;
  }
  product.stage = 'compare';
  renderTask();
  byId('shelf-instructions').hidden = true;
  byId('back-to-count').hidden = true;
  announce('Count recorded.', true);
  byId('compare-heading').focus();
});
for (const button of compareButtons) {
  button.addEventListener('click', () => {
    const product = shift.current;
    const status = stockStatus(product);
    if (button.dataset.status !== status) {
      announce('Compare the number on the shelf with the shelf target. Try again.');
      return;
    }
    if (shift.support === 'independent' && status === 'low') {
      product.stage = 'restock';
      renderTask();
      announce('The shelf needs more. Find the difference between the two numbers.', true);
      restockAnswer.focus();
      return;
    }
    completeProduct({
      low: 'This shelf spot needs more stock.',
      equal: 'The shelf is at its target.',
      high: 'The shelf has more than its target.',
    }[status]);
  });
}
byId('restock-form').addEventListener('submit', event => {
  event.preventDefault();
  const amount = restockAmount(shift.current);
  if (checkNumber(restockAnswer, amount, 'restock', 'Try subtracting the shelf count from the shelf target.')) {
    completeProduct(`Add ${amount} to the restocking list.`);
  }
});
nextButton.addEventListener('click', () => {
  const index = shift.items.indexOf(shift.current) + 1;
  const ordered = [...shift.items.slice(index), ...shift.items.slice(0, index)];
  const next = ordered.find(product => product.stage !== 'done');
  if (next) selectProduct(next);
  else showSummary();
});
byId('exit-shift').addEventListener('click', () => {
  restartDialog.returnValue = '';
  restartDialog.showModal();
});
restartDialog.addEventListener('close', () => {
  if (restartDialog.returnValue === 'restart') openSettings();
});
byId('new-shift').addEventListener('click', startShift);
byId('change-settings').addEventListener('click', openSettings);
byId('look-at-shelves').addEventListener('click', () => byId('shelf-heading').focus());
byId('back-to-count').addEventListener('click', () => countAnswer.focus());
updateCountOptions();
