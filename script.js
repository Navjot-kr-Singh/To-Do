/* ==========================================================================
   Productivity Quotes Array
   ========================================================================== */
const PRODUCTIVITY_QUOTES = [
    { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
    { text: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
    { text: "The best way to predict the future is to create it.", author: "Peter Drucker" },
    { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
    { text: "Productivity is being able to do things that you were never able to do before.", author: "Franz Kafka" },
    { text: "It is not that we have a short time to live, but that we waste a lot of it.", author: "Seneca" },
    { text: "Your mind is for having ideas, not holding them.", author: "David Allen" },
    { text: "Done is better than perfect.", author: "Sheryl Sandberg" },
    { text: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma" },
    { text: "Quality is not an act, it is a habit.", author: "Aristotle" }
];

/* ==========================================================================
   State & Constants
   ========================================================================== */
let tasks = [];
let currentFilter = 'all'; // 'all', 'active', 'completed'
let searchQuery = '';
let editingTaskId = null;

// Select DOM Elements
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const charCounter = document.getElementById('char-counter');
const limitWarning = document.getElementById('limit-warning');
const searchInput = document.getElementById('search-input');
const filterTabs = document.querySelectorAll('.filter-tab');
const btnClearCompleted = document.getElementById('btn-clear-completed');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');

// Stats Elements
const totalTasksVal = document.getElementById('total-tasks-val');
const completedTasksVal = document.getElementById('completed-tasks-val');
const remainingTasksVal = document.getElementById('remaining-tasks-val');
const progressPercentage = document.getElementById('progress-percentage');
const progressBarFill = document.getElementById('progress-bar-fill');
const motivationalMessage = document.getElementById('motivational-message');

// Header Elements
const currentDateEl = document.getElementById('current-date');
const welcomeMessageEl = document.getElementById('welcome-message');

// Footer Elements
const quoteTextEl = document.getElementById('quote-text');
const quoteAuthorEl = document.getElementById('quote-author');

/* ==========================================================================
   Initialization & Setup
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    setupHeader();
    setupFooterQuote();
    setupEventListeners();
    updateDashboard();
});

// Setup date and time-of-day greeting
function setupHeader() {
    // Current date
    const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
    const today = new Date();
    currentDateEl.textContent = today.toLocaleDateString('en-US', options);

    // Dynamic greeting based on current local hour
    const hours = today.getHours();
    let greeting = "Make today count.";
    if (hours < 12) {
        greeting = "Good morning! Let's conquer the day.";
    } else if (hours < 18) {
        greeting = "Good afternoon! Focus and keep going.";
    } else {
        greeting = "Good evening! Wrapping up the day?";
    }
    welcomeMessageEl.textContent = greeting;
}

// Select random quote of the day
function setupFooterQuote() {
    const todayIndex = new Date().getDate() % PRODUCTIVITY_QUOTES.length;
    const quote = PRODUCTIVITY_QUOTES[todayIndex];
    quoteTextEl.textContent = `"${quote.text}"`;
    quoteAuthorEl.textContent = `— ${quote.author}`;
}

// Setup all user interactions
function setupEventListeners() {
    // Submit task form
    todoForm.addEventListener('submit', handleAddTask);

    // Input character counter and style handling
    todoInput.addEventListener('input', () => {
        const length = todoInput.value.length;
        charCounter.textContent = `${length}/100`;
        
        if (length >= 90) {
            charCounter.classList.add('limit-near');
        } else {
            charCounter.classList.remove('limit-near');
        }
        
        if (todoInput.classList.contains('input-error')) {
            todoInput.classList.remove('input-error');
        }
    });

    // Real-time search query
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        renderTasks();
    });

    // Tabs filter routing
    filterTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            filterTabs.forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            currentFilter = tab.getAttribute('data-filter');
            renderTasks();
        });
    });

    // Clear completed action
    btnClearCompleted.addEventListener('click', handleClearCompleted);
}

/* ==========================================================================
   Local Storage Management
   ========================================================================== */
function loadTasks() {
    const storedTasks = localStorage.getItem('todo_dashboard_tasks');
    if (storedTasks) {
        try {
            tasks = JSON.parse(storedTasks);
        } catch (e) {
            tasks = [];
        }
    }
}

function saveTasks() {
    localStorage.setItem('todo_dashboard_tasks', JSON.stringify(tasks));
}

/* ==========================================================================
   Dashboard Calculation & Progress Updates
   ========================================================================== */
function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const remaining = total - completed;

    // Update statistics numbers
    totalTasksVal.textContent = total;
    completedTasksVal.textContent = completed;
    remainingTasksVal.textContent = remaining;

    // Calculate dynamic percentage
    let percentage = 0;
    if (total > 0) {
        percentage = Math.round((completed / total) * 100);
    }
    
    progressPercentage.textContent = `${percentage}%`;
    progressBarFill.style.width = `${percentage}%`;

    // Choose motivational message based on percentage boundaries
    let message = "Let's get started!";
    if (total === 0) {
        message = "Add your first task to get started!";
    } else if (percentage === 100) {
        message = "All tasks completed today!";
    } else if (percentage >= 76) {
        message = "Almost done!";
    } else if (percentage >= 51) {
        message = "Keep going!";
    } else if (percentage >= 26) {
        message = "Good progress!";
    }
    motivationalMessage.textContent = message;

    // Handle 50-task limit warning visibility
    if (total >= 50) {
        limitWarning.style.display = 'flex';
        todoInput.placeholder = "Daily limit of 50 tasks reached.";
        todoInput.disabled = true;
        document.getElementById('btn-add').disabled = true;
    } else {
        limitWarning.style.display = 'none';
        todoInput.placeholder = "What needs to be done today?";
        todoInput.disabled = false;
        document.getElementById('btn-add').disabled = false;
    }

    renderTasks();
}

/* ==========================================================================
   Task Event Handlers (CRUD operations)
   ========================================================================== */
function handleAddTask(e) {
    e.preventDefault();
    
    const taskTitle = todoInput.value.trim();

    // Limit Validation check
    if (tasks.length >= 50) {
        triggerInputError();
        return;
    }

    // Empty Validation check
    if (taskTitle === "") {
        triggerInputError();
        return;
    }

    // Create a new task object
    const newTask = {
        id: Date.now().toString(),
        title: taskTitle,
        completed: false
    };

    tasks.push(newTask);
    saveTasks();

    // Reset Form Input field values
    todoInput.value = "";
    charCounter.textContent = "0/100";
    charCounter.classList.remove('limit-near');
    
    updateDashboard();
}

// Visual indicator helper for form errors
function triggerInputError() {
    todoInput.classList.add('input-error');
    todoInput.focus();
    
    // Automatically strip validation shake class after animation finishes
    setTimeout(() => {
        todoInput.classList.remove('input-error');
    }, 400);
}

function handleToggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    task.completed = !task.completed;
    saveTasks();
    updateDashboard();
}

function handleDeleteTask(id, itemElement) {
    // Exit edit state if the deleting item is currently being edited
    if (editingTaskId === id) {
        editingTaskId = null;
    }

    // Trigger smooth fade-collapse class animation
    itemElement.classList.add('deleting');
    
    // Wait for the collapse transition (350ms) to complete before state removal
    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        updateDashboard();
    }, 350);
}

