const { validationResult, body } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');

// Validation rules
const taskValidation = [
  body('title')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Task title must be between 2 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be at most 1000 characters'),
  body('status')
    .optional()
    .isIn(['todo', 'in-progress', 'done'])
    .withMessage('Status must be todo, in-progress, or done'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Priority must be low, medium, or high'),
  body('project').optional().isMongoId().withMessage('Invalid project ID'),
  body('assignee').optional({ nullable: true }),
  body('dueDate').optional({ nullable: true }),
];

// @desc    Get tasks for a project
// @route   GET /api/tasks/project/:projectId
// @access  Private (members)
const getProjectTasks = async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Check membership
    const isOwner = project.owner._id.toString() === req.user._id.toString();
    const isMember = project.members.some(
      (m) => m._id.toString() === req.user._id.toString()
    );
    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    const tasks = await Task.find({ project: req.params.projectId })
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { tasks },
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching tasks.',
    });
  }
};

// @desc    Create task
// @route   POST /api/tasks
// @access  Private (members)
const createTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { title, description, status, priority, assignee, project, dueDate } = req.body;

    // Verify project exists and user is a member
    const proj = await Project.findById(project);
    if (!proj) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const isOwner = proj.owner._id.toString() === req.user._id.toString();
    const isMember = proj.members.some(
      (m) => m._id.toString() === req.user._id.toString()
    );
    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'You must be a member of this project to create tasks.',
      });
    }

    const task = await Task.create({
      title,
      description: description || '',
      status: status || 'todo',
      priority: priority || 'medium',
      assignee: assignee || null,
      project,
      dueDate: dueDate || null,
      createdBy: req.user._id,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.status(201).json({
      success: true,
      message: 'Task created successfully!',
      data: { task: populatedTask },
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating task.',
    });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private (members)
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    // Verify project membership
    const proj = await Project.findById(task.project);
    if (!proj) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const isOwner = proj.owner._id.toString() === req.user._id.toString();
    const isMember = proj.members.some(
      (m) => m._id.toString() === req.user._id.toString()
    );
    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    const { title, description, status, priority, assignee, dueDate } = req.body;

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (assignee !== undefined) task.assignee = assignee || null;
    if (dueDate !== undefined) task.dueDate = dueDate || null;

    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.json({
      success: true,
      message: 'Task updated successfully!',
      data: { task: updatedTask },
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating task.',
    });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Admin
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    await Task.findByIdAndDelete(task._id);

    res.json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting task.',
    });
  }
};

// @desc    Get dashboard data for current user
// @route   GET /api/tasks/dashboard
// @access  Private
const getDashboard = async (req, res) => {
  try {
    // Get all projects user is part of
    let projects;
    if (req.user.role === 'admin') {
      projects = await Project.find({ owner: req.user._id });
    } else {
      projects = await Project.find({ members: req.user._id });
    }

    const projectIds = projects.map((p) => p._id);

    // Get all tasks from user's projects
    const allTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignee', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .populate('project', 'name color')
      .sort({ createdAt: -1 });

    // Task counts by status
    const statusCounts = { todo: 0, 'in-progress': 0, done: 0 };
    allTasks.forEach((t) => {
      statusCounts[t.status]++;
    });

    // Overdue tasks (dueDate < now AND status != done)
    const now = new Date();
    const overdueTasks = allTasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done'
    );

    // My tasks (assigned to current user)
    const myTasks = allTasks.filter(
      (t) => t.assignee && t.assignee._id.toString() === req.user._id.toString()
    );

    // Recent tasks (last 10)
    const recentTasks = allTasks.slice(0, 10);

    res.json({
      success: true,
      data: {
        totalTasks: allTasks.length,
        statusCounts,
        overdueTasks: overdueTasks.length,
        overdueTasksList: overdueTasks.slice(0, 5),
        myTasks: myTasks.length,
        myTasksList: myTasks.slice(0, 10),
        recentTasks,
        totalProjects: projects.length,
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard data.',
    });
  }
};

module.exports = {
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
  getDashboard,
  taskValidation,
};
