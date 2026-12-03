"use strict";

const STUDENTS = ["A.D.", "A.D.A.", "G.A.", "E.P.", "G.M.", "V.P.", "M.F.", "L.T."];
const ENDPOINT = window.NONFICTION_ENDPOINT;
const ENDPOINT_PATTERN = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
const RESPONSE_ORIGIN = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent\.com|google\.com)$/;
const VIEWS = ["student-login", "student-home", "activity", "student-result", "teacher-login", "teacher-home", "editor"];
const get = id => document.getElementById(id);
let student = null;
let profile = null;
let teacherToken = null;
let catalog = [];
let progress = [];
let teacherData = { readings: [], attempts: [] };
let reading = null;
let draft = null;
let editing = null;
let editingSaveId = null;
let questionCounter = 0;
let busy = false;

function make(tag, content, attributes = {}) {
  const node = document.createElement(tag);
  if (content !== null) node.textContent = content;
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function button(label, callback) {
  const control = make("button", label, { type: "button" });
  control.addEventListener("click", () => { if (!busy) callback(); });
  return control;
}

function show(view, focusId) {
  const teacher = ["teacher-login", "teacher-home", "editor"].includes(view);
  get("teacher-entrance").setAttribute("aria-pressed", teacher);
  get("student-entrance").setAttribute("aria-pressed", !teacher);
  VIEWS.forEach(id => { get(id).hidden = id !== view; });
  get("status").textContent = "";
  if (focusId) get(focusId).focus();
}

function request(data) {
  if (!ENDPOINT_PATTERN.test(ENDPOINT || "")) {
    return Promise.reject(new Error("Class reading storage is awaiting setup."));
  }
  return new Promise((resolve, reject) => {
    const nonce = crypto.randomUUID();
    const frame = make("iframe", null, { name: "reading-" + nonce, title: "Reading connection", hidden: "" });
    const form = make("form", null, { action: ENDPOINT, target: frame.name, method: "post", hidden: "" });
    for (const [name, value] of Object.entries({ nonce, payload: JSON.stringify(data) })) {
      form.append(make("input", null, { type: "hidden", name, value }));
    }
    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      form.remove();
      frame.remove();
    }
    function receive(event) {
      const response = event.data;
      if (!RESPONSE_ORIGIN.test(event.origin) || response?.type !== "nonfiction-response" || response.nonce !== nonce) return;
      cleanup();
      if (response.ok) resolve(response.value);
      else reject(new Error(response.error));
    }
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(data.action === "submit"
        ? "Your answers are still here. Submit again to check whether they were saved."
        : "The reading server took too long to respond. Try again."));
    }, 32000);
    window.addEventListener("message", receive);
    document.body.append(frame, form);
    try {
      form.submit();
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

async function run(control, waiting, callback) {
  if (busy) return;
  busy = true;
  control.disabled = true;
  get("status").textContent = waiting;
  try {
    await callback();
    get("status").textContent = "";
  } catch (error) {
    if (error.message === "Sign in to the Teacher entrance again.") {
      teacherToken = null;
      show("teacher-login", "password");
    }
    get("status").textContent = error.message;
  } finally {
    busy = false;
    control.disabled = false;
  }
}

function loadLocal(key, fallback) {
  const saved = localStorage.getItem(key);
  if (!saved) return fallback;
  try { return JSON.parse(saved); }
  catch { return fallback; }
}

function saveLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function profileFor(initials) {
  const key = "nonfiction-profile:" + initials;
  const saved = loadLocal(key, null);
  if (typeof saved === "string" && /^[0-9a-f]{64}$/i.test(saved)) return saved;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), value => value.toString(16).padStart(2, "0")).join("");
  saveLocal(key, token);
  return token;
}

function draftKey(item) {
  return "nonfiction-draft:" + profile + ":" + item.id;
}

function savedDraft(item) {
  const saved = loadLocal(draftKey(item), null);
  return saved?.version === item.version ? saved : null;
}

function studentRequest(action, details = {}) {
  return request({ action, initials: student, profile, ...details });
}

function bestAttempt(attempts) {
  return attempts.reduce((best, attempt) =>
    !best || attempt.score * best.total >= best.score * attempt.total ? attempt : best, null);
}

