const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
import { getUsername } from "./auth";

// Submit score to server
export const submitScore = async (score) => {
  const username = getUsername();
  if (!username) {
    return { success: false, error: "Not authenticated" };
  }

  try {
    const response = await fetch(`${API_URL}/api/scores/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ score, username }),
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, data };
    } else {
      return { success: false, error: data.error || "Failed to submit score" };
    }
  } catch (error) {
    console.error("Submit score error:", error);
    return { success: false, error: "Network error" };
  }
};

// Get top 5 leaderboard
export const getLeaderboard = async () => {
  try {
    const response = await fetch(`${API_URL}/api/scores/leaderboard`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, leaderboard: data.leaderboard || [] };
    } else {
      return { success: false, error: data.error || "Failed to fetch leaderboard" };
    }
  } catch (error) {
    console.error("Leaderboard error:", error);
    return { success: false, error: "Network error", leaderboard: [] };
  }
};

// Get user's rank
export const getUserRank = async () => {
  const username = getUsername();
  if (!username) {
    return { success: false, error: "Not authenticated" };
  }

  try {
    const response = await fetch(`${API_URL}/api/scores/user-rank?username=${encodeURIComponent(username)}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, rank: data.rank, score: data.score, username: data.username };
    } else {
      return { success: false, error: data.error || "Failed to fetch user rank" };
    }
  } catch (error) {
    console.error("User rank error:", error);
    return { success: false, error: "Network error" };
  }
};

