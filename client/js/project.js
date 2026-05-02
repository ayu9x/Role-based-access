// Project detail page — Kanban board + member management
let currentProject = null;
let projectTasks = [];

document.addEventListener('DOMContentLoaded', async () => {
  if (!App.requireAuth()) return;
  App.setupSidebar();

  const params = new URLSearchParams(window.location.search);
  const projectId = params.get('id');
  if (!projectId) { window.location.href = '/dashboard.html'; return; }

  await loadProject(projectId);
  await loadTasks(projectId);
  setupEventListeners(projectId);
});

async function loadProject(id) {
  const res = await API.get(`/projects/${id}`);
  if (!res.success) {
    App.showToast(res.message || 'Project not found', 'error');
    setTimeout(() => window.location.href = '/dashboard.html', 1000);
    return;
  }
  currentProject = res.data.project;
  document.getElementById('project-title').textContent = currentProject.name;
  document.getElementById('project-description').textContent = currentProject.description || 'No description';

  renderMembers();
}

function renderMembers() {
  const list = document.getElementById('members-list');
  if (!list || !currentProject) return;

  list.innerHTML = currentProject.members.map(m => `
    <div class="member-item">
      <div class="user-avatar">${App.getInitials(m.name)}</div>
      <div style="flex:1;min-width:0">
        <div class="member-name">${esc(m.name)} ${m._id === currentProject.owner._id ? '<span class="badge badge-in-progress" style="margin-left:6px">Owner</span>' : ''}</div>
        <div class="member-email">${esc(m.email)} • ${m.role}</div>
      </div>
      ${App.isAdmin() && m._id !== currentProject.owner._id ? `<button class="btn btn-sm btn-danger" onclick="removeMember('${m._id}')">Remove</button>` : ''}
    </div>
  `).join('');
}

async function loadTasks(projectId) {
  const res = await API.get(`/tasks/project/${projectId}`);
  if (!res.success) return;
  projectTasks = res.data.tasks;
  renderKanban();
}

function renderKanban() {
  const columns = { 'todo': [], 'in-progress': [], 'done': [] };
  projectTasks.forEach(t => { if (columns[t.status]) columns[t.status].push(t); });

  ['todo', 'in-progress', 'done'].forEach(status => {
    const container = document.getElementById(`kanban-${status}`);
    const countEl = document.getElementById(`count-${status}`);
    if (!container) return;
    if (countEl) countEl.textContent = columns[status].length;

    if (columns[status].length === 0) {
      container.innerHTML = '<div class="empty-state" style="padding:20px"><p style="font-size:13px">No tasks</p></div>';
      return;
    }

    container.innerHTML = columns[status].map(task => `
      <div class="kanban-task" onclick="openEditTask('${task._id}')">
        <div class="kanban-task-title">${esc(task.title)}</div>
        ${task.description ? `<div class="kanban-task-desc">${esc(task.description).slice(0, 80)}${task.description.length > 80 ? '...' : ''}</div>` : ''}
        <div class="kanban-task-footer">
          <div class="kanban-task-assignee">
            ${task.assignee ? `<div class="mini-avatar">${App.getInitials(task.assignee.name)}</div>${esc(task.assignee.name)}` : '<span style="color:var(--text-muted)">Unassigned</span>'}
          </div>
          <div style="display:flex;gap:4px">
            <span class="badge badge-${task.priority}">${App.priorityLabel(task.priority)}</span>
            ${task.dueDate ? `<span class="badge ${App.isOverdue(task.dueDate) && task.status !== 'done' ? 'badge-overdue' : 'badge-todo'}">${App.formatDate(task.dueDate)}</span>` : ''}
          </div>
        </div>
      </div>
    `).join('');
  });
}