function scoreText(attempt) {
  return attempt.score + " / " + attempt.total;
}

function studentHome() {
  const list = get("student-readings");
  const complete = new Set(progress.map(attempt => attempt.readingId));
  get("student-summary").textContent = student + " · " + catalog.filter(item => complete.has(item.id)).length + " of " + catalog.length + " readings completed";
  list.replaceChildren();
  if (!catalog.length) list.append(make("li", "Your teacher hasn’t added a reading yet."));
  catalog.forEach(item => {
    const hasDraft = !!savedDraft(item);
    const best = bestAttempt(progress.filter(attempt => attempt.readingId === item.id));
    const card = make("li", null);
    let summary = hasDraft ? "In progress" : "To do";
    if (best) summary = "Completed · Best score " + scoreText(best) + (hasDraft ? " · Redo in progress" : "");
    card.append(make("h3", item.title), make("p", summary));
    card.append(button(hasDraft ? "Continue reading" : best ? "Redo questions" : "Start reading", () => openReading(item)));
    list.append(card);
  });
  show("student-home", "progress-title");
}

function openReading(item, fresh = false) {
  reading = item;
  draft = (!fresh && savedDraft(item)) || {
    id: crypto.randomUUID(), version: item.version, answers: Array(item.questions.length).fill(null)
  };
  get("reading-title").textContent = item.title;
  get("reading-text").replaceChildren(...item.passage.split(/\n\s*\n/).map(part => make("p", part)));
  const form = get("answers-form");
  form.replaceChildren(...item.questions.map((question, index) => {
    const field = make("fieldset", null);
    field.append(make("legend", (index + 1) + ". " + question.prompt));
    if (question.type === "written") {
      field.append(
        make("label", "Your answer", { for: "answer-" + index }),
        make("textarea", typeof draft.answers[index] === "string" ? draft.answers[index] : "", {
          id: "answer-" + index, name: String(index), rows: "3", maxlength: "1200", required: ""
        })
      );
    } else {
      question.options.forEach((option, choice) => {
        const label = make("label", null, { class: "choice" });
        const radio = make("input", null, { type: "radio", name: String(index), value: String(choice), required: "" });
        radio.checked = draft.answers[index] === choice;
        label.append(radio, make("span", option));
        field.append(label);
      });
    }
    return field;
  }));
  form.append(make("button", "Submit answers", { type: "submit", class: "primary" }));
  show("activity", "reading-title");
}

function collectAnswers() {
  const fields = new FormData(get("answers-form"));
  draft.answers = reading.questions.map((question, index) => {
    const answer = fields.get(String(index));
    return answer === null || question.type === "written" ? answer : Number(answer);
  });
}

get("answers-form").addEventListener("input", () => {
  collectAnswers();
  saveLocal(draftKey(reading), draft);
});

get("answers-form").addEventListener("submit", event => {
  event.preventDefault();
  collectAnswers();
  if (draft.answers.some(answer => answer === null || (typeof answer === "string" && !answer.trim()))) {
    get("status").textContent = "Answer every question before submitting.";
    return;
  }
  saveLocal(draftKey(reading), draft);
  run(event.submitter, "Saving your answers…", async () => {
    const result = await studentRequest("submit", {
      readingId: reading.id, version: reading.version, attemptId: draft.id, answers: draft.answers
    });
    localStorage.removeItem(draftKey(reading));
    progress.push({ ...result, readingId: reading.id });
    const best = bestAttempt(progress.filter(attempt => attempt.readingId === reading.id));
    get("result-reading").textContent = reading.title;
    get("result-score").textContent = scoreText(result) + " correct";
    get("result-best").textContent = "Best score: " + scoreText(best);
    get("result-written").hidden = !reading.questions.some(question => question.type === "written");
    show("student-result", "result-title");
  });
});

function teacherRequest(action, details = {}) {
  return request({ action, token: teacherToken, ...details });
}

async function loadTeacher() {
  teacherData = await teacherRequest("teacher");
  renderTeacher();
  show("teacher-home", "teacher-title");
}

