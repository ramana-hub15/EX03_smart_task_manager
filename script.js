/**
 * script.js — Task Manager Application Logic
 * Author : AI-Generated for college project
 * 
 * Features:
 *  - Add tasks via button click or Enter key
 *  - Input validation with shake animation
 *  - Toggle task completion (strikethrough)
 *  - Delete tasks with smooth exit animation
 *  - Filter tasks: All / Pending / Completed
 *  - Clear all completed tasks at once
 *  - Progress bar (% done)
 *  - Persist all data in localStorage
 *  - Auto-load saved tasks on page refresh
 */

/* ============================================================
   SECTION 1 — DOM ELEMENT REFERENCES
   document.getElementById() selects elements by their ID.
   document.querySelector() selects by CSS selector.
   We store them in variables so we don't query the DOM
   repeatedly (better performance).
============================================================ */
const taskInput        = document.getElementById('taskInput');       // Text input field
const addTaskBtn       = document.getElementById('addTaskBtn');      // "Add Task" button
const taskList         = document.getElementById('taskList');        // <ul> task container
const emptyState       = document.getElementById('emptyState');      // Empty-state message
const errorMsg         = document.getElementById('errorMsg');        // Validation error text
const clearCompletedBtn= document.getElementById('clearCompletedBtn'); // Footer clear button

// Stats counters
const totalCount       = document.getElementById('totalCount');
const pendingCount     = document.getElementById('pendingCount');
const completedCount   = document.getElementById('completedCount');

// Filter buttons (using querySelector for flexibility)
const filterAll        = document.querySelector('#filterAll');
const filterPending    = document.querySelector('#filterPending');
const filterCompleted  = document.querySelector('#filterCompleted');

/* ============================================================
   SECTION 2 — APPLICATION STATE
   "tasks" is our in-memory array of task objects.
   Each task object looks like:
   {
     id        : "1690000000000",   // Unique timestamp-based ID (string)
     text      : "Buy groceries",   // Task description
     completed : false              // true = done, false = pending
   }
   "currentFilter" tracks which filter tab is active.
============================================================ */
let tasks         = [];        // Will be populated from localStorage on load
let currentFilter = 'all';     // Default filter: show all tasks

/* ============================================================
   SECTION 3 — localStorage HELPERS
   localStorage stores data as key-value pairs (strings).
   JSON.stringify() converts our array to a string for storage.
   JSON.parse() converts it back to an array when reading.
============================================================ */

/**
 * saveTasks()
 * Saves the current tasks array to localStorage.
 * Called every time tasks are added, toggled, or deleted.
 */
function saveTasks() {
  // 'taskManagerData' is our storage key
  localStorage.setItem('taskManagerData', JSON.stringify(tasks));
}

/**
 * loadTasks()
 * Reads tasks from localStorage and restores them on page load.
 * If nothing is saved yet, defaults to an empty array.
 */
function loadTasks() {
  const stored = localStorage.getItem('taskManagerData');  // Returns null if not found
  if (stored) {
    tasks = JSON.parse(stored);  // Restore array from JSON string
  } else {
    tasks = [];  // First-time visit: start fresh
  }
}

/* ============================================================
   SECTION 4 — RENDERING (Drawing tasks on the page)
   renderTasks() clears the <ul> and re-draws every task
   based on the current filter. This keeps the UI in sync
   with our tasks array at all times.
============================================================ */

/**
 * renderTasks()
 * Clears the task list and re-renders based on currentFilter.
 */
function renderTasks() {
  // Step 1: Clear existing list items
  taskList.innerHTML = '';

  // Step 2: Filter tasks based on active filter tab
  let filteredTasks;
  if (currentFilter === 'pending') {
    filteredTasks = tasks.filter(t => !t.completed);    // Show only incomplete
  } else if (currentFilter === 'completed') {
    filteredTasks = tasks.filter(t => t.completed);     // Show only complete
  } else {
    filteredTasks = tasks;                               // Show all
  }

  // Step 3: Show/hide empty state
  if (filteredTasks.length === 0) {
    emptyState.classList.add('visible');   // Show the empty illustration
  } else {
    emptyState.classList.remove('visible'); // Hide it
  }

  // Step 4: Build and append each task <li>
  filteredTasks.forEach(task => {
    const li = createTaskElement(task);
    taskList.appendChild(li);             // appendChild() adds <li> to <ul>
  });

  // Step 5: Update the stats counter numbers
  updateStats();

  // Step 6: Update the progress bar fill width
  updateProgressBar();
}

/* ============================================================
   SECTION 5 — CREATE TASK ELEMENT
   createElement() builds a new DOM element without adding
   it to the page yet. We set its content and event listeners
   before appending it with appendChild().
============================================================ */

/**
 * createTaskElement(task)
 * Builds and returns an <li> element for the given task object.
 * @param {Object} task - { id, text, completed }
 * @returns {HTMLLIElement}
 */
