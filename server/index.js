import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
};

connectDB();

// User Schema - simplified to only username
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);

// Score Schema
const scoreSchema = new mongoose.Schema({
  username: { type: String, required: true, index: true },
  score: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

// Index for efficient leaderboard queries
scoreSchema.index({ score: -1, createdAt: -1 });
scoreSchema.index({ username: 1 });

const Score = mongoose.model("Score", scoreSchema);

// Routes

// Username-based authentication (Telegram username)
app.post("/api/auth/username", async (req, res) => {
  try {
    const { username } = req.body;

    if (!username || username.trim() === "") {
      return res.status(400).json({ error: "Username is required" });
    }

    // Normalize username (remove @ if present, trim whitespace)
    const normalizedUsername = username.trim().replace(/^@/, "");

    if (normalizedUsername.length === 0) {
      return res.status(400).json({ error: "Username cannot be empty" });
    }

    // Find or create user
    let user = await User.findOne({ username: normalizedUsername });

    if (!user) {
      // Create new user with this username
      user = new User({
        username: normalizedUsername,
      });
      await user.save();
    }

    res.json({
      message: "Authentication successful",
      user: {
        username: user.username,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      // Duplicate key error (username already exists)
      return res.status(400).json({ error: "Username already exists" });
    }
    console.error("Username auth error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Score Routes

// Submit Score
app.post("/api/scores/submit", async (req, res) => {
  try {
    const { score, username } = req.body;

    if (typeof score !== "number" || score < 0) {
      return res.status(400).json({ error: "Valid score is required" });
    }

    if (!username || username.trim() === "") {
      return res.status(400).json({ error: "Username is required" });
    }

    // Normalize username
    const normalizedUsername = username.trim().replace(/^@/, "");

    // Verify user exists
    const user = await User.findOne({ username: normalizedUsername });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get user's current best score
    const bestScore = await Score.findOne({ username: normalizedUsername })
      .sort({ score: -1 })
      .limit(1);

    // Only save if this is a new best score or if user has no scores yet
    if (!bestScore || score > bestScore.score) {
      const newScore = new Score({
        username: normalizedUsername,
        score,
      });

      await newScore.save();
      res.json({
        message: "Score submitted successfully",
        isNewBest: true,
        score,
      });
    } else {
      res.json({
        message: "Score submitted (not a new best)",
        isNewBest: false,
        bestScore: bestScore.score,
      });
    }
  } catch (error) {
    console.error("Submit score error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Get Top 5 Leaderboard
app.get("/api/scores/leaderboard", async (req, res) => {
  try {
    // Get top 5 unique users by their best scores
    const topScores = await Score.aggregate([
      {
        $sort: { score: -1, createdAt: -1 },
      },
      {
        $group: {
          _id: "$username",
          score: { $first: "$score" },
          username: { $first: "$username" },
          createdAt: { $first: "$createdAt" },
        },
      },
      {
        $sort: { score: -1 },
      },
      {
        $limit: 5,
      },
    ]);

    // Add rank to each entry
    const leaderboard = topScores.map((entry, index) => ({
      rank: index + 1,
      username: entry.username,
      score: entry.score,
    }));

    res.json({ leaderboard });
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Get User's Rank
app.get("/api/scores/user-rank", async (req, res) => {
  try {
    const { username } = req.query;

    if (!username || username.trim() === "") {
      return res.status(400).json({ error: "Username is required" });
    }

    // Normalize username
    const normalizedUsername = username.trim().replace(/^@/, "");

    // Get user's best score
    const userBestScore = await Score.findOne({ username: normalizedUsername })
      .sort({ score: -1 })
      .limit(1);

    if (!userBestScore) {
      return res.json({
        rank: null,
        score: 0,
        username: normalizedUsername,
        message: "No scores found",
      });
    }

    // Count how many users have a better score
    const usersWithBetterScore = await Score.aggregate([
      {
        $group: {
          _id: "$username",
          bestScore: { $max: "$score" },
        },
      },
      {
        $match: {
          bestScore: { $gt: userBestScore.score },
        },
      },
      {
        $count: "count",
      },
    ]);

    const rank = (usersWithBetterScore[0]?.count || 0) + 1;

    res.json({
      rank,
      score: userBestScore.score,
      username: normalizedUsername,
    });
  } catch (error) {
    console.error("User rank error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Admin route to manually add score entry (for testing/manual entry)
app.post("/api/admin/add-score", async (req, res) => {
  try {
    const { username, score } = req.body;

    if (!username || username.trim() === "") {
      return res.status(400).json({ error: "Username is required" });
    }

    if (typeof score !== "number" || score < 0) {
      return res.status(400).json({ error: "Valid score is required" });
    }

    // Normalize username
    const normalizedUsername = username.trim().replace(/^@/, "");

    // Ensure user exists
    let user = await User.findOne({ username: normalizedUsername });
    if (!user) {
      user = new User({
        username: normalizedUsername,
      });
      await user.save();
    }

    // Add score entry
    const newScore = new Score({
      username: normalizedUsername,
      score,
    });

    await newScore.save();

    res.json({
      message: "Score added successfully",
      score: {
        username: normalizedUsername,
        score,
        createdAt: newScore.createdAt,
      },
    });
  } catch (error) {
    console.error("Add score error:", error);
    res.status(500).json({ error: "Server error" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

