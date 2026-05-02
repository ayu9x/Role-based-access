const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  projectValidation,
} = require('../controllers/projectController');

router.use(auth);

router.get('/', getProjects);
router.get('/:id', getProject);
router.post('/', authorize('admin'), projectValidation, createProject);
router.put('/:id', authorize('admin'), projectValidation, updateProject);
router.delete('/:id', authorize('admin'), deleteProject);
router.post('/:id/members', authorize('admin'), addMember);
router.delete('/:id/members/:userId', authorize('admin'), removeMember);

module.exports = router;
