// Dashboard rendering
document.addEventListener('DOMContentLoaded', async () => {
  if (!App.requireAuth()) return;
  App.setupSidebar();

  await Promise.all([loadDashboard(), loadProjects()]);

  // Create project modal
  document.getElementById('btn-new-project')?.addEventListener('click', () => App.openModal('modal-project'));
  document.getElementById('modal-project-close')?.addEventListener('click', () => App.closeModal('modal-project'));

  document.getElementById('form-project')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('project-name').value.trim();
    const description = document.getElementById('project-desc').value.trim();
    const color = document.getElementById('project-color').value;
    const res = await API.post('/projects', { name, description, color });
    if (res.success) {
      App.showToast('Project created!', 'success');
      App.closeModal('modal-project');
      e.target.reset();
      await loadProjects();
      await loadDashboard();
    } else {
      App.showToast(res.message || 'Failed to create project', 'error');
    }
  });
});

async function loadDashboard() {
  const res = await API.get('/tasks/dashboard');
  if (!res.success) return;
  const d = res.data;

  document.getElementById('stat-total').textContent = d.totalTasks;
  document.getElementById('stat-progress').textContent = d.statusCounts['in-progress'];
  document.getElementById('stat-done').textContent = d.statusCounts.done;
  document.getElementById('stat-overdue').textContent = d.overdueTasks;

  // Render recent tasks
  const list = document.getElementById('recent-tasks');
  if (!list) return;

  if (d.recentTasks.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon">📋</div><h3>No tasks yet</h3><p>Create a project and add tasks to get started.</p></div>`;
    return;
  }

  list.innerHTML = d.recentTasks.map(task => `
    <div class="task-item" onclick="window.location.href='/project.html?id=${task.project?._id || task.project}'">
      <div class="task-status-dot ${task.status}"></div>
      <div class="task-info">
        <div class="task-title">${escapeHtml(task.title)}</div>
        <div class="task-subtitle">${task.project?.name || 'Unknown Project'} ${task.dueDate ? '• Due ' + App.formatDate(task.dueDate) : ''}</div>
      </div>
      <div class="task-meta">
        <span class="badge badge-${task.priority}">${App.priorityLabel(task.priority)}</span>
        <span class="badge badge-${task.status}">${App.statusLabel(task.status)}</span>
        ${task.dueDate && App.isOverdue(task.dueDate) && task.status !== 'done' ? '<span class="badge badge-overdue">Overdue</span>' : ''}
      </div>
    </div>
  `).join('');
}

async function loadProjects() {
  const res = await API.get('/projects');
  if (!res.success) return;

  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  if (res.data.projects.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1/-1;"><div class="icon">📁</div><h3>No projects</h3><p>${App.isAdmin() ? 'Create your first project to get started.' : 'You haven\'t been added to any projects yet.'}</p></div>`;
    return;
  }

  grid.innerHTML = res.data.projects.map(project => {
    const total = project.totalTasks || 0;
    const done = project.taskCounts?.done || 0;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return `
    <div class="project-card" onclick="window.location.href='/project.html?id=${project._id}'">
      <div class="project-card-color" style="background: ${project.color || '#7c3aed'}"></div>
      <div class="project-card-header">
        <h3>${escapeHtml(project.name)}</h3>
      </div>
      <p>${escapeHtml(project.description || 'No description')}</p>
      <div class="project-meta">
        <span>📋 ${total} tasks</span>
        <span>👥 ${project.members?.length || 0} members</span>
        <span>✅ ${pct}% done</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width: ${pct}%"></div></div>
    </div>`;
  }).join('');
}

function escapeHtml(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
