'use strict';

const get = (id) => document.getElementById(id);
const bankKey = 'mrscottsclass.writing-sentences.bank.v1';
const pictures = {
  2: 'People having lunch outside',
  4: 'A girl holding a piglet',
  6: 'A little bird on a branch',
};
const starters = [
  {
    first: 'It is sitting on a tree branch.',
    second: 'It is singing a special song.',
    word: 'and',
    model: 'It is sitting on a tree branch, and it is singing a special song.',
    picture: 6,
  },
  {
    first: 'The couple were invited to lunch.',
    second: 'Their friends were invited too.',
    word: 'and',
    model: 'The couple were invited to lunch, and their friends were invited too.',
    picture: 2,
  },
  {
    first: 'She’s playing with the animals.',
    second: 'She can’t pick up the piglets.',
    word: 'but',
    model: 'She’s playing with the animals, but she can’t pick up the piglets.',
    picture: 4,
  },
  {
    first: 'I wanted to play outside.',
    second: 'It was raining.',
    word: 'but',
    model: 'I wanted to play outside, but it was raining.',
    illustration: {name: 'playing-outside-in-rain', description: 'A teenager with a soccer ball looks out at the rain'},
  },
  {
    first: 'We counted the notebooks.',
    second: 'We counted the pencil cases too.',
    word: 'and',
    model: 'We counted the notebooks, and we counted the pencil cases too.',
    illustration: {name: 'notebooks-and-pencil-cases', description: 'Notebooks and pencil cases lined up on a desk'},
  },
  {
    first: 'I opened my lunch bag.',
    second: 'My sandwich wasn’t inside.',
    word: 'but',
    model: 'I opened my lunch bag, but my sandwich wasn’t inside.',
    illustration: {name: 'empty-lunch-bag', description: 'A student looks inside an open lunch bag'},
  },
  {
    first: 'The door was open.',
    second: 'Nobody came in.',
    word: 'but',
    model: 'The door was open, but nobody came in.',
    illustration: {name: 'open-classroom-door', description: 'An open door leads to an empty school hallway'},
  },
  {
    first: 'The class made bookmarks.',
    second: 'The class also made greeting cards.',
    word: 'and',
    model: 'The class made bookmarks, and the class also made greeting cards.',
    illustration: {name: 'bookmarks-and-greeting-cards', description: 'Students make paper bookmarks and greeting cards'},
  },
  {
    first: 'I fed the dog.',
    second: 'I filled its water bowl too.',
    word: 'and',
    model: 'I fed the dog, and I filled its water bowl too.',
    illustration: {name: 'dog-food-and-water', description: 'A dog waits beside its food and water bowls'},
  },
  {
    first: 'The shelf was empty.',
    second: 'The stockroom had more boxes.',
    word: 'but',
    model: 'The shelf was empty, but the stockroom had more boxes.',
    illustration: {name: 'empty-shelf-stockroom', description: 'An empty shelf beside a stockroom full of boxes'},
  },
  {
    first: 'We set out the plates.',
    second: 'We put napkins on the table too.',
    word: 'and',
    model: 'We set out the plates, and we put napkins on the table too.',
    illustration: {name: 'plates-and-napkins', description: 'Hands place napkins next to plates on a table'},
  },
  {
    first: 'I tried to zip my coat.',
    second: 'The zipper was stuck.',
    word: 'but',
    model: 'I tried to zip my coat, but the zipper was stuck.',
    illustration: {name: 'stuck-coat-zipper', description: 'Hands tug at the zipper of a coat'},
  },
  {
    first: 'The band played a song.',
    second: 'The crowd clapped along.',
    word: 'and',
    model: 'The band played a song, and the crowd clapped along.',
    illustration: {name: 'band-and-applause', description: 'People clap as a band plays on stage'},
  },
  {
    first: 'The bus stopped at the school.',
    second: 'The students got off.',
    word: 'and',
    model: 'The bus stopped at the school, and the students got off.',
    illustration: {name: 'students-leaving-school-bus', description: 'Students step off a yellow school bus'},
  },
  {
    first: 'I wanted to buy the blue hat.',
    second: 'The store had only red hats.',
    word: 'but',
    model: 'I wanted to buy the blue hat, but the store had only red hats.',
    illustration: {name: 'red-hats-in-store', description: 'A shopper looks at a display of red hats'},
  },
  {
    first: 'I pressed the light switch.',
    second: 'The lights stayed off.',
    word: 'but',
    model: 'I pressed the light switch, but the lights stayed off.',
    illustration: {name: 'light-switch', description: 'A hand touches the light switch beside an unlit lamp'},
  },
  {
    first: 'We washed the apples.',
    second: 'We sliced them for snack.',
    word: 'and',
    model: 'We washed the apples, and we sliced them for snack.',
    illustration: {name: 'sliced-apples', description: 'Apple slices and whole apples on a cutting board'},
  },
  {
    first: 'The puzzle looked easy.',
    second: 'It took us an hour to finish.',
    word: 'but',
    model: 'The puzzle looked easy, but it took us an hour to finish.',
    illustration: {name: 'jigsaw-puzzle', description: 'A student works on a partly finished jigsaw puzzle'},
  },
  {
    first: 'The cashier scanned the items.',
    second: 'The customer paid for them.',
    word: 'and',
    model: 'The cashier scanned the items, and the customer paid for them.',
    illustration: {name: 'cashier-and-customer', description: 'A cashier scans items while a customer pays'},
  },
  {
    first: 'The runner tied her shoes.',
    second: 'She stretched her legs too.',
    word: 'and',
    model: 'The runner tied her shoes, and she stretched her legs too.',
    illustration: {name: 'runner-stretching', description: 'A runner wearing running shoes stretches on a track'},
  },
  {
    first: 'I knocked on the door.',
    second: 'No one answered.',
    word: 'but',
    model: 'I knocked on the door, but no one answered.',
    illustration: {name: 'knocking-on-door', description: 'A hand knocks on a closed door'},
  },
  {
    first: 'The bird picked up a twig.',
    second: 'It carried the twig to its nest.',
    word: 'and',
    model: 'The bird picked up a twig, and it carried the twig to its nest.',
    illustration: {name: 'bird-with-twig', description: 'A bird holds a twig beside its nest'},
  },
  {
    first: 'I put my phone on the charger.',
    second: 'The battery stayed at five percent.',
    word: 'but',
    model: 'I put my phone on the charger, but the battery stayed at five percent.',
    illustration: {name: 'phone-on-charger', description: 'A phone on a charging cable shows a low battery'},
  },
];