function handleClearCompleted() {
    const completedItems = tasks.filter(t => t.completed);
    if (completedItems.length === 0) return;

    // Animate all completed DOM list items collapsing
    const elements = document.querySelectorAll('.task-item.completed');
    elements.forEach(el => el.classList.add('deleting'));

    setTimeout(() => {
        tasks = tasks.filter(t => !t.completed);
        saveTasks();
        updateDashboard();
    }, 350);
}

/* ==========================================================================
   Inline Task Editing Logic
   ========================================================================== */
function enterEditMode(id, itemElement) {
    // If another item is currently being edited, save or cancel it first
    if (editingTaskId && editingTaskId !== id) {
        saveCurrentEdit();
    }

    editingTaskId = id;
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const titleWrapper = itemElement.querySelector('.task-title-wrapper');
    const actionsWrapper = itemElement.querySelector('.task-actions');

    // Store original markup for rollback
    const originalText = task.title;

    // Replace Title Wrapper with an Input Element
    titleWrapper.innerHTML = `
        <input type="text" class="edit-input" id="edit-input-${id}" value="${originalText}" maxlength="100">
    `;
    
    // Replace Buttons with Save/Cancel layout
    actionsWrapper.innerHTML = `
        <button class="action-btn btn-save" title="Save changes" aria-label="Save task">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </button>
        <button class="action-btn btn-cancel" title="Cancel edit" aria-label="Cancel editing">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
    `;

    const editInput = document.getElementById(`edit-input-${id}`);
    editInput.focus();
    
    // Focus cursor at end of input
    const valLength = editInput.value.length;
    editInput.setSelectionRange(valLength, valLength);

    // Event hooks on editing input
    editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            saveEdit(id, editInput.value);
        } else if (e.key === 'Escape') {
            cancelEdit();
        }
    });

    // Save click event
    actionsWrapper.querySelector('.btn-save').addEventListener('click', () => {
        saveEdit(id, editInput.value);
    });

    // Cancel click event
    actionsWrapper.querySelector('.btn-cancel').addEventListener('click', () => {
        cancelEdit();
    });
}

