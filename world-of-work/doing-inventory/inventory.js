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
const stockroomAnswer = byId('stockroom-answer');
const stockroomPrompts = {
  stockroom: 'How many are in the stockroom?',
  bring: 'How many can you bring to the shelf?',
  shortage: 'How many are still needed on the shelf?',
};
const nextButton = byId('next-product');
const compareButtons = [...document.querySelectorAll('[data-status]')];
const feedback = byId('feedback');
const shelvesPanel = byId('shelves');
const screens = ['setup', 'shift', 'summary'];
const restartDialog = byId('restart-dialog');
let shift;
let drag;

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

function stockroomInventory(scenario) {
  const target = randomInt(2, 10);
  if (scenario === 'full') return { target, actual: randomInt(target, 10), stockroom: randomInt(0, 10) };

  const actual = randomInt(0, target - (scenario === 'short' ? 2 : 1));
  const needed = target - actual;
  let stockroom = 0;
  if (scenario === 'enough') stockroom = randomInt(needed, 10);
  if (scenario === 'short') stockroom = randomInt(1, needed - 1);
  return { target, actual, stockroom };
}

function startShift() {
  const { name } = shiftSizes[setupForm.elements.size.value];
  const selected = shuffle(products).slice(0, Number(productCount.value));
  const support = setupForm.elements.support.value;
  const scenarios = [];
  if (support === 'stockroom') {
    const [first, other] = shuffle(['enough', 'short']);
    scenarios.push(first, ...shuffle([other, 'full', 'empty']));
  }
  const items = selected.map(([name, id], index) => ({
    name, id,
    ...(support === 'stockroom'
      ? stockroomInventory(scenarios[index % scenarios.length])
      : { actual: randomInt(0, 10), target: randomInt(2, 10) }),
    stage: 'count',
    attempts: { count: 0, restock: 0, stockroom: 0, bring: 0, shortage: 0 },
    marked: new Set(),
    moved: 0,
  }));
  const shelfOrder = shuffle(items);
  const shelves = [];
  for (let index = 0; index < shelfOrder.length; index += shelfCapacity) {
    const shelf = shelfOrder.slice(index, index + shelfCapacity);
    for (const item of shelf) item.shelf = shelves.length;
    shelves.push(shelf);
  }
  shift = { name, support, items, shelves, current: items[0], shelf: 0 };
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

function renderShelfSpot(product, quantity, location = product.name) {
  const stockroom = location === 'In the stockroom';
  const spot = make('section', '', 'shelf-spot');
  spot.classList.toggle('highlight', canMark(product));
  spot.classList.toggle('stockroom-spot', stockroom);
  const label = make('h4', location, 'shelf-label');
  label.id = stockroom ? 'stockroom-spot' : 'spot-' + product.id;
  spot.setAttribute('aria-labelledby', label.id);
  spot.append(label);
  const rowCount = Math.max(1, Math.ceil(quantity / itemsPerShelfRow));
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
    const row = make('div', '', 'shelf-row');
    const firstItem = rowIndex * itemsPerShelfRow;
    const lastItem = Math.min(firstItem + itemsPerShelfRow, quantity);
    for (let index = firstItem; index < lastItem; index++) {
      const unit = makeUnit(product, index);
      if (stockroom && canMoveStock(product)) {
        unit.classList.add('movable-stock');
        unit.querySelector('img').draggable = false;
      }
      row.append(unit);
    }
    if (quantity === 0) {
      row.append(make('p', stockroom ? 'Empty stockroom spot' : 'Empty shelf spot', 'empty-spot'));
    }
    spot.append(row);
  }
  return spot;
}

