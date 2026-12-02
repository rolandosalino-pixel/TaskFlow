/* ============================================
   TaskFlow - script.js
   This file makes the website work.
   Programmed by Salino
   ============================================ */

// ============================================
// 1. SETTINGS AND VARIABLES
// ============================================

// This list holds ALL tasks loaded from Supabase.
let allTasks = [];

// The only values the database allows
const STATUSES = ["Pending", "In Progress", "Completed"];
const PRIORITIES = ["Low", "Medium", "High"];

// Colors used in the doughnut chart
const STATUS_COLORS = {
  "Pending": "#f59e0b",
  "In Progress": "#8b5cf6",
  "Completed": "#10b981"
};

// Title and subtitle shown at the top of each page
const PAGE_INFO = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Overview of your tasks and progress"
  },
  tasks: {
    title: "Tasks",
    subtitle: "Create, search, and manage all your tasks"
  }
};

// Short helper: $("some-id") finds an element on the page
function $(id) {
  return document.getElementById(id);
}

// ============================================
// 2. HELPER FUNCTIONS
// ============================================

// Makes user text safe before putting it into HTML.
// This stops people from sneaking in harmful code.
function escapeHtml(text) {
  if (text === null || text === undefined) {
    return "";
  }
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Today's date as text like "2026-12-02" (uses YOUR computer's date)
function getTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Turns a date into friendly text like "Dec 2, 2026"
function formatDate(value) {
  if (!value) {
    return "";
  }

  let date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // A date without time (like due_date). We build it by hand
    // so the timezone cannot shift it by one day.
    const parts = value.split("-");
    date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  } else {
    // A date with time (like created_at)
    date = new Date(value);
  }

  if (isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

// A task is overdue when it has a due date in the past
// and it is not completed yet.
function isOverdue(task) {
  return Boolean(task.due_date) &&
    task.status !== "Completed" &&
    task.due_date < getTodayString();
}

// "In Progress" becomes "badge-in-progress" (used for badge colors)
function badgeClass(value) {
  return "badge-" + String(value).toLowerCase().replace(/\s+/g, "-");
}

// Draws the Lucide icons on the page
function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Shows a small message in the corner of the screen
function showToast(message, type) {
  type = type || "success";

  const toast = document.createElement("div");
  toast.className = "toast toast-" + type;

  const icon = document.createElement("i");
  icon.setAttribute("data-lucide", type === "error" ? "circle-x" : "circle-check");

  const text = document.createElement("span");
  text.textContent = message; // textContent is safe

  toast.appendChild(icon);
  toast.appendChild(text);
  $("toast-container").appendChild(toast);
  refreshIcons();

  // Remove the message after a few seconds
  const seconds = type === "error" ? 6000 : 3500;
  setTimeout(function () {
    toast.remove();
  }, seconds);
}

// ============================================
// 3. NAVIGATION AND MOBILE MENU
// ============================================

// Switch between the Dashboard page and the Tasks page
function showPage(pageName) {
  document.querySelectorAll(".page").forEach(function (page) {
    page.classList.remove("active");
  });
  $("page-" + pageName).classList.add("active");

  document.querySelectorAll(".nav-item").forEach(function (button) {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  $("page-title").textContent = PAGE_INFO[pageName].title;
  $("page-subtitle").textContent = PAGE_INFO[pageName].subtitle;

  closeSidebar();
  window.scrollTo(0, 0);
}

function openSidebar() {
  $("sidebar").classList.add("open");
  $("sidebar-overlay").classList.add("show");
}

function closeSidebar() {
  $("sidebar").classList.remove("open");
  $("sidebar-overlay").classList.remove("show");
}

// ============================================
// 4. LOADING TASKS FROM SUPABASE
// ============================================

// Gets all tasks from the database, newest first.
// showSkeleton = true shows the gray loading boxes while waiting.
async function loadTasks(showSkeleton) {
  if (showSkeleton === undefined) {
    showSkeleton = true;
  }

  hideLoadErrors();
  if (showSkeleton) {
    showSkeletons();
  }

  try {
    if (typeof supabaseClient === "undefined") {
      throw new Error("The connection file (supabaseClient.js) did not load.");
    }

    const { data, error } = await supabaseClient
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    allTasks = data || [];
    renderAll();
  } catch (err) {
    console.error("Could not load tasks:", err);
    allTasks = [];
    showLoadError(err.message || "Unknown error");
  }
}

// Gray animated boxes shown while loading
function showSkeletons() {
  let rows = "";
  for (let i = 0; i < 5; i++) {
    rows += '<tr class="skeleton-row"><td colspan="6"><div class="skeleton skeleton-line"></div></td></tr>';
  }
  $("task-table-body").innerHTML = rows;
  document.querySelector(".table-wrap").hidden = false;
  $("tasks-empty").hidden = true;

  const miniRows =
    '<li class="mini-item"><div class="skeleton skeleton-line"></div></li>' +
    '<li class="mini-item"><div class="skeleton skeleton-line"></div></li>' +
    '<li class="mini-item"><div class="skeleton skeleton-line"></div></li>';
  $("recent-tasks").innerHTML = miniRows;
  $("upcoming-tasks").innerHTML = miniRows;
}

function hideLoadErrors() {
  $("dashboard-error").hidden = true;
  $("tasks-error").hidden = true;
}

// Shows the REAL error message with a Retry button.
// The dashboard shows "--" instead of fake numbers.
function showLoadError(message) {
  const fullMessage = "Could not load tasks: " + message;
  $("dashboard-error-message").textContent = fullMessage;
  $("tasks-error-message").textContent = fullMessage;
  $("dashboard-error").hidden = false;
  $("tasks-error").hidden = false;

  // Statistics
  ["stat-total", "stat-completed", "stat-pending", "stat-progress", "stat-overdue"].forEach(function (id) {
    $(id).textContent = "--";
  });
  $("progress-percent").textContent = "--";
  $("progress-fill").style.width = "0%";
  $("progress-text").textContent = "Could not load data.";

  // Chart and lists
  drawChart(null);
  $("chart-legend").innerHTML = "";
  $("recent-tasks").innerHTML = '<li class="mini-empty">Could not load tasks.</li>';
  $("upcoming-tasks").innerHTML = '<li class="mini-empty">Could not load tasks.</li>';

  // Table
  $("task-table-body").innerHTML = "";
  document.querySelector(".table-wrap").hidden = true;
  $("empty-title").textContent = "Could not load tasks";
  $("empty-text").textContent = "Check the error message above, then press Retry.";
  $("tasks-empty").hidden = false;
  refreshIcons();
}

// Redraws everything after the data changes
function renderAll() {
  renderDashboard();
  renderTable();
  refreshIcons();
}

// ============================================
// 5. DASHBOARD
// ============================================

function renderDashboard() {
  // Count tasks by status (real data from the database)
  const total = allTasks.length;
  const completed = allTasks.filter(function (t) { return t.status === "Completed"; }).length;
  const pending = allTasks.filter(function (t) { return t.status === "Pending"; }).length;
  const inProgress = allTasks.filter(function (t) { return t.status === "In Progress"; }).length;
  const overdue = allTasks.filter(isOverdue).length;

  $("stat-total").textContent = total;
  $("stat-completed").textContent = completed;
  $("stat-pending").textContent = pending;
  $("stat-progress").textContent = inProgress;
  $("stat-overdue").textContent = overdue;

  // Completion percentage
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  $("progress-percent").textContent = percent + "%";
  $("progress-fill").style.width = percent + "%";
  $("progress-text").textContent = total === 0
    ? "No tasks yet. Add a task to start tracking your progress."
    : completed + " of " + total + " tasks completed";

  // Chart and legend
  const counts = {
    "Pending": pending,
    "In Progress": inProgress,
    "Completed": completed
  };
  drawChart(counts);

  $("chart-legend").innerHTML = STATUSES.map(function (status) {
    return '<li><span class="legend-dot" style="background:' + STATUS_COLORS[status] + '"></span>' +
      '<span>' + status + ': ' + counts[status] + '</span></li>';
  }).join("");

  renderRecentTasks();
  renderUpcomingTasks();
}

// Draws the doughnut chart on the canvas.
// counts = null means "no data" (used when loading fails).
function drawChart(counts) {
  const canvas = $("status-chart");
  const ctx = canvas.getContext("2d");
  const size = 220;
  const ratio = window.devicePixelRatio || 1;

  // Make the chart sharp on high-resolution screens
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  canvas.style.width = size + "px";
  canvas.style.height = "auto";
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const center = size / 2;
  const radius = 85;
  ctx.lineWidth = 30;

  let total = 0;
  if (counts) {
    total = counts["Pending"] + counts["In Progress"] + counts["Completed"];
  }

  // Gray ring when there is nothing to show
  if (total === 0) {
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#e4ebe7";
    ctx.stroke();
  } else {
    // One colored piece for each status
    let startAngle = -Math.PI / 2;
    STATUSES.forEach(function (status) {
      if (counts[status] === 0) {
        return;
      }
      const sliceAngle = (counts[status] / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(center, center, radius, startAngle, startAngle + sliceAngle);
      ctx.strokeStyle = STATUS_COLORS[status];
      ctx.stroke();
      startAngle += sliceAngle;
    });
  }

  // Text in the middle of the ring
  ctx.fillStyle = "#12262e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 36px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(counts ? String(total) : "--", center, center - 8);
  ctx.fillStyle = "#62777f";
  ctx.font = "600 13px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("tasks", center, center + 20);
}

// The 5 newest tasks
function renderRecentTasks() {
  const list = $("recent-tasks");
  const recent = allTasks.slice(0, 5); // already sorted newest first

  if (recent.length === 0) {
    list.innerHTML = '<li class="mini-empty">No tasks yet. Go to the Tasks page and add your first task.</li>';
    return;
  }

  list.innerHTML = recent.map(function (task) {
    return '<li class="mini-item">' +
      '<div class="mini-main">' +
        '<span class="mini-title">' + escapeHtml(task.title) + '</span>' +
        '<span class="mini-meta">Added ' + escapeHtml(formatDate(task.created_at)) + '</span>' +
      '</div>' +
      '<span class="badge ' + badgeClass(task.status) + '">' + escapeHtml(task.status) + '</span>' +
    '</li>';
  }).join("");
}

// Tasks that are not completed and have a due date.
// The most urgent (earliest date) come first.
function renderUpcomingTasks() {
  const list = $("upcoming-tasks");

  const upcoming = allTasks
    .filter(function (t) { return t.due_date && t.status !== "Completed"; })
    .sort(function (a, b) { return a.due_date.localeCompare(b.due_date); })
    .slice(0, 5);

  if (upcoming.length === 0) {
    list.innerHTML = '<li class="mini-empty">No upcoming or overdue tasks right now.</li>';
    return;
  }

  list.innerHTML = upcoming.map(function (task) {
    const meta = isOverdue(task)
      ? '<span class="overdue-text">Overdue</span> - was due ' + escapeHtml(formatDate(task.due_date))
      : 'Due ' + escapeHtml(formatDate(task.due_date));

    return '<li class="mini-item">' +
      '<div class="mini-main">' +
        '<span class="mini-title">' + escapeHtml(task.title) + '</span>' +
        '<span class="mini-meta">' + meta + '</span>' +
      '</div>' +
      '<span class="badge ' + badgeClass(task.priority) + '">' + escapeHtml(task.priority) + '</span>' +
    '</li>';
  }).join("");
}

// ============================================
// 6. TASK TABLE (with search and filters)
// ============================================

// Returns only the tasks that match the search box and the filters
function getFilteredTasks() {
  const search = $("search-input").value.trim().toLowerCase();
  const status = $("filter-status").value;
  const priority = $("filter-priority").value;

  return allTasks.filter(function (task) {
    const matchesSearch = task.title.toLowerCase().includes(search);
    const matchesStatus = status === "All" || task.status === status;
    const matchesPriority = priority === "All" || task.priority === priority;
    return matchesSearch && matchesStatus && matchesPriority;
  });
}

function renderTable() {
  const body = $("task-table-body");
  const tableWrap = document.querySelector(".table-wrap");
  const tasks = getFilteredTasks();

  // Empty states
  if (tasks.length === 0) {
    body.innerHTML = "";
    tableWrap.hidden = true;

    if (allTasks.length === 0) {
      $("empty-title").textContent = "No tasks yet";
      $("empty-text").textContent = 'Click "Add Task" to create your first task.';
    } else {
      $("empty-title").textContent = "No matching tasks";
      $("empty-text").textContent = "Try a different search or change the filters.";
    }
    $("tasks-empty").hidden = false;
    refreshIcons();
    return;
  }

  tableWrap.hidden = false;
  $("tasks-empty").hidden = true;

  body.innerHTML = tasks.map(function (task) {
    const id = escapeHtml(task.id);

    // Description (optional)
    const description = task.description
      ? '<div class="task-desc" title="' + escapeHtml(task.description) + '">' + escapeHtml(task.description) + '</div>'
      : "";

    // Due date (red if overdue)
    let dueCell = '<span class="muted">No due date</span>';
    if (task.due_date) {
      dueCell = isOverdue(task)
        ? '<span class="overdue-text">' + escapeHtml(formatDate(task.due_date)) + ' (Overdue)</span>'
        : escapeHtml(formatDate(task.due_date));
    }

    // Dropdown to quickly change the status
    const statusOptions = STATUSES.map(function (status) {
      return '<option value="' + status + '"' + (status === task.status ? " selected" : "") + '>' + status + '</option>';
    }).join("");

    return '<tr>' +
      '<td><div class="task-title">' + escapeHtml(task.title) + '</div>' + description + '</td>' +
      '<td><span class="badge ' + badgeClass(task.priority) + '">' + escapeHtml(task.priority) + '</span></td>' +
      '<td><span class="badge ' + badgeClass(task.status) + '">' + escapeHtml(task.status) + '</span></td>' +
      '<td>' + dueCell + '</td>' +
      '<td>' + escapeHtml(formatDate(task.created_at)) + '</td>' +
      '<td>' +
        '<div class="row-actions">' +
          '<select class="status-select" data-id="' + id + '" aria-label="Change status">' + statusOptions + '</select>' +
          '<button class="icon-btn" type="button" data-action="edit" data-id="' + id + '" title="Edit task" aria-label="Edit task"><i data-lucide="pencil"></i></button>' +
          '<button class="icon-btn danger" type="button" data-action="delete" data-id="' + id + '" title="Delete task" aria-label="Delete task"><i data-lucide="trash-2"></i></button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join("");

  refreshIcons();
}

// ============================================
// 7. ADD / EDIT MODAL
// ============================================

function findTask(id) {
  return allTasks.find(function (task) {
    return String(task.id) === String(id);
  });
}

// Opens the pop-up. If a task is given, we are editing it.
function openModal(task) {
  clearFormErrors();
  $("task-form").reset();

  if (task) {
    $("modal-title").textContent = "Edit Task";
    $("task-id").value = task.id;
    $("task-title").value = task.title;
    $("task-description").value = task.description || "";
    $("task-status").value = task.status;
    $("task-priority").value = task.priority;
    $("task-due-date").value = task.due_date || "";
  } else {
    $("modal-title").textContent = "Add Task";
    $("task-id").value = "";
    $("task-status").value = "Pending";
    $("task-priority").value = "Medium";
  }

  $("task-modal").hidden = false;
  document.body.style.overflow = "hidden";
  $("task-title").focus();
}

function closeModal() {
  $("task-modal").hidden = true;
  document.body.style.overflow = "";
}

function clearFormErrors() {
  $("title-error").hidden = true;
  $("title-error").textContent = "";
  $("form-error").hidden = true;
  $("form-error").textContent = "";
  $("task-title").classList.remove("invalid");
}

function showTitleError(message) {
  $("title-error").textContent = message;
  $("title-error").hidden = false;
  $("task-title").classList.add("invalid");
  $("task-title").focus();
}

function showFormError(message) {
  $("form-error").textContent = message;
  $("form-error").hidden = false;
}

// Checks the form. Returns true if everything is OK.
function validateForm(title, status, priority, dueDate) {
  if (title === "") {
    showTitleError("Please enter a task title.");
    return false;
  }
  if (title.length > 150) {
    showTitleError("The title must be 150 characters or less.");
    return false;
  }
  if (!STATUSES.includes(status)) {
    showFormError("Please choose a valid status.");
    return false;
  }
  if (!PRIORITIES.includes(priority)) {
    showFormError("Please choose a valid priority.");
    return false;
  }
  if (dueDate !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    showFormError("Please enter a valid due date.");
    return false;
  }
  return true;
}

// ============================================
// 8. SAVE, DELETE, AND UPDATE STATUS
// ============================================

// Runs when you click "Save Task"
async function handleSave(event) {
  event.preventDefault(); // stop the page from reloading
  clearFormErrors();

  const id = $("task-id").value;
  const title = $("task-title").value.trim();
  const description = $("task-description").value.trim();
  const status = $("task-status").value;
  const priority = $("task-priority").value;
  const dueDate = $("task-due-date").value;

  if (!validateForm(title, status, priority, dueDate)) {
    return;
  }

  // The data we send to Supabase
  const taskData = {
    title: title,
    description: description || null,
    status: status,
    priority: priority,
    due_date: dueDate || null
  };

  // Disable the button so it cannot be clicked twice
  const saveButton = $("save-btn");
  const originalButton = saveButton.innerHTML;
  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  try {
    let result;
    if (id) {
      // Editing: update the existing row
      result = await supabaseClient.from("tasks").update(taskData).eq("id", id).select();
    } else {
      // Adding: insert a new row
      result = await supabaseClient.from("tasks").insert([taskData]).select();
    }

    if (result.error) {
      throw result.error;
    }
    if (id && (!result.data || result.data.length === 0)) {
      throw new Error("The task was not found, or you do not have permission to change it.");
    }

    closeModal();
    showToast(id ? "Task updated successfully." : "Task added successfully.", "success");
    await loadTasks(false); // refresh the table AND the dashboard
  } catch (err) {
    console.error("Could not save task:", err);
    showFormError("Could not save task: " + (err.message || "Unknown error"));
    showToast("Could not save task: " + (err.message || "Unknown error"), "error");
  } finally {
    saveButton.disabled = false;
    saveButton.innerHTML = originalButton;
    refreshIcons();
  }
}

// Deletes a task after asking for confirmation
async function deleteTask(id) {
  const task = findTask(id);
  if (!task) {
    return;
  }

  const sure = window.confirm('Delete "' + task.title + '"?\nThis cannot be undone.');
  if (!sure) {
    return;
  }

  try {
    const { data, error } = await supabaseClient.from("tasks").delete().eq("id", id).select();

    if (error) {
      throw error;
    }
    if (!data || data.length === 0) {
      throw new Error("The task was not found, or you do not have permission to delete it.");
    }

    showToast("Task deleted.", "success");
    await loadTasks(false);
  } catch (err) {
    console.error("Could not delete task:", err);
    showToast("Could not delete task: " + (err.message || "Unknown error"), "error");
  }
}

// Changes only the status of a task (from the dropdown in the table)
async function updateStatus(id, newStatus) {
  if (!STATUSES.includes(newStatus)) {
    return;
  }

  try {
    const { data, error } = await supabaseClient
      .from("tasks")
      .update({ status: newStatus })
      .eq("id", id)
      .select();

    if (error) {
      throw error;
    }
    if (!data || data.length === 0) {
      throw new Error("The task was not found, or you do not have permission to change it.");
    }

    showToast("Status changed to " + newStatus + ".", "success");
    await loadTasks(false);
  } catch (err) {
    console.error("Could not update status:", err);
    showToast("Could not update status: " + (err.message || "Unknown error"), "error");
    await loadTasks(false); // put the dropdown back to the real value
  }
}

// ============================================
// 9. PARTICLE NETWORK BACKGROUND
// ============================================

function startParticles() {
  const canvas = $("particle-canvas");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let particles = [];
  const mouse = { x: null, y: null, radius: 160 };

  // Creates the particles to fit the screen size
  function setup() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    const count = Math.min(90, Math.floor((width * height) / 16000));
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 1.6 + 1
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      // Move (not when the user prefers reduced motion)
      if (!reduceMotion) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) { p.vx *= -1; }
        if (p.y < 0 || p.y > height) { p.vy *= -1; }
      }

      // Draw the dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(20, 184, 166, 0.55)";
      ctx.fill();

      // Lines to nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 120) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = "rgba(20, 184, 166, " + (0.22 * (1 - distance / 120)) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Lines to the mouse
      if (!reduceMotion && mouse.x !== null) {
        const mx = p.x - mouse.x;
        const my = p.y - mouse.y;
        const mouseDistance = Math.sqrt(mx * mx + my * my);
        if (mouseDistance < mouse.radius) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = "rgba(251, 113, 133, " + (0.45 * (1 - mouseDistance / mouse.radius)) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    if (!reduceMotion) {
      requestAnimationFrame(draw);
    }
  }

  window.addEventListener("resize", function () {
    setup();
    if (reduceMotion) {
      draw();
    }
  });

  if (!reduceMotion) {
    window.addEventListener("mousemove", function (event) {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    });
    document.addEventListener("mouseleave", function () {
      mouse.x = null;
      mouse.y = null;
    });
  }

  setup();
  draw();
}

// ============================================
// 10. START THE APP
// ============================================

function init() {
  // Show today's date in the top bar
  $("current-date").textContent = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

  // Navigation
  document.querySelectorAll(".nav-item").forEach(function (button) {
    button.addEventListener("click", function () {
      showPage(button.dataset.page);
    });
  });
  $("menu-btn").addEventListener("click", openSidebar);
  $("sidebar-overlay").addEventListener("click", closeSidebar);

  // Search and filters (they only filter what is already loaded)
  $("search-input").addEventListener("input", renderTable);
  $("filter-status").addEventListener("change", renderTable);
  $("filter-priority").addEventListener("change", renderTable);

  // Add Task button and modal buttons
  $("add-task-btn").addEventListener("click", function () {
    openModal(null);
  });
  $("modal-close").addEventListener("click", closeModal);
  $("modal-cancel").addEventListener("click", closeModal);
  $("task-form").addEventListener("submit", handleSave);

  // Clicking the dark area outside the modal closes it
  $("task-modal").addEventListener("click", function (event) {
    if (event.target === $("task-modal")) {
      closeModal();
    }
  });

  // Pressing the Escape key closes the modal and the mobile menu
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      if (!$("task-modal").hidden) {
        closeModal();
      }
      closeSidebar();
    }
  });

  // Edit, Delete, and status dropdown inside the table
  $("task-table-body").addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    if (button.dataset.action === "edit") {
      const task = findTask(button.dataset.id);
      if (task) {
        openModal(task);
      }
    } else if (button.dataset.action === "delete") {
      deleteTask(button.dataset.id);
    }
  });

  $("task-table-body").addEventListener("change", function (event) {
    if (event.target.classList.contains("status-select")) {
      updateStatus(event.target.dataset.id, event.target.value);
    }
  });

  // Retry buttons
  $("dashboard-retry").addEventListener("click", function () {
    loadTasks(true);
  });
  $("tasks-retry").addEventListener("click", function () {
    loadTasks(true);
  });

  // Start everything
  refreshIcons();
  startParticles();
  loadTasks(true);
}

init();