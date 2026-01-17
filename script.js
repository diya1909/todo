// Get DOM elements
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const prioritySelect = document.getElementById('prioritySelect');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const counterText = document.getElementById('counterText');
const filterButtons = document.querySelectorAll('.filter-btn');

// Current filter state
let currentFilter = 'all';

// Modal elements
const subtaskModal = document.getElementById('subtaskModal');
const modalTaskName = document.getElementById('modalTaskName');
const subtaskInput = document.getElementById('subtaskInput');
const addSubtaskBtn = document.getElementById('addSubtaskBtn');
const subtaskListModal = document.getElementById('subtaskListModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const closeBtn = document.querySelector('.close');
const subtaskPathDisplay = document.getElementById('currentSubtaskPath');
const backButtonContainer = document.getElementById('backButtonContainer');

// Variable to store currently editing task ID and nested path
let currentTaskId = null;
let currentSubtaskPath = []; // Array of IDs showing the path to current subtask level

// Load tasks from localStorage when page loads
document.addEventListener('DOMContentLoaded', loadTasks);

// Event listener for Add Task button click
addBtn.addEventListener('click', addTask);

// Event listener for Enter key press in input field
taskInput.addEventListener('keypress', function(event) {
    // Check if Enter key was pressed
    if (event.key === 'Enter') {
        addTask();
    }
});

// Event listener for Add Subtask button
addSubtaskBtn.addEventListener('click', addSubtask);

// Event listener for Enter key in subtask input
subtaskInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        addSubtask();
    }
});

// Filter button event listeners
filterButtons.forEach(btn => {
    btn.addEventListener('click', function() {
        // Remove active class from all buttons
        filterButtons.forEach(b => b.classList.remove('active'));
        // Add active class to clicked button
        this.classList.add('active');
        // Update current filter
        currentFilter = this.dataset.filter;
        // Apply filter
        applyFilter();
    });
});

// Modal close button listeners
closeBtn.addEventListener('click', closeModal);
closeModalBtn.addEventListener('click', closeModal);
window.addEventListener('click', function(event) {
    if (event.target == subtaskModal) {
        closeModal();
    }
});

// Celebration modal close button
const celebrationModal = document.getElementById('celebrationModal');
const celebrationCloseBtn = document.getElementById('celebrationCloseBtn');
celebrationCloseBtn.addEventListener('click', function() {
    celebrationModal.style.display = 'none';
    
    // Clear all tasks for the new day
    localStorage.setItem('tasks', JSON.stringify([]));
    
    // Refresh the task list
    taskList.innerHTML = '';
    
    // Clear input
    taskInput.value = '';
    taskInput.focus();
});

/**
 * Add a new task to the list
 * Prevents adding empty tasks and clears the input field after adding
 */
function addTask() {
    // Get the trimmed input value
    const taskText = taskInput.value.trim();
    
    // Prevent adding empty tasks
    if (taskText === '') {
        alert('Please enter a task!');
        return;
    }
    
    // Get priority from dropdown
    const priority = prioritySelect.value;
    
    // Create task object with unique ID based on timestamp
    const task = {
        id: Date.now(),
        text: taskText,
        completed: false,
        priority: priority, // Store priority level
        subtasks: [] // Array to store subtasks
    };
    
    // Create the task element in the DOM
    createTaskElement(task);
    
    // Save to localStorage
    saveTask(task);
    
    // Clear the input field and focus for next task
    taskInput.value = '';
    taskInput.focus();
}

/**
 * Create a task element in the DOM
 * Includes checkbox, text, delete button, and subtasks button
 */