function saveCurrentEdit() {
    if (!editingTaskId) return;
    const editInput = document.getElementById(`edit-input-${editingTaskId}`);
    if (editInput) {
        saveEdit(editingTaskId, editInput.value);
    }
}

function saveEdit(id, newValue) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const trimmedValue = newValue.trim();
    if (trimmedValue === "") {
        // Fall back to original value if empty instead of deleting
        cancelEdit();
        return;
    }

    task.title = trimmedValue;
    editingTaskId = null;
    saveTasks();
    updateDashboard();
}

function cancelEdit() {
    editingTaskId = null;
    renderTasks();
}

/* ==========================================================================
   Core Task List Rendering
   ========================================================================== */
function renderTasks() {
    // Clear list container
    taskList.innerHTML = "";

    // Filter logic
    let filteredTasks = tasks;
    
    if (currentFilter === 'active') {
        filteredTasks = tasks.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(t => t.completed);
    }

    // Search query matching
    if (searchQuery !== "") {
        filteredTasks = filteredTasks.filter(t => t.title.toLowerCase().includes(searchQuery));
    }

    // Toggle Empty State Visibility
    if (filteredTasks.length === 0) {
        emptyState.style.display = 'flex';
        // Adjust empty state description helper text
        if (tasks.length === 0) {
            emptyState.querySelector('.empty-title').textContent = "All quiet here";
            emptyState.querySelector('.empty-desc').textContent = "You don't have any tasks. Add one above!";
        } else if (searchQuery !== "") {
            emptyState.querySelector('.empty-title').textContent = "No matches found";
            emptyState.querySelector('.empty-desc').textContent = "Try refining your search queries.";
        } else {
            emptyState.querySelector('.empty-title').textContent = "List is empty";
            emptyState.querySelector('.empty-desc').textContent = `No ${currentFilter} tasks currently.`;
        }
    } else {
        emptyState.style.display = 'none';
    }

    // Create and insert list elements
    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;

        // Task Content structure
        li.innerHTML = `
            <div class="task-content">
                <input type="checkbox" class="custom-checkbox" aria-label="Toggle completed state" ${task.completed ? 'checked' : ''}>
                <div class="task-title-wrapper">
                    <span class="task-title">${escapeHTML(task.title)}</span>
                </div>
            </div>
            <div class="task-actions">
                ${task.completed ? '' : `
                    <button class="action-btn btn-edit" title="Edit task title" aria-label="Edit task">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4Z"></path></svg>
                    </button>
                `}
                <button class="action-btn btn-delete" title="Delete task" aria-label="Delete task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </div>
        `;

        // Checkbox toggle listener
        const checkbox = li.querySelector('.custom-checkbox');
        checkbox.addEventListener('change', () => handleToggleComplete(task.id));

        // Delete button listener
        const btnDelete = li.querySelector('.btn-delete');
        btnDelete.addEventListener('click', () => handleDeleteTask(task.id, li));

        // Edit button listener (only if task not completed)
        if (!task.completed) {
            const btnEdit = li.querySelector('.btn-edit');
            btnEdit.addEventListener('click', () => enterEditMode(task.id, li));
        }

        taskList.appendChild(li);
    });
}

/* ==========================================================================
   Utilities (HTML Escaper)
   ========================================================================== */
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