function validPair(pair) {
  return pair && ['and', 'but'].includes(pair.word)
    && typeof pair.first === 'string' && pair.first.trim() && pair.first.length <= 180
    && typeof pair.second === 'string' && pair.second.trim() && pair.second.length <= 180
    && typeof pair.model === 'string' && pair.model.length <= 380
    && (pair.picture === undefined || Object.hasOwn(pictures, pair.picture));
}

function readBank() {
  try {
    const entries = JSON.parse(localStorage.getItem(bankKey) || '[]');
    return Array.isArray(entries) ? entries.filter(validPair) : [];
  } catch {
    return [];
  }
}

function readAssignment() {
  const hash = new URLSearchParams(location.hash.slice(1));
  if (!hash.has('pairs')) return null;
  try {
    const pairs = JSON.parse(hash.get('pairs'));
    if (Array.isArray(pairs) && pairs.length > 0 && pairs.every(validPair)) return pairs;
  } catch {
    // Show the starter activity when a link is incomplete.
  }
  get('assignment-status').textContent = 'This practice link could not be read. The starter sentences are ready below.';
  return null;
}

let customPairs = readBank();
let assignment = readAssignment();
let round;
let index;
let answers;
let wordChosen;
let teacherUnlocked = false;
let bankChanged = false;
let editing = null;
const selected = new Set([...starters, ...customPairs]);

function startRound() {
  round = assignment || [...starters, ...customPairs];
  index = 0;
  answers = [];
  bankChanged = false;
  renderPair();
}

function renderPair() {
  const pair = round[index];
  wordChosen = false;
  get('practice').hidden = false;
  get('finished').hidden = true;
  get('progress-text').textContent = `Pair ${index + 1} of ${round.length}`;
  get('progress-bar').max = round.length;
  get('progress-bar').value = answers.length;
  get('sentence-one').textContent = pair.first;
  get('sentence-two').textContent = pair.second;
  const picture = get('picture');
  // Older student links include the sentence text but carry no illustration metadata.
  const illustration = starters.find((starter) =>
    starter.first === pair.first && starter.second === pair.second && starter.word === pair.word
  )?.illustration;
  picture.hidden = !pair.picture && !illustration;
  picture.classList.toggle('illustration', Boolean(illustration));
  if (illustration) {
    picture.src = `images/${illustration.name}.webp`;
    picture.alt = illustration.description;
  } else if (pair.picture) {
    picture.src = `../picture-sentences/images/activity_7_image_0${pair.picture}.jpg`;
    picture.alt = pictures[pair.picture];
  }
  get('word-picker').hidden = false;
  get('word-feedback').textContent = '';
  get('write-form').hidden = true;
  get('student-sentence').value = '';
  get('compare').hidden = true;
}