function createTaskElement(task) {
    // Create the list item
    const li = document.createElement('li');
    li.className = 'task-item';
    li.id = `task-${task.id}`;
    
    // Add priority class for border color
    if (task.priority) {
        li.classList.add(`priority-${task.priority}`);
    }
    
    // Add completed class if task is marked as completed
    if (task.completed) {
        li.classList.add('completed');
    }
    
    // Add has-subtasks class if task has subtasks
    if (task.subtasks && task.subtasks.length > 0) {
        li.classList.add('has-subtasks');
    }
    
    // Create priority badge
    const priorityBadge = document.createElement('div');
    priorityBadge.className = `priority-badge ${task.priority || 'low'}`;
    
    // Create checkbox for task completion
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', function() {
        // Toggle completed state
        li.classList.toggle('completed');
        updateTaskStatus(task.id, this.checked);
    });
    
    // Create span for task text
    const taskSpan = document.createElement('span');
    taskSpan.className = 'task-text';
    taskSpan.textContent = task.text;
    
    // Create button container for actions
    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.gap = '5px';
    
    // Create subtasks button
    const subtasksBtn = document.createElement('button');
    subtasksBtn.className = 'subtasks-btn';
    subtasksBtn.textContent = 'Subtasks';
    subtasksBtn.addEventListener('click', function() {
        openSubtaskModal(task.id, task.text);
    });
    
    // Create delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', function() {
        // Remove from DOM
        li.remove();
        // Remove from localStorage
        deleteTask(task.id);
        // Update empty state
        updateEmptyState();
    });
    
    // Create progress container
    const progressContainer = document.createElement('div');
    progressContainer.className = 'progress-container';
    
    const progressBar = document.createElement('div');
    progressBar.className = 'progress-bar';
    const progressFill = document.createElement('div');
    progressFill.className = 'progress-fill';
    progressBar.appendChild(progressFill);
    
    const progressText = document.createElement('div');
    progressText.className = 'progress-text';
    
    progressContainer.appendChild(progressBar);
    progressContainer.appendChild(progressText);
    
    // Update progress display
    updateProgressDisplay(task, progressFill, progressText);
    
    // Append elements to the list item
    li.appendChild(priorityBadge);
    li.appendChild(checkbox);
    li.appendChild(taskSpan);
    buttonContainer.appendChild(subtasksBtn);
    buttonContainer.appendChild(deleteBtn);
    li.appendChild(buttonContainer);
    li.appendChild(progressContainer);
    
    // Add the task item to the task list
    taskList.appendChild(li);
    
    // Hide empty state since we now have tasks
    updateEmptyState();
}

/**
 * Save a single task to localStorage
 */
