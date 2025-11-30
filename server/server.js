import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import groupRoutes from "./routes/groups.js";
import taskRoutes from "./routes/tasks.js";
import Assignment from "./models/Assignment.js";
import Task from "./models/Task.js";
import Group from "./models/Group.js";
import { updateMemberScore, calculateNextDueDate } from "./utils/helpers.js";
import { notifyMissedTask, notifyNewAssignment } from "./utils/notifications.js";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// ------------------- MongoDB Connection --------------------
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected Successfully 🚀"))
.catch((err) => console.log("❌ MongoDB Connection Error:", err));

// ------------------- API Routes --------------------

// Default route
app.get("/", (req, res) => {
  res.send("🚀 CycleMate - Smart Routine Rotation & Accountability App");
});

// Auth routes
app.use("/api/auth", authRoutes);

// Group routes
app.use("/api/groups", groupRoutes);

// Task routes
app.use("/api/tasks", taskRoutes);

// ------------------- Background Job: Check Missed Tasks --------------------
// This runs every hour to check for missed tasks
setInterval(async () => {
  try {
    const now = new Date();
    
    // Find all pending assignments that are past due
    const missedAssignments = await Assignment.find({
      status: "pending",
      dueDate: { $lt: now }
    });

    for (const assignment of missedAssignments) {
      // Mark as missed
      assignment.status = "missed";
      await assignment.save();

      // Deduct score (-5 for missing)
      await updateMemberScore(Group, assignment.group, assignment.assignedTo, -5);

      // Send notification about missed task
      const task = await Task.findById(assignment.task);
      if (task) {
        await notifyMissedTask(assignment.group, assignment.assignedTo, task.name);
      }

      // Get the task and create next assignment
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

        // Notify next assignee
        await notifyNewAssignment(assignment.group, nextAssignee, task.name, nextDueDate);
      }
    }

    if (missedAssignments.length > 0) {
      console.log(`✅ Processed ${missedAssignments.length} missed tasks`);
    }
  } catch (error) {
    console.error("Error checking missed tasks:", error);
  }
}, 60 * 60 * 1000); // Run every hour

// ------------------- Start Server --------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