function chooseWord(word) {
  if (wordChosen) return;
  const correct = round[index].word === word;
  const feedback = get('word-feedback');
  feedback.dataset.tone = correct ? 'success' : 'error';
  if (!correct) {
    feedback.textContent = word === 'and'
      ? 'The second idea shows a difference. Try again.'
      : 'The second idea adds something. Try again.';
    return;
  }
  wordChosen = true;
  feedback.textContent = word === 'and' ? 'Yes. And adds an idea.' : 'Yes. But shows a difference.';
  get('chosen-word').textContent = word;
  get('write-form').hidden = false;
  get('student-sentence').focus();
  get('word-picker').hidden = true;
}

function checkSentence(event) {
  event.preventDefault();
  const input = get('student-sentence');
  const sentence = input.value.trim();
  if (!sentence) {
    input.setCustomValidity('Write your sentence first.');
    input.reportValidity();
    return;
  }
  const {word, model} = round[index];
  if (!new RegExp(`\\b${word}\\b`, 'i').test(sentence)) {
    input.setCustomValidity(`Use the word “${word}” to join your ideas.`);
    input.reportValidity();
    return;
  }
  answers[index] = sentence;
  get('student-answer').textContent = sentence;
  get('model-text').textContent = model;
  get('model-answer').hidden = !model;
  get('next').textContent = index + 1 === round.length ? 'Finish' : 'Next pair';
  get('compare').hidden = false;
  get('next').focus();
  get('write-form').hidden = true;
}

function nextPair() {
  index += 1;
  if (index < round.length) {
    renderPair();
    get('practice-heading').focus();
    return;
  }
  const list = get('finished-answers');
  list.replaceChildren(...answers.map((answer) => {
    const item = document.createElement('li');
    item.textContent = answer;
    return item;
  }));
  get('practice').hidden = true;
  get('finished').hidden = false;
  get('finished-heading').focus();
}

function showMode(mode) {
  const teacher = mode === 'teacher';
  get('student-mode').setAttribute('aria-pressed', String(!teacher));
  get('teacher-mode').setAttribute('aria-pressed', String(teacher));
  get('student').hidden = teacher;
  get('teacher').hidden = !teacher;
  if (!teacher && bankChanged && !assignment) startRound();
  if (teacher && !teacherUnlocked) get('password').focus();
}

// Daily Journal and this editor use the same server-verified classroom teacher sign-in.
function verifyTeacher(password) {
  const endpoint = 'https://script.google.com/macros/s/AKfycbzPmBdDMatCWREnwl0yLK8rwIM6sLdflmPjLw6rftyf-Kjt1ihtD3H0-tE3yT-F_2rr/exec';
  return new Promise((resolve, reject) => {
    const nonce = crypto.randomUUID();
    const frame = document.createElement('iframe');
    frame.name = `sentence_teacher_${nonce}`;
    frame.title = 'Classroom teacher sign-in';
    frame.hidden = true;
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = endpoint;
    form.target = frame.name;
    form.hidden = true;
    for (const [name, value] of Object.entries({action: 'teacher-login', password, nonce})) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = name;
      field.value = value;
      form.append(field);
    }
    function finish(error) {
      clearTimeout(timeout);
      window.removeEventListener('message', receive);
      frame.remove();
      form.remove();
      if (error) reject(error);
      else resolve();
    }
    function receive(event) {
      const trusted = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|google\.com)$/.test(event.origin);
      const data = event.data;
      if (!trusted || data?.nonce !== nonce || data.type !== 'mrscott-teacher-login-result') return;
      finish(data.success && data.token ? null : Error('The teacher password was not accepted.'));
    }
    const timeout = setTimeout(() => finish(Error('The classroom sign-in timed out. Try again.')), 25000);
    window.addEventListener('message', receive);
    document.body.append(frame, form);
    try {
      form.submit();
    } catch {
      finish(Error('The classroom sign-in could not connect. Try again.'));
    }
  });
}

async function signIn(event) {
  event.preventDefault();
  const input = get('password');
  const status = get('teacher-status');
  get('sign-in').disabled = true;
  status.textContent = 'Checking teacher password…';
  try {
    await verifyTeacher(input.value);
    teacherUnlocked = true;
    get('teacher-login').hidden = true;
    get('teacher-tools').hidden = false;
    status.textContent = '';
    renderBank();
    if (!get('teacher').hidden) get('first').focus();
  } catch (error) {
    status.textContent = error.message;
    if (!get('teacher').hidden) input.focus();
  } finally {
    input.value = '';
    get('sign-in').disabled = false;
  }
}