function renderTeacher() {
  const list = get("teacher-readings");
  list.replaceChildren();
  if (!teacherData.readings.length) list.append(make("li", "Add a passage and some questions to get started."));
  teacherData.readings.forEach(item => {
    const card = make("li", null);
    card.append(make("h3", item.title), make("p", item.questions.length + " questions"), button("Edit reading", () => openEditor(item)));
    list.append(card);
  });
  const filter = get("filter-reading");
  const selected = filter.value;
  filter.replaceChildren(make("option", "All readings", { value: "" }), ...teacherData.readings.map(item => make("option", item.title, { value: item.id })));
  if (teacherData.readings.some(item => item.id === selected)) filter.value = selected;
  renderClassProgress();
}

function renderClassProgress() {
  const target = get("class-progress");
  target.replaceChildren();
  const filterStudent = get("filter-student").value;
  const filterReading = get("filter-reading").value;
  const initials = STUDENTS.filter(code => !filterStudent || filterStudent === code);
  const readings = teacherData.readings.filter(item => !filterReading || item.id === filterReading);
  if (!readings.length) {
    target.append(make("p", "Student progress will appear once you add a reading."));
    return;
  }
  for (const code of initials) {
    const details = make("details", null, { class: "progress-record" });
    const completions = teacherData.attempts.filter(attempt => attempt.initials === code && readings.some(item => item.id === attempt.readingId));
    const completedCount = new Set(completions.map(attempt => attempt.readingId)).size;
    details.open = !!filterStudent;
    details.append(make("summary", code + " · " + completedCount + " of " + readings.length + " completed"));
    const list = make("ul", null, { class: "attempt-list" });
    readings.forEach(item => {
      const attempts = completions.filter(attempt => attempt.readingId === item.id);
      const best = bestAttempt(attempts);
      const entry = make("li", null);
      entry.append(make("strong", item.title), make("p", best
        ? "Completed · Best score " + scoreText(best) + " · " + attempts.length + (attempts.length === 1 ? " attempt" : " attempts")
        : "To do"));
      if (attempts.length) {
        const history = make("details", null);
        history.append(make("summary", "View attempts"));
        const historyList = make("ul", null, { class: "attempt-list" });
        attempts.slice().reverse().forEach(attempt => {
          const row = make("li", null);
          row.append(make("strong", new Date(attempt.submittedAt).toLocaleString() + " · " + scoreText(attempt)));
          attempt.written.forEach(item => row.append(make("p", item.prompt), make("p", item.answer)));
          historyList.append(row);
        });
        history.append(historyList);
        entry.append(history);
      }
      list.append(entry);
    });
    details.append(list);
    target.append(details);
  }
}

function openEditor(item = null) {
  editing = item;
  editingSaveId = crypto.randomUUID();
  get("editor-title").textContent = item ? "Edit reading" : "Add a reading";
  get("edit-title").value = item?.title || "";
  get("edit-text").value = item?.passage || "";
  get("editor-questions").replaceChildren();
  const questions = item?.questions || [{ type: "choice", prompt: "", options: ["", "", ""], correct: 0 }];
  questions.forEach(addQuestion);
  show("editor", "editor-title");
}

function addQuestion(question) {
  const owner = get("editor-questions");
  if (owner.children.length >= 18) {
    get("status").textContent = "A reading can have up to 18 questions.";
    return;
  }
  const key = "question-" + ++questionCounter;
  const group = make("fieldset", null, { class: "question-editor", "data-type": question.type });
  group.append(
    make("legend", question.type === "written" ? "Short answer" : "Multiple choice"),
    make("label", "Question", { for: key }),
    make("input", null, { id: key, class: "prompt", value: question.prompt, maxlength: "500", required: "" })
  );
  if (question.type === "choice") {
    const options = make("div", null);
    const addOption = (text, checked = false) => {
      const row = make("div", null, { class: "choice-editor" });
      const radio = make("input", null, { type: "radio", name: key + "-correct", required: "" });
      const input = make("input", null, { maxlength: "300", value: text, required: "" });
      radio.checked = checked;
      row.append(radio, input);
      options.append(row);
      refreshOptionLabels();
    };
    function refreshOptionLabels() {
      Array.from(options.children).forEach((row, index) => {
        row.children[0].setAttribute("aria-label", "Mark option " + (index + 1) + " correct");
        row.children[1].setAttribute("aria-label", "Option " + (index + 1));
        row.children[1].placeholder = "Option " + (index + 1);
      });
    }
    question.options.forEach((text, index) => addOption(text, index === question.correct));
    const optionActions = make("div", null, { class: "actions" });
    optionActions.append(
      button("Add option", () => { if (options.children.length < 5) addOption(""); }),
      button("Remove last option", () => {
        if (options.children.length <= 2) return;
        options.lastElementChild.remove();
        refreshOptionLabels();
      })
    );
    group.append(make("p", "Select the circle next to the correct answer."), options, optionActions);
  }
  group.append(button("Remove question", () => group.remove()));
  owner.append(group);
}

