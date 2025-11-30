import express from "express";
import Task from "../models/Task.js";
import Assignment from "../models/Assignment.js";
import Group from "../models/Group.js";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { calculateNextDueDate, updateMemberScore } from "../utils/helpers.js";
import { notifyGroupMembers, notifyNewAssignment } from "../utils/notifications.js";

const router = express.Router();

// Create a new task
router.post("/", authenticate, async (req, res) => {
  try {
    const { name, description, groupId, frequency, customDays, rotationOrder, reminderTimes } = req.body;

    // Verify group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    const isMember = group.members.some(
      m => m.user.toString() === req.userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: "You must be a member of this group" });
    }

    // Create task
    const task = new Task({
      name,
      description,
      group: groupId,
      frequency,
      customDays,
      reminderTimes: reminderTimes || [],
      rotationOrder: rotationOrder || group.members.map(m => m.user),
      createdBy: req.userId
    });

    await task.save();

    // Create first assignment
    const firstAssignee = task.rotationOrder[0];
    const dueDate = calculateNextDueDate(frequency, customDays);

    const assignment = new Assignment({
      task: task._id,
      group: groupId,
      assignedTo: firstAssignee,
      dueDate
    });

    await assignment.save();

    await task.populate("rotationOrder", "name email");
    await task.populate("group", "name");
    await task.populate("createdBy", "name");

    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all tasks for a group
router.get("/group/:groupId", authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    const tasks = await Task.find({ group: req.params.groupId, isActive: true })
      .populate("rotationOrder", "name email")
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get current assignments for a user
router.get("/my-assignments", authenticate, async (req, res) => {
  try {
    const assignments = await Assignment.find({
      assignedTo: req.userId,
      status: "pending",
      dueDate: { $gte: new Date() }
    })
      .populate("task", "name description frequency reminderTimes")
      .populate("group", "name")
      .sort({ dueDate: 1 });

    res.json(assignments);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all pending assignments for user's groups (family view)
router.get("/all-group-assignments", authenticate, async (req, res) => {
  try {
    // Get all groups user is a member of
    const groups = await Group.find({
      "members.user": req.userId
    });

    const groupIds = groups.map(g => g._id);

    // Get all pending assignments for these groups
    const assignments = await Assignment.find({
      group: { $in: groupIds },
      status: "pending",
      dueDate: { $gte: new Date() }
    })
      .populate("task", "name description frequency reminderTimes")
      .populate("group", "name")
      .populate("assignedTo", "name email")
      .sort({ dueDate: 1 });

    res.json(assignments);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all assignments for a group
router.get("/assignments/group/:groupId", authenticate, async (req, res) => {
  try {
    const assignments = await Assignment.find({
      group: req.params.groupId
    })
      .populate("task", "name description")
      .populate("assignedTo", "name email")
      .populate("completedBy", "name")
      .sort({ dueDate: -1 })
      .limit(50);

    res.json(assignments);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark assignment as completed
router.put("/assignments/:id/complete", authenticate, async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    // Check if user is the assignee or in the same group
    const group = await Group.findById(assignment.group);
    const isMember = group.members.some(
      m => m.user.toString() === req.userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (assignment.status !== "pending") {
      return res.status(400).json({ error: "Assignment already processed" });
    }

    // Update assignment
    assignment.status = "completed";
    assignment.completedAt = new Date();
    assignment.completedBy = req.userId;
    assignment.notes = req.body.notes || "";
    await assignment.save();

    // Update score (+10 for completion)
    await updateMemberScore(Group, assignment.group, assignment.assignedTo, 10);

    // Get the task and create next assignment
    const task = await Task.findById(assignment.task).populate("group", "name");
    const completedBy = await User.findById(req.userId);
    
    if (task && task.isActive) {
      // Move to next person in rotation
      task.currentAssigneeIndex = (task.currentAssigneeIndex + 1) % task.rotationOrder.length;
      await task.save();

      const nextAssignee = task.rotationOrder[task.currentAssigneeIndex];
      const nextDueDate = calculateNextDueDate(task.frequency, task.customDays);

      const nextAssignment = new Assignment({
        task: task._id,
        group: assignment.group,
        assignedTo: nextAssignee,
        dueDate: nextDueDate
      });

      await nextAssignment.save();

      // Send notifications
      await notifyGroupMembers(
        assignment.group,
        req.userId,
        task.name,
        `✅ ${completedBy.name} completed the task "${task.name}"`
      );

      await notifyNewAssignment(
        assignment.group,
        nextAssignee,
        task.name,
        nextDueDate
      );
    }

    res.json({ message: "Task completed successfully", assignment });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark task as inactive (delete)
router.delete("/:id", authenticate, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    
    if (!task) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Check if user is admin or creator
    const group = await Group.findById(task.group);
    const isAdmin = group.admin.toString() === req.userId.toString();
    const isCreator = task.createdBy.toString() === req.userId.toString();

    if (!isAdmin && !isCreator) {
      return res.status(403).json({ error: "Only admin or task creator can delete" });
    }

    task.isActive = false;
    await task.save();

    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
