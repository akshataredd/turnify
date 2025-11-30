import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Group",
    required: true
  },
  frequency: {
    type: String,
    enum: ["daily", "every-2-days", "every-3-days", "weekly", "custom"],
    required: true
  },
  customDays: {
    type: Number,
    default: 1
  },
  reminderTimes: [{
    type: String, // Format: "HH:MM" like "08:00", "14:30"
  }],
  rotationOrder: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  currentAssigneeIndex: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }
}, { timestamps: true });

const Task = mongoose.model("Task", taskSchema);

export default Task;
