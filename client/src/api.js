// Same-origin requests: the browser attaches the httpOnly auth cookie automatically.
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

const post = (path, body) => request(path, { method: "POST", body: JSON.stringify(body ?? {}) });

export const getLeaderboard = () => request("/leaderboard");
export const getMe = () => request("/me");
export const register = (data) => post("/auth/register", data);
export const login = (data) => post("/auth/login", data);
export const logout = () => post("/auth/logout");
export const postScore = (score) => post("/scores", { score });
