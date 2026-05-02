const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name must be at most 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description must be at most 500 characters'],
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    color: {
      type: String,
      default: '#7c3aed',
    },
  },
  {
    timestamps: true,
  }
);

// Always include owner in members for queries
projectSchema.pre('find', function () {
  this.populate('owner', 'name email role avatar');
  this.populate('members', 'name email role avatar');
});

projectSchema.pre('findOne', function () {
  this.populate('owner', 'name email role avatar');
  this.populate('members', 'name email role avatar');
});

module.exports = mongoose.model('Project', projectSchema);