function saveTask(task) {
    // Get existing tasks from localStorage
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    // Add the new task
    tasks.push(task);
    
    // Save updated tasks back to localStorage
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

/**
 * Load all tasks from localStorage when page loads
 */
function loadTasks() {
    // Get tasks from localStorage
    const tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    // Create DOM elements for each saved task
    tasks.forEach(task => {
        createTaskElement(task);
    });
    
    // Show or hide empty state
    updateEmptyState();
}

/**
 * Update empty state visibility based on task count
 */
function updateEmptyState() {
    if (taskList.children.length === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
    }
    
    // Update task counter
    updateTaskCounter();
}

/**
 * Update the completion status of a task
 */
function updateTaskStatus(taskId, isCompleted) {
    // Get tasks from localStorage
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    // Find and update the task
    tasks = tasks.map(task => {
        if (task.id === taskId) {
            task.completed = isCompleted;
        }
        return task;
    });
    
    // Save updated tasks back to localStorage
    localStorage.setItem('tasks', JSON.stringify(tasks));    
    // Check if all tasks are complete
    checkAllTasksComplete();
    
    // Apply filter to reflect changes
    applyFilter();
}

/**
 * Delete a task from the list and localStorage
 */
function deleteTask(taskId) {
    // Get tasks from localStorage
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    // Filter out the deleted task
    tasks = tasks.filter(task => task.id !== taskId);
    
    // Save updated tasks back to localStorage
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

/**
 * Open the subtask modal for a specific task
 */
function openSubtaskModal(taskId, taskText) {
    currentTaskId = taskId;
    currentSubtaskPath = [];
    modalTaskName.textContent = taskText;
    
    displaySubtasksLevel();
    
    // Show modal
    subtaskModal.style.display = 'block';
    subtaskInput.focus();
}

/**
 * Display subtasks at the current nesting level
 */
function displaySubtasksLevel() {
    subtaskListModal.innerHTML = '';
    backButtonContainer.innerHTML = '';
    subtaskPathDisplay.textContent = '';
    
    // Get the task
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    const task = tasks.find(t => t.id === currentTaskId);
    
    if (!task) return;
    
    // Navigate to the current level
    let currentLevel = task.subtasks || [];
    
    for (let pathId of currentSubtaskPath) {
        const found = currentLevel.find(s => s.id === pathId);
        if (found) {
            currentLevel = found.subtasks || [];
        }
    }
    
    // Show breadcrumb path
    if (currentSubtaskPath.length > 0) {
        let pathText = 'Path: ';
        let tasks_arr = JSON.parse(localStorage.getItem('tasks')) || [];
        let task_obj = tasks_arr.find(t => t.id === currentTaskId);
        let tempLevel = task_obj.subtasks || [];
        
        for (let i = 0; i < currentSubtaskPath.length; i++) {
            const found = tempLevel.find(s => s.id === currentSubtaskPath[i]);
            if (found) {
                pathText += found.text;
                if (i < currentSubtaskPath.length - 1) pathText += ' > ';
                tempLevel = found.subtasks || [];
            }
        }
        subtaskPathDisplay.textContent = pathText;
        
        // Show back button
        const backBtn = document.createElement('button');
        backBtn.className = 'back-btn';
        backBtn.textContent = '← Back';
        backBtn.addEventListener('click', function() {
            currentSubtaskPath.pop();
            displaySubtasksLevel();
        });
        backButtonContainer.appendChild(backBtn);
    }
    
    // Display subtasks at current level
    currentLevel.forEach(subtask => {
        displaySubtaskInModal(subtask);
    });
}

/**
 * Close the subtask modal
 */
function closeModal() {
    subtaskModal.style.display = 'none';
    currentTaskId = null;
    currentSubtaskPath = [];
    subtaskInput.value = '';
    subtaskListModal.innerHTML = '';
}

/**
 * Add a new subtask at the current level
 */
function addSubtask() {
    const subtaskText = subtaskInput.value.trim();
    
    if (subtaskText === '') {
        alert('Please enter a subtask!');
        return;
    }
    
    // Create subtask object with nested structure support
    const subtask = {
        id: Date.now(),
        text: subtaskText,
        completed: false,
        subtasks: [] // Support for nested subtasks
    };
    
    // Get tasks from localStorage
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    // Find and update the task
    tasks = tasks.map(task => {
        if (task.id === currentTaskId) {
            // Navigate to the current level
            let currentLevel = task.subtasks || [];
            
            if (currentSubtaskPath.length === 0) {
                // Add to main level
                if (!task.subtasks) task.subtasks = [];
                task.subtasks.push(subtask);
            } else {
                // Navigate to nested level
                let levelRef = currentLevel;
                for (let i = 0; i < currentSubtaskPath.length - 1; i++) {
                    const found = levelRef.find(s => s.id === currentSubtaskPath[i]);
                    if (found) {
                        levelRef = found.subtasks || [];
                    }
                }
                
                const parentFound = levelRef.find(s => s.id === currentSubtaskPath[currentSubtaskPath.length - 1]);
                if (parentFound) {
                    if (!parentFound.subtasks) parentFound.subtasks = [];
                    parentFound.subtasks.push(subtask);
                }
            }
        }
        return task;
    });
    
    // Save back to localStorage
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    // Refresh display and update progress
    displaySubtasksLevel();
    updateMainTaskProgress(currentTaskId);
    
    // Update counter
    updateTaskCounter();
    
    // Clear input
    subtaskInput.value = '';
    subtaskInput.focus();
}

/**
 * Display a subtask in the modal (with option to add nested subtasks)
 */
function displaySubtaskInModal(subtask) {
    const li = document.createElement('li');
    li.className = 'subtask-item-modal';
    if (subtask.completed) {
        li.classList.add('completed');
    }
    li.id = `subtask-${subtask.id}`;
    
    // Create checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = subtask.completed;
    checkbox.addEventListener('change', function() {
        li.classList.toggle('completed');
        updateSubtaskStatus(currentTaskId, currentSubtaskPath, subtask.id, this.checked);
    });
    
    // Create text span
    const textSpan = document.createElement('span');
    textSpan.className = 'subtask-text';
    textSpan.textContent = subtask.text;
    
    // Create actions container
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'actions';
    
    // Create complete button
    const completeBtn = document.createElement('button');
    completeBtn.className = 'subtask-complete-btn';
    completeBtn.textContent = subtask.completed ? 'Undo' : 'Complete';
    completeBtn.addEventListener('click', function() {
        const newStatus = !subtask.completed;
        checkbox.checked = newStatus;
        li.classList.toggle('completed');
        updateSubtaskStatus(currentTaskId, currentSubtaskPath, subtask.id, newStatus);
        // Update button text
        completeBtn.textContent = newStatus ? 'Undo' : 'Complete';
    });
    
    // Create nested subtask button
    const nestedBtn = document.createElement('button');
    nestedBtn.className = 'add-nested-btn';
    nestedBtn.textContent = 'Add Sub-task';
    nestedBtn.addEventListener('click', function() {
        currentSubtaskPath.push(subtask.id);
        displaySubtasksLevel();
        subtaskInput.focus();
    });
    
    // Create delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'subtask-delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', function() {
        li.remove();
        deleteSubtask(currentTaskId, currentSubtaskPath, subtask.id);
    });
    
    li.appendChild(checkbox);
    li.appendChild(textSpan);
    actionsDiv.appendChild(completeBtn);
    actionsDiv.appendChild(nestedBtn);
    actionsDiv.appendChild(deleteBtn);
    li.appendChild(actionsDiv);
    
    subtaskListModal.appendChild(li);
}

