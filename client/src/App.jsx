import { useCallback, useEffect, useState } from "react";
import DinoGame from "./DinoGame.jsx";
import Leaderboard from "./Leaderboard.jsx";
import AuthDialog from "./AuthDialog.jsx";
import { useAuth } from "./AuthContext.jsx";
import { getLeaderboard, postScore } from "./api.js";

export default function App() {
  const { user, loading, logout, patchUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [notice, setNotice] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const signedIn = Boolean(user);

  const refreshBoard = useCallback(() => {
    getLeaderboard().then(setRows).catch(() => {});
  }, []);

  useEffect(refreshBoard, [refreshBoard]);
  useEffect(() => {
    if (signedIn) setNotice("");
  }, [signedIn]);

  const handleGameOver = useCallback(
    async (score) => {
      if (!signedIn) return setNotice("Sign in to save your scores and join the leaderboard.");
      try {
        const res = await postScore(score);
        patchUser({ highScore: res.highScore, gamesPlayed: res.gamesPlayed });
        setNotice(res.isNewHighScore ? `New personal best: ${res.highScore}` : "");
        refreshBoard();
      } catch (e) {
        setNotice(e.message);
      }
    },
    [signedIn, patchUser, refreshBoard]
  );

  return (
    <div className="app">
      <header className="bar">
        <h1>Dino Run</h1>
        {!loading &&
          (user ? (
            <div className="who">
              <span>{user.username}</span>
              <button className="btn" onClick={logout}>Sign out</button>
            </div>
          ) : (
            <button className="btn" onClick={() => setAuthOpen(true)}>Sign in</button>
          ))}
      </header>

      <main className="layout">
        <section>
          <DinoGame best={user?.highScore ?? 0} onGameOver={handleGameOver} />
          <p className="controls">Space or ↑ to jump, ↓ to duck. On touch: tap to jump, hold the lower part of the game to duck.</p>
          <p className="notice" role="status">{notice}</p>
        </section>
        <Leaderboard rows={rows} />
      </main>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
