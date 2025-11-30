import express from "express";
import User from "../models/User.js";
import { generateToken } from "../middleware/auth.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

// Register new user
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    // Create new user
    const user = new User({ name, email, password });
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        score: user.score,
        completedTasks: user.completedTasks,
        missedTasks: user.missedTasks
      },
      token
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login user
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Generate token
    const token = generateToken(user._id);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        score: user.score,
        completedTasks: user.completedTasks,
        missedTasks: user.missedTasks
      },
      token
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get current user profile
router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate("groups", "name description");
    
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      score: user.score,
      completedTasks: user.completedTasks,
      missedTasks: user.missedTasks,
      groups: user.groups
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