get("reading-form").addEventListener("submit", event => {
  event.preventDefault();
  const questions = Array.from(get("editor-questions").children).map(group => {
    const type = group.dataset.type;
    const prompt = group.querySelector(".prompt").value;
    if (type === "written") return { type, prompt };
    const options = Array.from(group.querySelectorAll(".choice-editor input:not([type=radio])"), input => input.value);
    const correct = Array.from(group.querySelectorAll(".choice-editor input[type=radio]")).findIndex(radio => radio.checked);
    return { type, prompt, options, correct };
  });
  const submitted = {
    id: editing?.id,
    saveId: editingSaveId,
    version: editing?.version,
    title: get("edit-title").value,
    passage: get("edit-text").value,
    questions
  };
  run(event.submitter, "Saving the reading…", async () => {
    const saved = await teacherRequest("save", { reading: submitted });
    const index = teacherData.readings.findIndex(item => item.id === saved.id);
    if (index < 0) teacherData.readings.push(saved);
    else teacherData.readings[index] = saved;
    renderTeacher();
    show("teacher-home", "teacher-title");
  });
});

STUDENTS.forEach(initials => {
  get("initials").append(make("option", initials, { value: initials }));
  get("filter-student").append(make("option", initials, { value: initials }));
});

get("student-form").addEventListener("submit", event => {
  event.preventDefault();
  run(event.submitter, "Opening My Progress…", async () => {
    student = get("initials").value;
    profile = profileFor(student);
    try {
      [catalog, progress] = await Promise.all([request({ action: "catalog" }), studentRequest("progress")]);
    } catch (error) {
      student = null;
      profile = null;
      throw error;
    }
    studentHome();
  });
});

get("teacher-form").addEventListener("submit", event => {
  event.preventDefault();
  const password = get("password").value;
  get("password").value = "";
  run(event.submitter, "Signing in…", async () => {
    teacherToken = await request({ action: "login", password });
    await loadTeacher();
  });
});

const actions = {
  "student-entrance": () => student ? studentHome() : show("student-login", "initials"),
  "teacher-entrance": () => teacherToken ? show("teacher-home", "teacher-title") : show("teacher-login", "password"),
  "student-signout": () => {
    student = null;
    profile = null;
    get("initials").value = "";
    show("student-login", "initials");
  },
  "activity-back": studentHome,
  "result-progress": studentHome,
  "result-redo": () => openReading(reading, true),
  "teacher-refresh": () => run(get("teacher-refresh"), "Refreshing class progress…", loadTeacher),
  "teacher-signout": () => {
    teacherRequest("logout").catch(() => {});
    teacherToken = null;
    teacherData = { readings: [], attempts: [] };
    get("teacher-readings").replaceChildren();
    get("class-progress").replaceChildren();
    show("teacher-login", "password");
  },
  "add-reading": () => openEditor(),
  "editor-cancel": () => show("teacher-home", "teacher-title"),
  "add-choice": () => addQuestion({ type: "choice", prompt: "", options: ["", "", ""], correct: 0 }),
  "add-written": () => addQuestion({ type: "written", prompt: "" })
};
Object.entries(actions).forEach(([id, callback]) => {
  get(id).addEventListener("click", () => { if (!busy) callback(); });
});
["filter-reading", "filter-student"].forEach(id => get(id).addEventListener("change", renderClassProgress));
