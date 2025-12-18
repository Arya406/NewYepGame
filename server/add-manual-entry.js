import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  createdAt: { type: Date, default: Date.now },
});

// Score Schema
const scoreSchema = new mongoose.Schema({
  username: { type: String, required: true, index: true },
  score: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", userSchema);
const Score = mongoose.model("Score", scoreSchema);

async function addManualEntry() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("MongoDB connected successfully");

    const username = "xyz";
    const score = 100;

    // Normalize username
    const normalizedUsername = username.trim().replace(/^@/, "");

    // Ensure user exists
    let user = await User.findOne({ username: normalizedUsername });
    if (!user) {
      user = new User({
        username: normalizedUsername,
      });
      await user.save();
      console.log(`✓ User "${normalizedUsername}" created`);
    } else {
      console.log(`✓ User "${normalizedUsername}" already exists`);
    }

    // Add score entry
    const newScore = new Score({
      username: normalizedUsername,
      score,
    });

    await newScore.save();
    console.log(`✓ Score entry added: ${normalizedUsername} - ${score} points`);
    console.log(`✓ Entry created at: ${newScore.createdAt}`);

    // Check leaderboard position
    const allScores = await Score.aggregate([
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
    ]);

    const userRank = allScores.findIndex((entry) => entry.username === normalizedUsername) + 1;
    const totalUsers = allScores.length;

    console.log(`\n📊 Leaderboard Status:`);
    console.log(`   Rank: #${userRank} out of ${totalUsers} users`);
    console.log(`   Score: ${score} points`);
    
    if (userRank <= 5) {
      console.log(`   ✓ This entry is in the TOP 5!`);
    } else {
      console.log(`   ℹ This entry is outside the top 5`);
    }

    console.log(`\n✅ Manual entry added successfully!`);
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

addManualEntry();