function renderShelf(focusShelfButton = false) {
  const nav = byId('shelf-nav');
  const product = shift.current;
  const roomView = shift.support === 'stockroom' && (
    product.stage in stockroomPrompts || product.stage === 'transfer' || product.stage === 'done'
  );
  byId('shelf-heading').textContent = roomView ? 'Shelf and Stockroom' : 'Store shelves';
  const instructions = byId('shelf-instructions');
  const back = byId('back-to-count');
  if (roomView) {
    nav.hidden = true;
    instructions.hidden = true;
    back.hidden = !(product.stage in stockroomPrompts);
    back.textContent = 'Back to answer';
    const shelf = renderShelfSpot(product, product.actual + product.moved, 'On the shelf');
    shelf.classList.toggle('drop-shelf', canMoveStock(product));
    shelvesPanel.replaceChildren(
      shelf,
      renderShelfSpot(product, product.stockroom - product.moved, 'In the stockroom')
    );
    updateTally();
    return;
  }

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

  const spots = shift.shelves[shift.shelf].map(item =>
    renderShelfSpot(item, item.actual + item.moved)
  );
  shelvesPanel.replaceChildren(...spots);
  instructions.hidden = product.stage !== 'count';
  back.hidden = instructions.hidden;
  back.textContent = 'Back to count';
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

function plannedTransfer(product) {
  return Math.min(restockAmount(product), product.stockroom);
}

function renderStockroomTask(product) {
  const { stage } = product;
  const answering = stage in stockroomPrompts;
  byId('stockroom-form').hidden = !answering;
  const moving = stage === 'bring' || stage === 'transfer';
  const canMove = canMoveStock(product);
  byId('transfer').hidden = !moving || plannedTransfer(product) === 0;
  byId('transfer-instructions').hidden = !canMove;
  byId('move-stock').disabled = !canMove;
  if (moving) {
    byId('transfer-progress').textContent = stage === 'transfer'
      ? product.moved + ' of ' + plannedTransfer(product) + ' moved'
      : 'Moved to shelf: ' + product.moved;
  }
  if (!answering) return;

  byId('stockroom-question').textContent = stage === 'bring' && product.moved
    ? 'How many can you bring to the shelf in total?'
    : stockroomPrompts[stage];
  const facts = byId('stockroom-facts');
  facts.hidden = stage === 'stockroom';
  if (stage === 'stockroom') return;
  const numbers = stage === 'bring'
    ? [
      [product.moved ? 'Shelf needed' : 'Shelf needs', restockAmount(product)],
      [product.moved ? 'Started in stockroom' : 'In the stockroom', product.stockroom],
    ]
    : [['On the shelf now', product.actual + product.moved], ['Shelf target', product.target]];
  facts.replaceChildren(...numbers.map(([label, amount]) => {
    const fact = make('div', label);
    fact.append(make('strong', String(amount)));
    return fact;
  }));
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
  byId('restock-question').textContent = shift.support === 'stockroom'
    ? 'How many more does the shelf need?'
    : 'How many more will you bring?';
  renderStockroomTask(product);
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
  for (const input of [countAnswer, restockAnswer, stockroomAnswer]) {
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
  if (shift.support === 'guided' || shift.support === 'stockroom') renderShelf();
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

function stockroomResult(product) {
  const row = make('li');
  const values = make('dl', '', 'stockroom-result-values');
  const stats = [
    ['Counted on shelf', product.actual, 'count'],
    ['Counted in stockroom', product.stockroom, 'stockroom'],
    ['Needed before moving', restockAmount(product), 'restock'],
    ['Moved to shelf', product.moved, 'bring'],
    ['On shelf now', product.actual + product.moved],
    ['Still needed', restockAmount(product) - product.moved, 'shortage'],
  ];
  for (const [label, amount, attempt] of stats) {
    const stat = make('div');
    stat.append(make('dt', label), markFirstTry(make('dd', String(amount)), product.attempts[attempt]));
    values.append(stat);
  }
  row.append(make('h4', product.name), values);
  return row;
}

function showSummary() {
  const countsOnly = shift.support === 'guided';
  const stockroomMode = shift.support === 'stockroom';
  const showRestock = shift.support === 'independent' || stockroomMode;
  const toRestock = shift.items.filter(product => restockAmount(product) - product.moved > 0);
  byId('summary-message').textContent = `You checked ${shift.items.length} ${shift.items.length === 1 ? 'product' : 'products'}.`;
  byId('restock-summary').hidden = !showRestock;
  byId('no-restock').hidden = toRestock.length > 0;
  byId('restock-list').hidden = toRestock.length === 0;
  byId('restock-summary-title').textContent = stockroomMode ? 'Stock still needed' : 'Restocking list';
  byId('restock-list').replaceChildren(...toRestock.map(product => {
    const amount = restockAmount(product) - product.moved;
    if (stockroomMode) return make('li', product.name + ' · ' + amount + ' more needed');
    return markFirstTry(make('li', 'Bring ' + amount + ' more · ' + product.name), product.attempts.restock);
  }));
  byId('summary-table').hidden = stockroomMode;
  byId('stockroom-results').hidden = !stockroomMode;
  byId('stockroom-result-list').replaceChildren(...(stockroomMode ? shift.items.map(stockroomResult) : []));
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

function showStockroomStage(stage, message) {
  shift.current.stage = stage;
  stockroomAnswer.value = '';
  stockroomAnswer.removeAttribute('aria-invalid');
  renderTask();
  renderShelf();
  announce(message, true);
  (stage === 'transfer' ? byId('move-stock') : stockroomAnswer).focus();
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
    if (status === 'low' && (shift.support === 'independent' || shift.support === 'stockroom')) {
      product.stage = 'restock';
      renderTask();
      announce('The shelf needs more. Find the difference between the two numbers.', true);
      restockAnswer.focus();
      return;
    }
    if (shift.support === 'stockroom') {
      showStockroomStage('stockroom', 'The shelf has enough. Count what is in the stockroom.');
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
  if (!checkNumber(restockAnswer, amount, 'restock', 'Try subtracting the shelf count from the shelf target.')) return;
  if (shift.support === 'stockroom') {
    showStockroomStage('stockroom', 'Now count what is in the stockroom.');
    return;
  }
  completeProduct('Add ' + amount + ' to the restocking list.');
});
byId('stockroom-form').addEventListener('submit', event => {
  event.preventDefault();
  const product = shift.current;
  if (product.stage === 'stockroom') {
    if (!checkNumber(stockroomAnswer, product.stockroom, 'stockroom', 'Count each item in the stockroom once.')) return;
    if (restockAmount(product) === 0) {
      completeProduct('Stockroom count recorded. This shelf does not need more.');
      return;
    }
    showStockroomStage('bring', 'Work out how many you can bring from the stockroom.');
    return;
  }
  if (product.stage === 'bring') {
    const amount = plannedTransfer(product);
    if (!checkNumber(stockroomAnswer, amount, 'bring', 'Use the smaller of the two amounts.')) return;
    if (product.moved === amount) {
      const message = amount ? 'Items moved.' : 'The stockroom is empty.';
      showStockroomStage('shortage', message + ' Check how many are still needed.');
    } else {
      showStockroomStage('transfer', 'Move the items one at a time.');
    }
    return;
  }
  if (product.stage === 'shortage') {
    const remaining = restockAmount(product) - product.moved;
    if (checkNumber(stockroomAnswer, remaining, 'shortage', 'Compare the new shelf count with the shelf target.')) {
      completeProduct(remaining ? remaining + ' still needed.' : 'The shelf is at its target.');
    }
  }
});
function canMoveStock(product) {
  return (product.stage === 'bring' || product.stage === 'transfer') &&
    product.moved < plannedTransfer(product);
}

function moveStock() {
  const product = shift.current;
  if (!canMoveStock(product)) return;
  product.moved++;
  if (product.moved === plannedTransfer(product)) {
    if (product.stage === 'transfer') {
      showStockroomStage('shortage', 'Items moved. Check how many are still needed.');
      return;
    }
    announce('Enter the total number you moved to the shelf.', true);
  }
  renderStockroomTask(product);
  renderShelf();
}
byId('move-stock').addEventListener('click', moveStock);

function shelfAtPointer(x, y) {
  return document.elementFromPoint(x, y)?.closest('.drop-shelf');
}

function updateDrag() {
  const shelf = shelfAtPointer(drag.x, drag.y);
  drag.target?.classList.remove('over-shelf');
  shelf?.classList.add('over-shelf');
  drag.target = shelf;
}

function scrollDuringDrag() {
  if (!drag) return;
  const edge = 60;
  const viewport = window.visualViewport?.height ?? window.innerHeight;
  if (drag.y < edge || drag.y > viewport - edge) {
    const distance = drag.y < edge ? drag.y - edge : drag.y - viewport + edge;
    window.scrollBy(0, Math.max(-14, Math.min(14, distance / 3)));
    updateDrag();
  }
  drag.frame = requestAnimationFrame(scrollDuringDrag);
}

function finishDrag(event) {
  if (!drag || drag.pointerId !== event.pointerId) return;
  const landed = event.type === 'pointerup' && shift.current === drag.product &&
    shelfAtPointer(event.clientX, event.clientY);
  cancelAnimationFrame(drag.frame);
  drag.target?.classList.remove('over-shelf');
  drag.unit.classList.remove('moving-stock');
  drag.preview.remove();
  drag = null;
  if (landed) moveStock();
}

shelvesPanel.addEventListener('pointerdown', event => {
  if (drag || event.button !== 0) return;
  const unit = event.target.closest('.movable-stock');
  if (!unit) return;
  event.preventDefault();
  const preview = unit.querySelector('img').cloneNode();
  preview.className = 'stock-drag-preview';
  preview.style.width = unit.getBoundingClientRect().width + 'px';
  document.body.append(preview);
  unit.classList.add('moving-stock');
  drag = { unit, preview, pointerId: event.pointerId, product: shift.current, target: null };
  shelvesPanel.setPointerCapture(event.pointerId);
  drag.x = event.clientX;
  drag.y = event.clientY;
  preview.style.left = drag.x + 'px';
  preview.style.top = drag.y + 'px';
  drag.frame = requestAnimationFrame(scrollDuringDrag);
});

shelvesPanel.addEventListener('pointermove', event => {
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  drag.preview.style.left = drag.x + 'px';
  drag.preview.style.top = drag.y + 'px';
  updateDrag();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  shelvesPanel.addEventListener(type, finishDrag);
}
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
byId('look-at-stockroom').addEventListener('click', () => byId('shelf-heading').focus());
byId('back-to-count').addEventListener('click', () => {
  (shift.current.stage in stockroomPrompts ? stockroomAnswer : countAnswer).focus();
});
updateCountOptions();