function createTaskElement(task) {
  /* --- Create <li> container --- */
  const li = document.createElement('li');     // createElement('li')
  li.classList.add('task-item');
  li.setAttribute('data-id', task.id);         // Store the task ID on the element
  li.setAttribute('role', 'listitem');

  // If already completed, add the .completed CSS class immediately
  if (task.completed) {
    li.classList.add('completed');
  }

  /* --- Create task text <span> --- */
  const textSpan = document.createElement('span');
  textSpan.classList.add('task-text');
  textSpan.textContent = task.text;  // Set the visible task description

  /* --- Create action buttons wrapper --- */
  const actionsDiv = document.createElement('div');
  actionsDiv.classList.add('task-actions');

  /* --- Create "Complete" button --- */
  const completeBtn = document.createElement('button');
  completeBtn.classList.add('btn-complete');
  completeBtn.setAttribute('aria-label', task.completed ? 'Mark as pending' : 'Mark as complete');
  completeBtn.setAttribute('title', task.completed ? 'Mark as pending' : 'Mark as complete');
  // Show a solid check if done, outline check if pending
  completeBtn.innerHTML = task.completed
    ? '<i class="fas fa-check-circle"></i>'
    : '<i class="far fa-check-circle"></i>';

  /* --- Create "Delete" button --- */
  const deleteBtn = document.createElement('button');
  deleteBtn.classList.add('btn-delete');
  deleteBtn.setAttribute('aria-label', 'Delete task');
  deleteBtn.setAttribute('title', 'Delete task');
  deleteBtn.innerHTML = '<i class="fas fa-trash-alt"></i>';

  /* --- Attach event listeners to buttons --- */

  // Complete button: toggles task.completed
  completeBtn.addEventListener('click', () => toggleComplete(task.id));

  // Delete button: removes task from array and DOM
  deleteBtn.addEventListener('click', () => deleteTask(task.id, li));

  /* --- Assemble the <li> element --- */
  actionsDiv.appendChild(completeBtn);   // appendChild() adds complete btn to actions div
  actionsDiv.appendChild(deleteBtn);     // appendChild() adds delete btn to actions div
  li.appendChild(textSpan);             // appendChild() adds text to <li>
  li.appendChild(actionsDiv);           // appendChild() adds actions div to <li>

  return li;  // Return the fully constructed element
}

/* ============================================================
   SECTION 6 — ADD TASK
   Validates input, creates a new task object, pushes to the
   array, saves to localStorage, and re-renders.
============================================================ */

/**
 * addTask()
 * Reads the input field, validates, creates a task, and renders it.
 */
function addTask() {
  // Get value and remove extra spaces from both ends
  const rawText = taskInput.value.trim();

  // --- Validation: Don't allow empty tasks ---
  if (rawText === '') {
    showError();   // Show error message and shake animation
    return;        // Stop execution here
  }

  // --- Hide any visible error ---
  hideError();

  // --- Build the new task object ---
  const newTask = {
    id       : Date.now().toString(),  // Unique ID from current timestamp
    text     : rawText,                // The validated input text
    completed: false                   // New tasks start as not completed
  };

  // --- Add to our array (beginning for newest-first display) ---
  tasks.unshift(newTask);  // unshift() adds to the beginning of the array

  // --- Persist to localStorage ---
  saveTasks();

  // --- Clear input field ---
  taskInput.value = '';

  // --- Switch to "All" filter so user sees the new task ---
  setFilter('all');

  // --- Re-render the entire list ---
  renderTasks();

  // --- Give input focus back so user can type next task immediately ---
  taskInput.focus();
}

/* ============================================================
   SECTION 7 — TOGGLE COMPLETE
   Flips the completed property of a task and re-renders.
============================================================ */

/**
 * toggleComplete(id)
 * Finds the task by ID and toggles its completed status.
 * @param {string} id - The unique task ID
 */
function toggleComplete(id) {
  // Find the task in the array by its ID
  const task = tasks.find(t => t.id === id);

  if (task) {
    task.completed = !task.completed;  // Flip: true → false or false → true
    saveTasks();                       // Persist the change
    renderTasks();                     // Re-render to reflect the new state
  }
}

/* ============================================================
   SECTION 8 — DELETE TASK
   Plays an exit animation, then removes the task from the
   array and DOM, and persists the change.
============================================================ */

/**
 * deleteTask(id, liElement)
 * Animates the task item out, then removes it.
 * @param {string} id         - The unique task ID
 * @param {HTMLElement} liElement - The <li> DOM element to remove
 */
function deleteTask(id, liElement) {
  // Step 1: Add removing class to trigger CSS exit animation
  liElement.classList.add('removing');

  // Step 2: Wait for animation to finish (300ms) before DOM removal
  setTimeout(() => {
    // Remove from our tasks array using filter()
    // Keep every task whose ID is NOT the one we're deleting
    tasks = tasks.filter(t => t.id !== id);

    // Persist the updated array
    saveTasks();

    // Re-render (this also rebuilds the list without the deleted task)
    renderTasks();
  }, 300);  // 300ms matches the CSS animation duration
}

/* ============================================================
   SECTION 9 — CLEAR COMPLETED TASKS
   Removes all tasks where completed === true.
============================================================ */