function setupEventListeners(projectId) {
  // New task
  document.getElementById('btn-new-task')?.addEventListener('click', () => {
    document.getElementById('task-modal-title').textContent = 'New Task';
    document.getElementById('form-task').reset();
    document.getElementById('task-id').value = '';
    document.getElementById('btn-delete-task')?.classList.add('hidden');
    populateAssigneeSelect();
    App.openModal('modal-task');
  });

  document.getElementById('modal-task-close')?.addEventListener('click', () => App.closeModal('modal-task'));

  // Add member
  document.getElementById('btn-add-member')?.addEventListener('click', () => App.openModal('modal-member'));
  document.getElementById('modal-member-close')?.addEventListener('click', () => App.closeModal('modal-member'));

  // Task form submit
  document.getElementById('form-task')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const taskId = document.getElementById('task-id').value;
    const body = {
      title: document.getElementById('task-title').value.trim(),
      description: document.getElementById('task-desc').value.trim(),
      status: document.getElementById('task-status').value,
      priority: document.getElementById('task-priority').value,
      assignee: document.getElementById('task-assignee').value || null,
      dueDate: document.getElementById('task-due').value || null,
      project: projectId,
    };

    const res = taskId
      ? await API.put(`/tasks/${taskId}`, body)
      : await API.post('/tasks', body);

    if (res.success) {
      App.showToast(taskId ? 'Task updated!' : 'Task created!', 'success');
      App.closeModal('modal-task');
      await loadTasks(projectId);
    } else {
      App.showToast(res.message || 'Failed', 'error');
    }
  });

  // Member form submit
  document.getElementById('form-member')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('member-email').value.trim();
    const res = await API.post(`/projects/${projectId}/members`, { email });
    if (res.success) {
      App.showToast(res.message || 'Member added!', 'success');
      App.closeModal('modal-member');
      currentProject = res.data.project;
      renderMembers();
      e.target.reset();
    } else {
      App.showToast(res.message || 'Failed to add member', 'error');
    }
  });

  // Delete task
  document.getElementById('btn-delete-task')?.addEventListener('click', async () => {
    const taskId = document.getElementById('task-id').value;
    if (!taskId || !confirm('Delete this task?')) return;
    const res = await API.delete(`/tasks/${taskId}`);
    if (res.success) {
      App.showToast('Task deleted', 'success');
      App.closeModal('modal-task');
      await loadTasks(projectId);
    } else {
      App.showToast(res.message || 'Failed', 'error');
    }
  });

  // Delete project
  document.getElementById('btn-delete-project')?.addEventListener('click', async () => {
    if (!confirm('Delete this project and ALL its tasks? This cannot be undone.')) return;
    const res = await API.delete(`/projects/${projectId}`);
    if (res.success) {
      App.showToast('Project deleted', 'success');
      setTimeout(() => window.location.href = '/dashboard.html', 500);
    } else {
      App.showToast(res.message || 'Failed', 'error');
    }
  });
}

function populateAssigneeSelect() {
  const select = document.getElementById('task-assignee');
  if (!select || !currentProject) return;
  select.innerHTML = '<option value="">Unassigned</option>';
  currentProject.members.forEach(m => {
    select.innerHTML += `<option value="${m._id}">${esc(m.name)} (${m.email})</option>`;
  });
}

window.openEditTask = function(taskId) {
  const task = projectTasks.find(t => t._id === taskId);
  if (!task) return;

  document.getElementById('task-modal-title').textContent = 'Edit Task';
  document.getElementById('task-id').value = task._id;
  document.getElementById('task-title').value = task.title;
  document.getElementById('task-desc').value = task.description || '';
  document.getElementById('task-status').value = task.status;
  document.getElementById('task-priority').value = task.priority;
  document.getElementById('task-due').value = task.dueDate ? task.dueDate.slice(0, 10) : '';
  populateAssigneeSelect();
  document.getElementById('task-assignee').value = task.assignee?._id || '';

  if (App.isAdmin()) {
    document.getElementById('btn-delete-task')?.classList.remove('hidden');
  }

  App.openModal('modal-task');
};

window.removeMember = async function(userId) {
  if (!confirm('Remove this member?')) return;
  const res = await API.delete(`/projects/${currentProject._id}/members/${userId}`);
  if (res.success) {
    App.showToast('Member removed', 'success');
    currentProject = res.data.project;
    renderMembers();
  } else {
    App.showToast(res.message || 'Failed', 'error');
  }
};

function esc(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