function clearShare() {
  get('share-fallback').hidden = true;
  get('share-status').textContent = '';
}

function renderBank() {
  const items = [...starters, ...customPairs].map((pair) => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = selected.has(pair);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selected.add(pair);
      else selected.delete(pair);
      clearShare();
    });
    const text = document.createElement('span');
    text.textContent = `${pair.first} ${pair.second} (${pair.word})`;
    label.append(checkbox, text);
    item.append(label);
    if (customPairs.includes(pair)) {
      const actions = document.createElement('div');
      actions.className = 'actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.textContent = 'Edit';
      edit.setAttribute('aria-label', `Edit pair: ${pair.first}`);
      edit.addEventListener('click', () => editPair(pair));
      actions.append(edit);
      item.append(actions);
    }
    return item;
  });
  get('pair-list').replaceChildren(...items);
}

function editPair(pair) {
  editing = pair;
  get('first').value = pair.first;
  get('second').value = pair.second;
  get('connector').value = pair.word;
  get('model').value = pair.model;
  get('form-heading').textContent = 'Edit sentence pair';
  get('save-pair').textContent = 'Save changes';
  get('cancel-edit').hidden = false;
  get('first').focus();
}

function resetEditor() {
  editing = null;
  get('pair-form').reset();
  get('form-heading').textContent = 'Add a sentence pair';
  get('save-pair').textContent = 'Add pair';
  get('cancel-edit').hidden = true;
}

function savePair(event) {
  event.preventDefault();
  const pair = {
    first: get('first').value.trim(),
    second: get('second').value.trim(),
    word: get('connector').value,
    model: get('model').value.trim(),
  };
  const status = get('teacher-status');
  if (!validPair(pair)) {
    status.textContent = 'Enter both sentences and choose a joining word.';
    return;
  }
  const updated = editing ? customPairs.map((entry) => entry === editing ? pair : entry) : [...customPairs, pair];
  try {
    localStorage.setItem(bankKey, JSON.stringify(updated));
  } catch {
    status.textContent = 'This browser could not save the pair. Your text is still in the form.';
    return;
  }
  customPairs = updated;
  if (!editing || selected.delete(editing)) selected.add(pair);
  status.textContent = editing ? 'Changes saved.' : 'Sentence pair added.';
  bankChanged = true;
  resetEditor();
  clearShare();
  renderBank();
  get('first').focus();
}

async function shareAssignment() {
  const pairs = [...starters, ...customPairs].filter((pair) => selected.has(pair));
  const status = get('share-status');
  clearShare();
  if (!pairs.length) {
    status.textContent = 'Select at least one pair to share.';
    return;
  }
  const url = new URL(location.pathname, location.origin);
  const assignmentPairs = pairs.map(({first, second, word, model, picture}) =>
    ({first, second, word, model, picture})
  );
  url.hash = new URLSearchParams({pairs: JSON.stringify(assignmentPairs)}).toString();
  if (url.href.length > 8000) {
    status.textContent = 'This link is too long to share easily. Select fewer pairs and try again.';
    return;
  }
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = 'Student link copied.';
  } catch {
    get('share-url').value = url.href;
    get('share-fallback').hidden = false;
    get('share-url').select();
    status.textContent = 'Copy the selected link and share it with your students.';
  }
}

get('student-mode').addEventListener('click', () => showMode('student'));
get('teacher-mode').addEventListener('click', () => showMode('teacher'));
document.querySelectorAll('[data-word]').forEach((button) => {
  button.addEventListener('click', () => chooseWord(button.dataset.word));
});
get('write-form').addEventListener('submit', checkSentence);
get('student-sentence').addEventListener('input', (event) => event.target.setCustomValidity(''));
get('revise').addEventListener('click', () => {
  get('compare').hidden = true;
  get('write-form').hidden = false;
  get('student-sentence').focus();
});
get('next').addEventListener('click', nextPair);
get('restart').addEventListener('click', () => {
  startRound();
  get('practice-heading').focus();
});
get('teacher-login').addEventListener('submit', signIn);
get('pair-form').addEventListener('submit', savePair);
get('cancel-edit').addEventListener('click', () => {
  resetEditor();
  get('first').focus();
});
get('share').addEventListener('click', shareAssignment);
get('sign-out').addEventListener('click', () => {
  teacherUnlocked = false;
  resetEditor();
  clearShare();
  get('teacher-status').textContent = '';
  get('teacher-tools').hidden = true;
  get('teacher-login').hidden = false;
  get('password').focus();
});
window.addEventListener('hashchange', () => {
  get('assignment-status').textContent = '';
  assignment = readAssignment();
  startRound();
  showMode('student');
});
startRound();
