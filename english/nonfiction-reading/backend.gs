/**
 * Nonfiction Reading backend. Deploy as a separate Apps Script web app.
 * Set TEACHER_PASSWORD, then run setUpNonfictionReading from the editor.
 */
const CLASSROOM_ORIGIN = 'https://4951hochlag.github.io';
const STUDENT_INITIALS = ['A.D.', 'A.D.A.', 'G.A.', 'E.P.', 'G.M.', 'V.P.', 'M.F.', 'L.T.'];
const READINGS_TAB = 'Nonfiction Readings';
const ATTEMPTS_TAB = 'Nonfiction Attempts';
const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const PROFILE_PATTERN = /^[0-9a-f]{64}$/i;

function doGet() {
  return ContentService.createTextOutput('Nonfiction Reading backend');
}

function doPost(event) {
  const params = event && event.parameter || {};
  const nonce = UUID_PATTERN.test(params.nonce || '') ? params.nonce : '';
  let result;
  try {
    if (!nonce || (params.payload || '').length > 90000) invalid_('Invalid request.');
    const data = JSON.parse(params.payload || '{}');
    result = { ok: true, value: handle_(data) };
  } catch (error) {
    if (!error.publicMessage) console.error(error);
    result = { ok: false, error: error.publicMessage || 'The reading server could not complete the request.' };
  }
  const message = JSON.stringify({ type: 'nonfiction-response', nonce, ...result }).replaceAll('<', '\\u003c');
  return HtmlService.createHtmlOutput(
    '<script>window.top.postMessage(' + message + ', ' + JSON.stringify(CLASSROOM_ORIGIN) + ');</script>'
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function handle_(data) {
  switch (data.action) {
    case 'login':
      return login_(data.password);
    case 'catalog':
      return publishedReadings_().map(studentReading_);
    case 'progress':
      verifyStudent_(data);
      return attempts_()
        .filter(attempt => attempt.profile === data.profile && attempt.initials === data.initials)
        .map(({ readingId, score, total, submittedAt }) => ({ readingId, score, total, submittedAt }));
    case 'submit':
      verifyStudent_(data);
      return locked_(() => submit_(data));
    case 'teacher':
      requireTeacher_(data.token);
      return {
        readings: publishedReadings_(),
        attempts: attempts_().map(({ profile, ...attempt }) => attempt)
      };
    case 'save':
      requireTeacher_(data.token);
      return locked_(() => saveReading_(data.reading));
    case 'logout':
      if (PROFILE_PATTERN.test(data.token || '')) CacheService.getScriptCache().remove('teacher:' + data.token);
      return null;
    default:
      invalid_('Unknown action.');
  }
}

function invalid_(message) {
  const error = new Error(message);
  error.publicMessage = message;
  throw error;
}

function locked_(callback) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) invalid_('The server is busy. Try again.');
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function token_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replaceAll('-', '');
}

function login_(password) {
  const properties = PropertiesService.getScriptProperties();
  const expected = properties.getProperty('TEACHER_PASSWORD');
  if (!expected || !properties.getProperty('SPREADSHEET_ID')) invalid_('Teacher access has not been configured.');
  return locked_(() => {
    const cache = CacheService.getScriptCache();
    const failures = Number(cache.get('teacher-failures') || 0);
    if (failures >= 12) invalid_('Too many attempts. Try again in five minutes.');
    if (!sameSecret_(password, expected)) {
      cache.put('teacher-failures', String(failures + 1), 300);
      invalid_('Incorrect teacher password.');
    }
    cache.remove('teacher-failures');
    const token = token_();
    cache.put('teacher:' + token, 'yes', 3600);
    return token;
  });
}

function sameSecret_(provided, expected) {
  const first = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, typeof provided === 'string' ? provided : '');
  const second = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, expected);
  let diff = 0;
  first.forEach((value, index) => { diff |= value ^ second[index]; });
  return diff === 0;
}

function requireTeacher_(token) {
  if (!PROFILE_PATTERN.test(token || '') || CacheService.getScriptCache().get('teacher:' + token) !== 'yes') {
    invalid_('Sign in to the Teacher entrance again.');
  }
}

function verifyStudent_(data) {
  if (!STUDENT_INITIALS.includes(data.initials) || !PROFILE_PATTERN.test(data.profile || '')) {
    invalid_('Choose your student initials again.');
  }
}

function tab_(name) {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) invalid_('The class reading storage has not been configured.');
  const book = SpreadsheetApp.openById(id);
  const tab = book.getSheetByName(name);
  if (!tab) invalid_('The class reading storage has not been set up.');
  return tab;
}

function records_(name) {
  const tab = tab_(name);
  const rowCount = tab.getLastRow() - 1;
  if (rowCount <= 0) return [];
  return tab.getRange(2, 1, rowCount, 1).getValues()
    .filter(([value]) => value)
    .map(([value]) => JSON.parse(value));
}

