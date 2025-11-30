import express from "express";
import Group from "../models/Group.js";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { generateInviteCode } from "../utils/helpers.js";

const router = express.Router();

// Create a new group
router.post("/", authenticate, async (req, res) => {
  try {
    const { name, description } = req.body;

    // Generate unique invite code
    let inviteCode;
    let isUnique = false;
    
    while (!isUnique) {
      inviteCode = generateInviteCode();
      const existing = await Group.findOne({ inviteCode });
      if (!existing) isUnique = true;
    }

    // Create group
    const group = new Group({
      name,
      description,
      admin: req.userId,
      members: [{
        user: req.userId,
        score: 0,
        completedTasks: 0,
        missedTasks: 0
      }],
      inviteCode
    });

    await group.save();

    // Add group to user's groups
    await User.findByIdAndUpdate(req.userId, {
      $push: { groups: group._id }
    });

    await group.populate("admin", "name email");
    await group.populate("members.user", "name email");

    res.status(201).json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all groups for current user
router.get("/", authenticate, async (req, res) => {
  try {
    const groups = await Group.find({
      "members.user": req.userId
    })
      .populate("admin", "name email")
      .populate("members.user", "name email");

    res.json(groups);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get single group by ID
router.get("/:id", authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate("admin", "name email")
      .populate("members.user", "name email");

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is a member
    const isMember = group.members.some(
      m => m.user._id.toString() === req.userId.toString()
    );

    if (!isMember) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Join group with invite code
router.post("/join", authenticate, async (req, res) => {
  try {
    const { inviteCode } = req.body;

    const group = await Group.findOne({ inviteCode });
    if (!group) {
      return res.status(404).json({ error: "Invalid invite code" });
    }

    // Check if already a member
    const isMember = group.members.some(
      m => m.user.toString() === req.userId.toString()
    );

    if (isMember) {
      return res.status(400).json({ error: "Already a member of this group" });
    }

    // Add user to group
    group.members.push({
      user: req.userId,
      score: 0,
      completedTasks: 0,
      missedTasks: 0
    });

    await group.save();

    // Add group to user's groups
    await User.findByIdAndUpdate(req.userId, {
      $push: { groups: group._id }
    });

    await group.populate("admin", "name email");
    await group.populate("members.user", "name email");

    res.json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add family member (no registration required)
router.post("/:id/add-member", authenticate, async (req, res) => {
  try {
    const { name, email } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is admin
    if (group.admin.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: "Only admin can add members" });
    }

    // Create a placeholder user (guest member)
    const placeholderUser = new User({
      name,
      email: email || `${name.toLowerCase().replace(/\s+/g, '')}@placeholder.local`,
      password: Math.random().toString(36), // Random password (they can't login)
      isPlaceholder: true
    });

    await placeholderUser.save();

    // Add to group
    group.members.push({
      user: placeholderUser._id,
      score: 0,
      completedTasks: 0,
      missedTasks: 0
    });

    await group.save();

    await group.populate("admin", "name email");
    await group.populate("members.user", "name email");

    res.json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Remove member from group
router.delete("/:id/members/:memberId", authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Check if user is admin
    if (group.admin.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: "Only admin can remove members" });
    }

    // Can't remove admin
    if (req.params.memberId === group.admin.toString()) {
      return res.status(400).json({ error: "Cannot remove group admin" });
    }

    // Remove member
    group.members = group.members.filter(
      m => m.user.toString() !== req.params.memberId
    );

    await group.save();
    await group.populate("admin", "name email");
    await group.populate("members.user", "name email");

    res.json(group);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get group leaderboard
router.get("/:id/leaderboard", authenticate, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate("members.user", "name email");

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Sort members by score
    const leaderboard = group.members
      .map(m => ({
        user: m.user,
        score: m.score,
        completedTasks: m.completedTasks,
        missedTasks: m.missedTasks,
        joinedAt: m.joinedAt
      }))
      .sort((a, b) => b.score - a.score);

    res.json(leaderboard);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
