const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/rbac');
const {
  getProjectTasks,
  createTask,
  updateTask,
  deleteTask,
  getDashboard,
  taskValidation,
} = require('../controllers/taskController');

router.use(auth);

router.get('/dashboard', getDashboard);
router.get('/project/:projectId', getProjectTasks);
router.post('/', taskValidation, createTask);
router.put('/:id', taskValidation, updateTask);
router.delete('/:id', authorize('admin'), deleteTask);

module.exports = router;