/** Run once from the Apps Script editor after setting script properties. */
function setUpNonfictionReading() {
  const properties = PropertiesService.getScriptProperties();
  if ((properties.getProperty('TEACHER_PASSWORD') || '').length < 12) {
    throw new Error('Set a teacher password of at least 12 characters in Script Properties.');
  }
  const storedId = properties.getProperty('SPREADSHEET_ID');
  const book = storedId ? SpreadsheetApp.openById(storedId) : SpreadsheetApp.create('Mr. Scott’s Class – Nonfiction Reading Records');
  if (!storedId) properties.setProperty('SPREADSHEET_ID', book.getId());
  [READINGS_TAB, ATTEMPTS_TAB].forEach(name => {
    const tab = book.getSheetByName(name) || book.insertSheet(name);
    if (!tab.getLastRow()) {
      tab.getRange('A1').setValue('Record');
      tab.setFrozenRows(1);
      tab.setColumnWidth(1, 340);
    }
  });
}

function publishedReadings_() {
  const latest = new Map();
  records_(READINGS_TAB).forEach(reading => latest.set(reading.id, reading));
  return Array.from(latest.values());
}

function studentReading_(reading) {
  return {
    ...reading,
    questions: reading.questions.map(({ correct, ...question }) => question)
  };
}

function string_(value, max, name) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    invalid_(name + ' must contain 1 to ' + max + ' characters.');
  }
  return value.trim();
}

function saveReading_(input) {
  const title = string_(input.title, 100, 'The title');
  const passage = string_(input.passage, 12000, 'The passage');
  if (!Array.isArray(input.questions) || !input.questions.length || input.questions.length > 18) {
    invalid_('Add between 1 and 18 questions.');
  }
  const questions = input.questions.map((question, index) => {
    const prompt = string_(question.prompt, 500, 'Question ' + (index + 1));
    if (question.type === 'written') return { type: 'written', prompt };
    if (question.type !== 'choice' || !Array.isArray(question.options) ||
        question.options.length < 2 || question.options.length > 5 ||
        !Number.isInteger(question.correct) || question.correct < 0 || question.correct >= question.options.length) {
      invalid_('Check the answer choices for question ' + (index + 1) + '.');
    }
    const options = question.options.map(option => string_(option, 300, 'Each answer choice'));
    if (new Set(options.map(option => option.toLowerCase())).size !== options.length) {
      invalid_('Use different choices for question ' + (index + 1) + '.');
    }
    return { type: 'choice', prompt, options, correct: question.correct };
  });
  if (!questions.some(question => question.type === 'choice')) invalid_('Add at least one multiple-choice question.');

  if (!UUID_PATTERN.test(input.saveId || '')) invalid_('Open the reading editor again.');
  const versions = records_(READINGS_TAB);
  const previous = versions.find(reading => reading.version === input.saveId);
  if (previous) return previous;
  let id = Utilities.getUuid();
  if (input.id) {
    const current = versions.filter(reading => reading.id === input.id).pop();
    if (!current || current.version !== input.version) invalid_('This reading changed. Reload the Teacher entrance before editing it again.');
    id = current.id;
  }
  const reading = { id, version: input.saveId, title, passage, questions };
  appendRecord_(READINGS_TAB, reading);
  SpreadsheetApp.flush();
  return reading;
}

function appendRecord_(tab, record) {
  const value = JSON.stringify(record);
  if (value.length > 49000) invalid_('This record is too long. Shorten the text and try again.');
  tab_(tab).appendRow([value]);
}

function attempts_() {
  return records_(ATTEMPTS_TAB);
}

function submit_(data) {
  if (!UUID_PATTERN.test(data.attemptId || '')) invalid_('Restart this attempt.');
  const existing = attempts_().find(attempt => attempt.id === data.attemptId);
  if (existing) {
    if (existing.profile !== data.profile || existing.initials !== data.initials ||
        existing.readingId !== data.readingId || existing.version !== data.version) invalid_('Restart this attempt.');
    return { score: existing.score, total: existing.total };
  }
  const reading = records_(READINGS_TAB)
    .find(item => item.id === data.readingId && item.version === data.version);
  if (!reading) invalid_('This reading could not be found. Open it again from My Progress.');
  if (!Array.isArray(data.answers) || data.answers.length !== reading.questions.length) {
    invalid_('Answer every question before submitting.');
  }

  let score = 0;
  let total = 0;
  const written = [];
  reading.questions.forEach((question, index) => {
    const answer = data.answers[index];
    if (question.type === 'written') {
      written.push({ prompt: question.prompt, answer: string_(answer, 1200, 'Answer ' + (index + 1)) });
    } else {
      if (!Number.isInteger(answer) || answer < 0 || answer >= question.options.length) invalid_('Choose an answer for question ' + (index + 1) + '.');
      total++;
      if (question.correct === answer) score++;
    }
  });
  appendRecord_(ATTEMPTS_TAB, {
    id: data.attemptId, profile: data.profile, initials: data.initials,
    readingId: reading.id, version: reading.version, title: reading.title,
    score, total, written, submittedAt: new Date().toISOString()
  });
  SpreadsheetApp.flush();
  return { score, total };
}
