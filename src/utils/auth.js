const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

// Store username in localStorage
export const setUsername = (username) => {
  localStorage.setItem("username", username);
};

// Get username from localStorage
export const getUsername = () => {
  return localStorage.getItem("username");
};

// Remove username from localStorage
export const removeUsername = () => {
  localStorage.removeItem("username");
};

// Check if user is authenticated (has username)
export const isAuthenticated = () => {
  return !!getUsername();
};

// Authenticate with username (Telegram username)
export const authenticateWithUsername = async (username) => {
  try {
    if (!username || username.trim() === "") {
      return { success: false, error: "Username is required" };
    }

    const response = await fetch(`${API_URL}/api/auth/username`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username }),
    });

    const data = await response.json();

    if (response.ok) {
      // Normalize username (remove @ if present)
      const normalizedUsername = username.trim().replace(/^@/, "");
      setUsername(normalizedUsername);
      return { success: true, user: { username: normalizedUsername } };
    } else {
      return { success: false, error: data.error };
    }
  } catch (error) {
    return { success: false, error: "Network error" };
  }
};

// Sign out
export const signOut = () => {
  removeUsername();
};

