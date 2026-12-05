export default function Leaderboard({ rows }) {
  return (
    <aside className="board">
      <h2>Top runners</h2>
      {rows.length === 0 ? (
        <p className="empty">No scores yet. Sign in and set the first one.</p>
      ) : (
        <ol>
          {rows.map((r, i) => (
            <li key={`${r.username}-${i}`}>
              <span className="rank">{i + 1}</span>
              <span>{r.username}</span>
              <span className="score">{r.highScore}</span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
