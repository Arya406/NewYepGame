import k from "../kaplayCtx";
import { signOut } from "../utils/auth";
import { submitScore, getLeaderboard, getUserRank } from "../utils/leaderboard";

export default async function gameover(citySfx) {
  citySfx.paused = true;
  let bestScore = k.getData("best-score");
  const currentScore = k.getData("current-score");

  if (bestScore < currentScore) {
    k.setData("best-score", currentScore);
    bestScore = currentScore;
  }

  // Submit score to server
  await submitScore(currentScore);

  // Game Over Title
  k.add([
    k.text("GAME OVER", { font: "mania", size: 96 }),
    k.anchor("center"),
    k.pos(k.center().x, 100),
  ]);

  // Score Display Section
  const scoreSection = k.add([
    k.rect(600, 120, { radius: 4 }),
    k.color(0, 0, 0),
    k.anchor("center"),
    k.outline(4, k.Color.fromArray([255, 255, 255])),
    k.pos(k.center().x, 220),
  ]);

  scoreSection.add([
    k.text(`CURRENT SCORE: ${currentScore}`, {
      font: "mania",
      size: 40,
    }),
    k.anchor("center"),
    k.pos(0, -25),
  ]);

  scoreSection.add([
    k.text(`BEST SCORE: ${bestScore}`, {
      font: "mania",
      size: 40,
    }),
    k.anchor("center"),
    k.pos(0, 25),
  ]);

  // Leaderboard Section
  const leaderboardContainer = k.add([
    k.rect(900, 650, { radius: 4 }),
    k.color(0, 0, 0),
    k.anchor("center"),
    k.outline(4, k.Color.fromArray([255, 255, 255])),
    k.pos(k.center().x, 700),
  ]);

  leaderboardContainer.add([
    k.text("LEADERBOARD", { font: "mania", size: 48 }),
    k.anchor("center"),
    k.pos(0, -280),
  ]);

  // Loading text
  const loadingText = leaderboardContainer.add([
    k.text("Loading...", { font: "mania", size: 32 }),
    k.anchor("center"),
    k.pos(0, 0),
  ]);

  // Fetch leaderboard data
  const [leaderboardResult, userRankResult] = await Promise.all([
    getLeaderboard(),
    getUserRank(),
  ]);

  k.destroy(loadingText);

  // Display Top 5 Leaderboard
  const top5YStart = -200;
  const entryHeight = 60;
  const entrySpacing = 70;

  // Check if user is in top 5
  let userInTop5 = false;
  if (userRankResult.success && userRankResult.rank !== null) {
    userInTop5 = userRankResult.rank <= 5;
  }

  if (leaderboardResult.success && leaderboardResult.leaderboard.length > 0) {
    leaderboardResult.leaderboard.forEach((entry, index) => {
      const yPos = top5YStart + index * entrySpacing;
      const isTop3 = index < 3;
      const isUserEntry = userRankResult.success && 
                         userRankResult.rank === entry.rank &&
                         userRankResult.username === entry.username;

      // Entry background - highlight if it's the user's entry
      const entryBg = leaderboardContainer.add([
        k.rect(750, entryHeight, { radius: 4 }),
        k.color(
          isUserEntry ? 20 : isTop3 ? 30 : 0,
          isUserEntry ? 50 : isTop3 ? 30 : 0,
          isUserEntry ? 20 : isTop3 ? 30 : 0
        ),
        k.anchor("center"),
        k.outline(isUserEntry ? 3 : 2, k.Color.fromArray(isUserEntry ? [0, 255, 0] : [255, 255, 255])),
        k.pos(0, yPos),
      ]);

      // Rank
      entryBg.add([
        k.text(`#${entry.rank}`, { font: "mania", size: isTop3 ? 36 : 28 }),
        k.anchor("center"),
        k.pos(-300, 0),
        k.color(255, 215, 0), // Gold color for ranks
      ]);

      // Username
      const displayUsername = entry.username.length > 15 
        ? entry.username.substring(0, 15) + "..." 
        : entry.username;
      entryBg.add([
        k.text(isUserEntry ? displayUsername + " (YOU)" : displayUsername, {
          font: "mania",
          size: isTop3 ? 32 : 24,
        }),
        k.anchor("center"),
        k.pos(0, 0),
        k.color(255, 255, 255),
      ]);

      // Score
      entryBg.add([
        k.text(`${entry.score}`, { font: "mania", size: isTop3 ? 36 : 28 }),
        k.anchor("center"),
        k.pos(300, 0),
        k.color(0, 255, 0), // Green for scores
      ]);
    });
  } else {
    leaderboardContainer.add([
      k.text("No scores yet!", { font: "mania", size: 32 }),
      k.anchor("center"),
      k.pos(0, top5YStart),
      k.color(150, 150, 150),
    ]);
  }

  // User's Rank Section (below top 5) - only show if user is NOT in top 5
  if (userRankResult.success && userRankResult.rank !== null && !userInTop5) {
    const userRankY = top5YStart + 5 * entrySpacing + 50;

    // Separator line
    leaderboardContainer.add([
      k.rect(750, 3, { radius: 1 }),
      k.color(100, 100, 100),
      k.anchor("center"),
      k.pos(0, userRankY - 20),
    ]);

    // User's rank entry
    const userEntryBg = leaderboardContainer.add([
      k.rect(750, entryHeight, { radius: 4 }),
      k.color(20, 50, 20), // Slightly green tint for user's entry
      k.anchor("center"),
      k.outline(3, k.Color.fromArray([0, 255, 0])), // Green outline
      k.pos(0, userRankY + 30),
    ]);

    userEntryBg.add([
      k.text(`#${userRankResult.rank}`, { font: "mania", size: 32 }),
      k.anchor("center"),
      k.pos(-300, 0),
      k.color(0, 255, 0),
    ]);

    userEntryBg.add([
      k.text(
        (userRankResult.username.length > 15
          ? userRankResult.username.substring(0, 15) + "..."
          : userRankResult.username) + " (YOU)",
        { font: "mania", size: 28 }
      ),
      k.anchor("center"),
      k.pos(0, 0),
      k.color(255, 255, 255),
    ]);

    userEntryBg.add([
      k.text(`${userRankResult.score}`, { font: "mania", size: 32 }),
      k.anchor("center"),
      k.pos(300, 0),
      k.color(0, 255, 0),
    ]);
  }

  // Logout button
  const logoutButton = k.add([
    k.rect(200, 50, { radius: 4 }),
    k.color(150, 0, 0),
    k.area(),
    k.anchor("center"),
    k.pos(k.width() - 150, 50),
    k.outline(2, k.Color.fromArray([255, 255, 255])),
  ]);

  logoutButton.add([
    k.text("LOGOUT", { font: "mania", size: 20 }),
    k.anchor("center"),
    k.color(255, 255, 255),
  ]);

  logoutButton.onClick(() => {
    signOut();
    k.go("auth");
  });

  // Play Again prompt
  k.wait(1, () => {
    k.add([
      k.text("Press Space/Click/Touch to Play Again", {
        font: "mania",
        size: 40,
      }),
      k.anchor("center"),
      // Place prompt a bit lower so it's more visually centered between scores and leaderboard
      k.pos(k.center().x, 330),
    ]);
    k.onButtonPress("jump", () => k.go("game"));
  });
}
