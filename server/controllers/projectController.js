const { validationResult, body } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');

// Validation rules
const projectValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be at most 500 characters'),
  body('color').optional().isString(),
];

// @desc    Get all projects for current user
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res) => {
  try {
    let projects;
    if (req.user.role === 'admin') {
      // Admin sees projects they own
      projects = await Project.find({ owner: req.user._id }).sort({ createdAt: -1 });
    } else {
      // Members see projects they're a member of
      projects = await Project.find({ members: req.user._id }).sort({ createdAt: -1 });
    }

    // Get task counts for each project
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCounts = await Task.aggregate([
          { $match: { project: project._id } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
        ]);

        const counts = { todo: 0, 'in-progress': 0, done: 0 };
        taskCounts.forEach((tc) => {
          counts[tc._id] = tc.count;
        });

        return {
          ...project.toObject(),
          taskCounts: counts,
          totalTasks: Object.values(counts).reduce((a, b) => a + b, 0),
        };
      })
    );

    res.json({
      success: true,
      data: { projects: projectsWithCounts },
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching projects.',
    });
  }
};

// @desc    Get single project
// @route   GET /api/projects/:id
// @access  Private (members)
const getProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Check access: must be owner or member
    const isOwner = project.owner._id.toString() === req.user._id.toString();
    const isMember = project.members.some(
      (m) => m._id.toString() === req.user._id.toString()
    );

    if (!isOwner && !isMember) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not a member of this project.',
      });
    }

    res.json({
      success: true,
      data: { project },
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching project.',
    });
  }
};

// @desc    Create new project
// @route   POST /api/projects
// @access  Admin
const createProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { name, description, color } = req.body;

    const project = await Project.create({
      name,
      description: description || '',
      color: color || '#7c3aed',
      owner: req.user._id,
      members: [req.user._id], // Owner is also a member
    });

    // Re-fetch to get populated data
    const populatedProject = await Project.findById(project._id);

    res.status(201).json({
      success: true,
      message: 'Project created successfully!',
      data: { project: populatedProject },
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating project.',
    });
  }
};

// @desc    Update project
// @route   PUT /api/projects/:id
// @access  Admin (owner)
const updateProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Check ownership
    if (project.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner can update this project.',
      });
    }

    const { name, description, color } = req.body;
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (color) project.color = color;

    await project.save();
    const updatedProject = await Project.findById(project._id);

    res.json({
      success: true,
      message: 'Project updated successfully!',
      data: { project: updatedProject },
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating project.',
    });
  }
};

// @desc    Delete project and all its tasks
// @route   DELETE /api/projects/:id
// @access  Admin (owner)
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Check ownership
    if (project.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner can delete this project.',
      });
    }

    // Delete all tasks in this project
    await Task.deleteMany({ project: project._id });

    // Delete the project
    await Project.findByIdAndDelete(project._id);

    res.json({
      success: true,
      message: 'Project and all its tasks deleted successfully.',
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting project.',
    });
  }
};

// @desc    Add member to project
// @route   POST /api/projects/:id/members
// @access  Admin (owner)
const addMember = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required.',
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Check ownership
    if (project.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner can add members.',
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No user found with this email.',
      });
    }

    // Check if already a member
    if (project.members.some((m) => m._id.toString() === user._id.toString())) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this project.',
      });
    }

    project.members.push(user._id);
    await project.save();

    const updatedProject = await Project.findById(project._id);

    res.json({
      success: true,
      message: `${user.name} added to the project!`,
      data: { project: updatedProject },
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding member.',
    });
  }
};

// @desc    Remove member from project
// @route   DELETE /api/projects/:id/members/:userId
// @access  Admin (owner)
const removeMember = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    // Check ownership
    if (project.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner can remove members.',
      });
    }

    // Cannot remove the owner
    if (project.owner._id.toString() === req.params.userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove the project owner.',
      });
    }

    project.members = project.members.filter(
      (m) => m._id.toString() !== req.params.userId
    );
    await project.save();

    // Unassign tasks from removed member
    await Task.updateMany(
      { project: project._id, assignee: req.params.userId },
      { assignee: null }
    );

    const updatedProject = await Project.findById(project._id);

    res.json({
      success: true,
      message: 'Member removed from project.',
      data: { project: updatedProject },
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error removing member.',
    });
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  projectValidation,
};