/**
 * Update the completion status of a subtask at any nesting level
 */
function updateSubtaskStatus(taskId, pathArray, subtaskId, isCompleted) {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    tasks = tasks.map(task => {
        if (task.id === taskId) {
            // Navigate to the correct level
            let currentLevel = task.subtasks || [];
            
            for (let i = 0; i < pathArray.length; i++) {
                const found = currentLevel.find(s => s.id === pathArray[i]);
                if (found) {
                    if (i === pathArray.length - 1) {
                        // Update at this level
                        found.subtasks = (found.subtasks || []).map(st => {
                            if (st.id === subtaskId) {
                                st.completed = isCompleted;
                            }
                            return st;
                        });
                    } else {
                        currentLevel = found.subtasks || [];
                    }
                }
            }
            
            // If pathArray is empty, update at root level
            if (pathArray.length === 0) {
                task.subtasks = (task.subtasks || []).map(st => {
                    if (st.id === subtaskId) {
                        st.completed = isCompleted;
                    }
                    return st;
                });
            }
        }
        return task;
    });
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    // Update progress in main list
    updateMainTaskProgress(taskId);
    
    // Update counter
    updateTaskCounter();
}

/**
 * Delete a subtask at any nesting level
 */
function deleteSubtask(taskId, pathArray, subtaskId) {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    tasks = tasks.map(task => {
        if (task.id === taskId) {
            // Navigate to the correct level
            let currentLevel = task.subtasks || [];
            
            for (let i = 0; i < pathArray.length; i++) {
                const found = currentLevel.find(s => s.id === pathArray[i]);
                if (found) {
                    if (i === pathArray.length - 1) {
                        // Delete from this level
                        found.subtasks = (found.subtasks || []).filter(st => st.id !== subtaskId);
                    } else {
                        currentLevel = found.subtasks || [];
                    }
                }
            }
            
            // If pathArray is empty, delete from root level
            if (pathArray.length === 0) {
                task.subtasks = (task.subtasks || []).filter(st => st.id !== subtaskId);
            }
        }
        return task;
    });
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    // Update progress in main list
    updateMainTaskProgress(taskId);
    
    // Update counter
    updateTaskCounter();
    
    // Refresh modal display
    displaySubtasksLevel();
}

/**
 * Calculate and display task completion counter
 */
function updateTaskCounter() {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let completedCount = 0;
    let totalCount = tasks.length;
    
    tasks.forEach(task => {
        // If task has no subtasks, check if it's completed
        if (!task.subtasks || task.subtasks.length === 0) {
            if (task.completed) {
                completedCount++;
            }
        } else {
            // If task has subtasks, check if all subtasks are completed
            const { total, completed } = calculateTotalProgress(task.subtasks);
            if (total > 0 && completed === total) {
                completedCount++;
            }
        }
    });
    
    // Update counter text
    counterText.textContent = `${completedCount} / ${totalCount} tasks completed`;
}

