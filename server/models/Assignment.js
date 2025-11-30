import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Task",
    required: true
  },
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Group",
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ["pending", "completed", "missed", "skipped"],
    default: "pending"
  },
  completedAt: {
    type: Date
  },
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  notes: {
    type: String
  },
  notificationSent: [{
    time: String, // "HH:MM"
    sentAt: Date
  }]
}, { timestamps: true });

// Index for efficient queries
assignmentSchema.index({ task: 1, dueDate: -1 });
assignmentSchema.index({ assignedTo: 1, status: 1 });

const Assignment = mongoose.model("Assignment", assignmentSchema);

export default Assignment;
