const STORAGE_KEY = "todo_dashboard_tasks";

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoPriority = document.getElementById("todo-priority");
const todoDue = document.getElementById("todo-due");
const todoList = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("search-input");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter-btn");
const todayDateEl = document.getElementById("today-date");

const statTotalEl = document.getElementById("stat-total");
const statActiveEl = document.getElementById("stat-active");
const statCompletedEl = document.getElementById("stat-completed");
const statProgressEl = document.getElementById("stat-progress");

let tasks = loadTasks();
let currentFilter = "all";
let searchQuery = "";
let editingTaskId = null;

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to load tasks from localStorage:", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Failed to save tasks to localStorage:", error);
  }
}

function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
}

function formatDate(dateString) {
  if (!dateString) return "";
  const parts = dateString.split("-");
  if (parts.length !== 3) return dateString;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(function (task) {
    return task.completed;
  }).length;
  const active = total - completed;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  statTotalEl.textContent = String(total);
  statActiveEl.textContent = String(active);
  statCompletedEl.textContent = String(completed);
  statProgressEl.textContent = progress + "%";
  clearCompletedBtn.disabled = completed === 0;
}

function getFilteredTasks() {
  const query = searchQuery.trim().toLowerCase();

  return tasks.filter(function (task) {
    if (currentFilter === "active" && task.completed) return false;
    if (currentFilter === "completed" && !task.completed) return false;
    if (query && task.text.toLowerCase().indexOf(query) === -1) return false;
    return true;
  });
}

function renderTasks() {
  updateStats();
  todoList.innerHTML = "";

  const visibleTasks = getFilteredTasks();

  if (visibleTasks.length === 0) {
    if (tasks.length === 0) {
      emptyState.textContent = "No tasks yet. Add one above to get started.";
    } else {
      emptyState.textContent = "No matching tasks found.";
    }
    emptyState.classList.add("visible");
    return;
  }

  emptyState.classList.remove("visible");

  visibleTasks.forEach(function (task) {
    const li = document.createElement("li");
    li.className = "todo-item" + (task.completed ? " completed" : "");

    const leftDiv = document.createElement("div");
    leftDiv.className = "todo-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Mark task completed");
    checkbox.addEventListener("change", function () {
      toggleTask(task.id);
    });

    const contentDiv = document.createElement("div");
    contentDiv.className = "todo-content";

    if (editingTaskId === task.id) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "edit-input";
      editInput.value = task.text;

      editInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          finishEdit(task.id, editInput.value);
        } else if (event.key === "Escape") {
          editingTaskId = null;
          renderTasks();
        }
      });

      editInput.addEventListener("blur", function () {
        finishEdit(task.id, editInput.value);
      });

      contentDiv.appendChild(editInput);
      setTimeout(function () {
        editInput.focus();
      }, 0);
    } else {
      const textSpan = document.createElement("span");
      textSpan.className = "todo-text";
      textSpan.textContent = task.text;
      contentDiv.appendChild(textSpan);

      const metaDiv = document.createElement("div");
      metaDiv.className = "todo-meta";

      const priorityBadge = document.createElement("span");
      priorityBadge.className = "priority-badge priority-" + task.priority;
      priorityBadge.textContent = task.priority;
      metaDiv.appendChild(priorityBadge);

      if (task.dueDate) {
        const dueSpan = document.createElement("span");
        dueSpan.textContent = "Due: " + formatDate(task.dueDate);
        metaDiv.appendChild(dueSpan);
      }

      contentDiv.appendChild(metaDiv);
    }

    leftDiv.appendChild(checkbox);
    leftDiv.appendChild(contentDiv);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "todo-actions";

    if (editingTaskId !== task.id) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-small";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", function () {
        editingTaskId = task.id;
        renderTasks();
      });
      actionsDiv.appendChild(editBtn);
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-small btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", function () {
      deleteTask(task.id);
    });
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(leftDiv);
    li.appendChild(actionsDiv);
    todoList.appendChild(li);
  });
}

function addTask(text, priority, dueDate) {
  const newTask = {
    id: createTaskId(),
    text: text,
    priority: priority || "medium",
    dueDate: dueDate || "",
    completed: false,
    createdAt: Date.now()
  };
  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map(function (task) {
    if (task.id === id) {
      return Object.assign({}, task, { completed: !task.completed });
    }
    return task;
  });
  saveTasks();
  renderTasks();
}

function finishEdit(id, newText) {
  if (editingTaskId !== id) return;
  const trimmed = newText.trim();
  if (trimmed) {
    tasks = tasks.map(function (task) {
      if (task.id === id) {
        return Object.assign({}, task, { text: trimmed });
      }
      return task;
    });
    saveTasks();
  }
  editingTaskId = null;
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(function (task) {
    return task.id !== id;
  });
  if (editingTaskId === id) {
    editingTaskId = null;
  }
  saveTasks();
  renderTasks();
}

todoForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;

  addTask(text, todoPriority.value, todoDue.value);
  todoInput.value = "";
  todoDue.value = "";
  todoPriority.value = "medium";
  todoInput.focus();
});

filterButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    filterButtons.forEach(function (btn) {
      btn.classList.toggle("active", btn === button);
    });
    renderTasks();
  });
});

searchInput.addEventListener("input", function () {
  searchQuery = searchInput.value;
  renderTasks();
});

clearCompletedBtn.addEventListener("click", function () {
  tasks = tasks.filter(function (task) {
    return !task.completed;
  });
  saveTasks();
  renderTasks();
});

todayDateEl.textContent = new Date().toLocaleDateString(undefined, {
  weekday: "long",
  month: "short",
  day: "numeric",
  year: "numeric"
});

renderTasks();