/**
 * clearCompleted()
 * Removes every completed task from the array and updates storage.
 */
function clearCompleted() {
  const completedTasks = tasks.filter(t => t.completed);

  // If no completed tasks, do nothing
  if (completedTasks.length === 0) return;

  // Animate all completed items out first
  completedTasks.forEach(task => {
    const li = document.querySelector(`[data-id="${task.id}"]`);
    if (li) li.classList.add('removing');
  });

  // After animation, remove from array
  setTimeout(() => {
    tasks = tasks.filter(t => !t.completed);  // Keep only non-completed
    saveTasks();
    renderTasks();
  }, 320);
}

/* ============================================================
   SECTION 10 — FILTER FUNCTIONS
   Updates currentFilter and re-renders the list.
============================================================ */

/**
 * setFilter(filter)
 * Sets the active filter and highlights the correct tab button.
 * @param {string} filter - 'all' | 'pending' | 'completed'
 */
function setFilter(filter) {
  currentFilter = filter;

  // Update button "active" class — remove from all, add to the clicked one
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.filter === filter) {
      btn.classList.add('active');
    }
  });

  renderTasks();  // Re-render with the new filter applied
}

/* ============================================================
   SECTION 11 — STATS & PROGRESS BAR
   Counts total, pending, completed tasks and animates numbers.
============================================================ */

/**
 * updateStats()
 * Reads the tasks array and updates the three counter elements.
 */
function updateStats() {
  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending   = total - completed;

  // Helper to animate the stat number with a pop effect
  function setStatWithPop(el, newValue) {
    el.classList.remove('pop');           // Remove previous animation if any
    void el.offsetWidth;                  // Trigger reflow to restart animation
    el.textContent = newValue;            // Update the displayed number
    el.classList.add('pop');              // Add pop class to play animation
  }

  setStatWithPop(totalCount, total);
  setStatWithPop(pendingCount, pending);
  setStatWithPop(completedCount, completed);
}

/**
 * updateProgressBar()
 * Calculates completion % and animates the progress bar fill.
 * The progress bar HTML is injected dynamically once.
 */
function updateProgressBar() {
  // Get or create the progress bar (injected into the header)
  let progressWrap = document.getElementById('progressWrap');
  if (!progressWrap) {
    // Build progress bar HTML once and insert into header
    progressWrap = document.createElement('div');
    progressWrap.className = 'progress-wrap';
    progressWrap.id = 'progressWrap';
    progressWrap.innerHTML = `
      <p class="progress-label" id="progressLabel">0% complete</p>
      <div class="progress-bar-bg">
        <div class="progress-bar-fill" id="progressFill"></div>
      </div>
    `;
    // Append after stats bar in the header
    const statsBar = document.getElementById('statsBar');
    statsBar.parentElement.appendChild(progressWrap);
  }

  const total     = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;

  document.getElementById('progressFill').style.width  = pct + '%';
  document.getElementById('progressLabel').textContent = pct + '% complete';
}

/* ============================================================
   SECTION 12 — VALIDATION HELPERS
   Show/hide the error message and animate the input.
============================================================ */

/**
 * showError()
 * Displays the error message and shakes the input field.
 */
function showError() {
  // Show red error text
  errorMsg.classList.add('visible');

  // Shake the input field
  taskInput.classList.add('shake');

  // Remove shake class after animation ends (400ms) to allow re-triggering
  taskInput.addEventListener('animationend', () => {
    taskInput.classList.remove('shake');
  }, { once: true });  // { once: true } = auto-removes this listener after firing once

  // Auto-hide error after 3 seconds
  setTimeout(() => hideError(), 3000);
}

/**
 * hideError()
 * Hides the error message.
 */
function hideError() {
  errorMsg.classList.remove('visible');
}

/* ============================================================
   SECTION 13 — EVENT LISTENERS
   addEventListener() attaches functions to user interactions.
   Placed near the bottom so all functions are defined first.
============================================================ */

// 1. "Add Task" button click
addTaskBtn.addEventListener('click', addTask);

// 2. Press Enter key in the input field
taskInput.addEventListener('keydown', function (event) {
  if (event.key === 'Enter') {    // Check if the pressed key is Enter
    addTask();
  }
});

// 3. Hide error message when user starts typing again
taskInput.addEventListener('input', () => {
  if (taskInput.value.trim().length > 0) {
    hideError();
  }
});

// 4. Filter tab buttons — using event delegation on each button
filterAll.addEventListener('click',       () => setFilter('all'));
filterPending.addEventListener('click',   () => setFilter('pending'));
filterCompleted.addEventListener('click', () => setFilter('completed'));

// 5. Clear completed tasks button
clearCompletedBtn.addEventListener('click', clearCompleted);

/* ============================================================
   SECTION 14 — INITIALIZATION
   Runs once when the page loads.
   Loads saved tasks from localStorage and renders them.
============================================================ */

/**
 * init()
 * Called once on page load to restore saved tasks.
 */
function init() {
  loadTasks();    // Load from localStorage
  renderTasks();  // Draw them on screen
}

// Call init immediately when the script runs
init();