/**
 * Calculate total items and completed items recursively across all nesting levels
 */
function calculateTotalProgress(subtasks) {
    let total = 0;
    let completed = 0;
    
    function traverse(items) {
        items.forEach(item => {
            total++;
            if (item.completed) {
                completed++;
            }
            if (item.subtasks && item.subtasks.length > 0) {
                traverse(item.subtasks);
            }
        });
    }
    
    if (subtasks && subtasks.length > 0) {
        traverse(subtasks);
    }
    
    return { total, completed };
}

/**
 * Update progress display for a task in the main list
 */
function updateMainTaskProgress(taskId) {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    const task = tasks.find(t => t.id === taskId);
    
    if (task) {
        const taskElement = document.getElementById(`task-${taskId}`);
        const progressFill = taskElement.querySelector('.progress-fill');
        const progressText = taskElement.querySelector('.progress-text');
        
        // Update progress display
        updateProgressDisplay(task, progressFill, progressText);
        
        // Add/remove has-subtasks class
        if (task.subtasks && task.subtasks.length > 0) {
            taskElement.classList.add('has-subtasks');
        } else {
            taskElement.classList.remove('has-subtasks');
        }
    }
    
    // Check if all tasks are completed
    checkAllTasksComplete();
}

/**
 * Calculate and update progress bar display with nested subtasks
 */
function updateProgressDisplay(task, progressFill, progressText) {
    if (!task.subtasks || task.subtasks.length === 0) {
        progressFill.style.width = '0%';
        progressText.textContent = 'No subtasks';
        return;
    }
    
    // Calculate progress across all nesting levels
    const { total, completed } = calculateTotalProgress(task.subtasks);
    
    if (total === 0) {
        progressFill.style.width = '0%';
        progressText.textContent = 'No subtasks';
        return;
    }
    
    const percentage = (completed / total) * 100;
    
    // Update progress bar width
    progressFill.style.width = percentage + '%';
    
    // Update progress text
    progressText.textContent = `${completed}/${total} completed`;
}

/**
 * Check if all tasks are completely done and show celebration
 */
function checkAllTasksComplete() {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    if (tasks.length === 0) return;
    
    // Check if all tasks are complete
    let allComplete = true;
    
    tasks.forEach(task => {
        // If task has no subtasks, check if it's marked as complete
        if (!task.subtasks || task.subtasks.length === 0) {
            if (!task.completed) {
                allComplete = false;
            }
        } else {
            // If task has subtasks, check if all subtasks are completed
            const { total, completed } = calculateTotalProgress(task.subtasks);
            if (total > 0 && completed < total) {
                allComplete = false;
            }
        }
    });
    
    // Show celebration if all tasks are done
    if (allComplete && tasks.length > 0) {
        showCelebration();
    }
}

/**
 * Show celebration modal with confetti
 */
function showCelebration() {
    const celebrationModal = document.getElementById('celebrationModal');
    const confettiContainer = celebrationModal.querySelector('.confetti-container');
    
    // Clear old confetti
    confettiContainer.innerHTML = '';
    
    // Create confetti pieces
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.backgroundColor = ['#ffd700', '#ff6b6b', '#51cf66', '#4dabf7', '#ff922b'][Math.floor(Math.random() * 5)];
        confetti.style.animationDelay = Math.random() * 0.5 + 's';
        confettiContainer.appendChild(confetti);
    }
    
    // Show modal
    celebrationModal.style.display = 'block';
}

/**
 * Apply filter to show/hide tasks based on current filter
 */
function applyFilter() {
    const taskItems = document.querySelectorAll('.task-item');
    let visibleCount = 0;
    
    taskItems.forEach(item => {
        const checkbox = item.querySelector('input[type="checkbox"]');
        const isCompleted = checkbox.checked;
        
        let shouldShow = false;
        
        if (currentFilter === 'all') {
            shouldShow = true;
        } else if (currentFilter === 'active') {
            shouldShow = !isCompleted;
        } else if (currentFilter === 'completed') {
            shouldShow = isCompleted;
        }
        
        item.style.display = shouldShow ? 'flex' : 'none';
        if (shouldShow) visibleCount++;
    });
    
    // Show/hide empty state based on visible tasks
    if (visibleCount === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
    }
}
