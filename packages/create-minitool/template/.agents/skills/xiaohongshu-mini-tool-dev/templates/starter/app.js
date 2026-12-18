const STORAGE_KEY = "xhs-mini-tool.tasks.v1";
const MAX_TASK_LENGTH = 60;

const input = document.querySelector("#task-input");
const addButton = document.querySelector("#add-button");
const clearButton = document.querySelector("#clear-button");
const list = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const inputError = document.querySelector("#input-error");
const storageError = document.querySelector("#storage-error");
const taskTemplate = document.querySelector("#task-template");

let tasks = [];
let storage = null;
let pending = Promise.resolve();

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function showStorageError(message) {
  storageError.textContent = message;
  storageError.hidden = !message;
}

function normalizeTask(value) {
  if (!value || typeof value !== "object") {
    return null;
  }

  const text = typeof value.text === "string" ? value.text.trim() : "";
  if (!text) {
    return null;
  }

  return {
    id: typeof value.id === "string" && value.id ? value.id : createId(),
    text: text.slice(0, MAX_TASK_LENGTH),
    completed: value.completed === true,
  };
}

function clientVersion(options) {
  const env = options && options.miniToolEnv;
  const build = env && env.buildVersion;
  if (!["number", "string"].includes(typeof build) || !/^[1-9]\d{6,}$/.test(String(build))) return null;
  return Number.isSafeInteger(Number(build)) ? Math.floor(Number(build) / 1000) : null;
}

async function write(api, data) {
  const result = await api.setStorage({ key: STORAGE_KEY, data });
  if (!result || result.errMsg !== "setStorage:ok") throw new Error("写入未确认");
}

async function loadTasks() {
  const xhs = window.xhs;
  const api = xhs && xhs.miniTool;
  try {
    let version = clientVersion(xhs && xhs.launchOptions);
    if (version === null && api && typeof api.getLaunchOptions === "function") {
      version = clientVersion(await api.getLaunchOptions());
    }
    if (version === null || version < 9460 || !api ||
        typeof api.getStorage !== "function" || typeof api.setStorage !== "function") {
      showStorageError("当前环境不支持保存，任务仅本次有效。");
      return;
    }
    const { data } = await api.getStorage({ key: STORAGE_KEY });
    const missing = data === null || data === "";
    const raw = missing ? localStorage.getItem(STORAGE_KEY) : data;
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("任务格式错误");
      const restored = parsed.map(normalizeTask);
      if (restored.includes(null)) throw new Error("任务格式错误");
      tasks = restored;
      if (missing) {
        const encoded = JSON.stringify(tasks);
        await write(api, encoded);
        const check = await api.getStorage({ key: STORAGE_KEY });
        if (check.data !== encoded) throw new Error("迁移未确认");
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    storage = api;
  } catch (error) {
    showStorageError("未能恢复或迁移任务，本次更改仅在内存中保留。");
  }
}

function saveTasks() {
  if (!storage) return;
  const data = JSON.stringify(tasks);
  pending = pending.then(() => write(storage, data)).then(() => {
    showStorageError("");
  }).catch(() => {
    showStorageError("未确认保存，请保留当前页面并重试。");
  });
}

function showInputError(message) {
  inputError.textContent = message;
  inputError.hidden = !message;
}

function addTask() {
  const text = input.value.trim();
  if (!text) {
    showInputError("请输入任务内容。");
    input.focus();
    return;
  }

  tasks.unshift({ id: createId(), text, completed: false });
  saveTasks();
  input.value = "";
  showInputError("");
  render();
  input.focus();
}

function toggleTask(id, completed) {
  tasks = tasks.map((task) => task.id === id ? { ...task, completed } : task);
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  render();
}

function clearCompleted() {
  const nextTasks = tasks.filter((task) => !task.completed);
  if (nextTasks.length === tasks.length) {
    return;
  }
  tasks = nextTasks;
  saveTasks();
  render();
}

function renderTask(task) {
  const fragment = taskTemplate.content.cloneNode(true);
  const item = fragment.querySelector(".task-item");
  const checkbox = fragment.querySelector(".task-checkbox");
  const text = fragment.querySelector(".task-text");
  const deleteButton = fragment.querySelector(".delete-button");

  item.dataset.completed = String(task.completed);
  checkbox.checked = task.completed;
  checkbox.addEventListener("change", () => toggleTask(task.id, checkbox.checked));
  text.textContent = task.text;
  deleteButton.setAttribute("aria-label", `删除任务：${task.text}`);
  deleteButton.addEventListener("click", () => deleteTask(task.id));

  return fragment;
}

function render() {
  list.textContent = "";
  tasks.forEach((task) => list.append(renderTask(task)));
  emptyState.hidden = tasks.length > 0;
  clearButton.disabled = !tasks.some((task) => task.completed);
}

addButton.addEventListener("click", addTask);
clearButton.addEventListener("click", clearCompleted);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    addTask();
  }
});
input.addEventListener("input", () => showInputError(""));

loadTasks().then(() => {
  input.disabled = false;
  addButton.disabled = false;
  render();
});
