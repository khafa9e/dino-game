import { useEffect, useRef } from "react";

const W = 800;
const H = 240;
const GROUND = 205;
const DINO_X = 40;
const GRAVITY = 0.6;
const JUMP_V = 10.5;
const START_SPEED = 6;
const MAX_SPEED = 13;
const ACCEL = 0.002;
const INK = "#535353";
const PAPER = "#f7f7f7";
const STAND = { w: 44, h: 48 };
const DUCK = { w: 64, h: 28 };

const pad = (n) => String(n).padStart(5, "0");

// Sprites are lists of [x, y, w, h] rectangles, drawn at 2px per unit.
const RUN_BODY = [[12, 0, 10, 8], [14, 8, 8, 2], [10, 8, 6, 4], [4, 10, 12, 8], [0, 9, 4, 3], [2, 12, 3, 3], [16, 13, 4, 2]];
const DUCK_BODY = [[22, 0, 10, 7], [24, 7, 8, 2], [4, 3, 20, 8], [0, 2, 4, 3], [1, 5, 3, 3]];
const legDown = (x) => [[x, 18, 3, 6], [x, 22, 5, 2]];
const legUp = (x) => [[x, 18, 3, 3]];

function dinoRects(duck, frame) {
  if (duck) {
    const [a, b] = frame === 0 ? [3, 1] : frame === 1 ? [1, 3] : [3, 3];
    return [...DUCK_BODY, [7, 11, 3, a], [16, 11, 3, b]];
  }
  const left = frame === 1 ? legUp(6) : legDown(6);
  const right = frame === 0 ? legUp(11) : legDown(11);
  return [...RUN_BODY, ...left, ...right];
}

function fill(ctx, rects, x, y) {
  for (const [rx, ry, rw, rh] of rects) ctx.fillRect(x + rx * 2, y + ry * 2, rw * 2, rh * 2);
}

function drawCactus(ctx, x, y, w, h) {
  const t = Math.max(6, Math.round(w * 0.36));
  const a = Math.max(4, Math.round(t * 0.6));
  const tx = x + Math.round((w - t) / 2);
  ctx.fillRect(tx, y, t, h);
  const ly = y + Math.round(h * 0.42);
  const lu = Math.round(h * 0.2);
  ctx.fillRect(x, ly, tx - x + 1, a);
  ctx.fillRect(x, ly - lu, a, lu + a);
  const ry = y + Math.round(h * 0.55);
  const ru = Math.round(h * 0.25);
  ctx.fillRect(tx + t - 1, ry, x + w - (tx + t) + 1, a);
  ctx.fillRect(x + w - a, ry - ru, a, ru + a);
}

function drawBird(ctx, x, y, flap) {
  ctx.fillRect(x, y + 12, 10, 3);
  ctx.fillRect(x + 8, y + 10, 26, 8);
  ctx.fillRect(x + 30, y + 8, 10, 6);
  ctx.fillRect(x + 40, y + 10, 6, 3);
  if (flap) ctx.fillRect(x + 14, y, 8, 11);
  else ctx.fillRect(x + 14, y + 17, 8, 11);
}

export default function DinoGame({ best = 0, onGameOver }) {
  const canvasRef = useRef(null);
  const bestRef = useRef(best);
  const callbackRef = useRef(onGameOver);

  useEffect(() => {
    bestRef.current = Math.max(bestRef.current, best);
  }, [best]);
  useEffect(() => {
    callbackRef.current = onGameOver;
  }, [onGameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const fresh = () => ({
      lift: 0, vy: 0, speed: START_SPEED, dist: 0, score: 0, tick: 0, flash: 0, groundX: 0, nextGap: 0,
      obstacles: [], clouds: [{ x: 600, y: 50 }, { x: 250, y: 80 }],
    });
    let g = fresh();
    let phase = "idle"; // idle | running | over
    let ducking = false;
    let overAt = 0;
    let last = 0;
    let raf = 0;

    function press() {
      if (phase === "over") {
        if (performance.now() - overAt < 400) return; // stop accidental instant restarts
        g = fresh();
        phase = "running";
        return;
      }
      phase = "running";
      if (g.lift === 0) g.vy = JUMP_V;
    }

    function spawn() {
      if (g.score >= 200 && Math.random() < 0.25) {
        const top = GROUND - [95, 62, 38][Math.floor(Math.random() * 3)];
        g.obstacles.push({ type: "bird", x: W, y: top, w: 46, h: 28 });
      } else {
        const large = Math.random() < 0.5;
        const unit = large ? { w: 25, h: 50 } : { w: 17, h: 35 };
        const n = 1 + Math.floor(Math.random() * (large ? 2 : 3));
        g.obstacles.push({ type: "cactus", x: W, y: GROUND - unit.h, w: unit.w * n, h: unit.h, unit: unit.w, n });
      }
      // gap grows with speed so every obstacle stays jumpable
      g.nextGap = g.speed * 40 + 60 + Math.random() * 240;
    }

    function hit() {
      const duck = ducking && g.lift === 0;
      const s = duck ? DUCK : STAND;
      const d = { x: DINO_X + 6, y: GROUND - s.h - g.lift + 4, w: s.w - 12, h: s.h - 8 };
      return g.obstacles.some((o) => {
        const b = o.type === "bird"
          ? { x: o.x + 4, y: o.y + 8, w: o.w - 10, h: 14 }
          : { x: o.x + 3, y: o.y + 3, w: o.w - 6, h: o.h - 3 };
        return d.x < b.x + b.w && d.x + d.w > b.x && d.y < b.y + b.h && d.y + d.h > b.y;
      });
    }

    function update(dt) {
      g.tick += dt;
      g.speed = Math.min(MAX_SPEED, g.speed + ACCEL * dt);
      g.dist += g.speed * dt;
      const score = Math.floor(g.dist * 0.025);
      if (Math.floor(score / 100) > Math.floor(g.score / 100)) g.flash = performance.now() + 700;
      g.score = score;

      if (g.lift > 0 || g.vy > 0) {
        g.vy -= (ducking && g.lift > 0 ? GRAVITY * 3 : GRAVITY) * dt; // holding down fast-falls
        g.lift += g.vy * dt;
        if (g.lift <= 0) { g.lift = 0; g.vy = 0; }
      }

      g.groundX = (g.groundX + g.speed * dt) % 120;
      g.clouds.forEach((c) => { c.x -= g.speed * 0.2 * dt; });
      g.clouds = g.clouds.filter((c) => c.x > -60);
      if (g.clouds.length < 3 && Math.random() < 0.01 * dt) g.clouds.push({ x: W + 20, y: 30 + Math.random() * 70 });

      g.obstacles.forEach((o) => { o.x -= g.speed * dt; });
      g.obstacles = g.obstacles.filter((o) => o.x + o.w > -10);
      const tail = g.obstacles[g.obstacles.length - 1];
      if (!tail || tail.x + tail.w < W - g.nextGap) spawn();

      if (hit()) {
        phase = "over";
        overAt = performance.now();
        bestRef.current = Math.max(bestRef.current, g.score);
        if (g.score > 0) callbackRef.current?.(g.score);
      }
    }

    function draw(now) {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#d4d4d4";
      g.clouds.forEach((c) => { ctx.fillRect(c.x, c.y, 46, 8); ctx.fillRect(c.x + 10, c.y - 6, 26, 6); });

      ctx.fillStyle = INK;
      ctx.fillRect(0, GROUND, W, 2);
      for (let x = -g.groundX; x < W; x += 120) {
        ctx.fillRect(x + 30, GROUND + 8, 12, 2);
        ctx.fillRect(x + 80, GROUND + 14, 4, 2);
        ctx.fillRect(x + 105, GROUND + 6, 8, 2);
      }

      g.obstacles.forEach((o) => {
        if (o.type === "bird") drawBird(ctx, o.x, o.y, Math.floor(g.tick / 8) % 2 === 0);
        else for (let i = 0; i < o.n; i++) drawCactus(ctx, o.x + i * o.unit, o.y, o.unit - 2, o.h);
      });

      const duck = ducking && g.lift === 0;
      const frame = phase === "running" && g.lift === 0 ? Math.floor(g.tick / 5) % 2 : -1;
      const dy = GROUND - (duck ? DUCK.h : STAND.h) - g.lift;
      fill(ctx, dinoRects(duck, frame), DINO_X, dy);
      ctx.fillStyle = PAPER;
      fill(ctx, [duck ? [27, 1, 2, 2] : [17, 1, 2, 2]], DINO_X, dy);

      ctx.font = '12px "Press Start 2P", monospace';
      ctx.textAlign = "right";
      const hi = Math.max(bestRef.current, g.score);
      const flashing = now < g.flash && Math.floor((g.flash - now) / 120) % 2 === 0;
      if (!flashing) { ctx.fillStyle = INK; ctx.fillText(pad(g.score), W - 16, 28); }
      ctx.fillStyle = "#757575";
      ctx.fillText(`HI ${pad(hi)}`, W - 92, 28);

      ctx.textAlign = "center";
      ctx.fillStyle = INK;
      if (phase === "idle") {
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.fillText("Press space or tap to start", W / 2, 100);
      } else if (phase === "over") {
        ctx.font = '16px "Press Start 2P", monospace';
        ctx.fillText("Game over", W / 2, 90);
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.fillText("Press space or tap to play again", W / 2, 122);
      }
    }

    function loop(ts) {
      const dt = Math.min((ts - (last || ts)) / 16.667, 3); // frame-rate independent
      last = ts;
      if (phase === "running") update(dt);
      draw(ts);
      canvas.classList.toggle("night", Math.floor(g.score / 700) % 2 === 1);
      raf = requestAnimationFrame(loop);
    }

    const onKeyDown = (e) => {
      if (e.target instanceof Element && e.target.closest("input, textarea, select, button, dialog")) return;
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (!e.repeat) press();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        ducking = true;
      }
    };
    const onKeyUp = (e) => { if (e.code === "ArrowDown") ducking = false; };
    const onPointerDown = (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      if (phase === "running" && (e.clientY - rect.top) / rect.height > 0.6) ducking = true;
      else press();
    };
    const onPointerUp = () => { ducking = false; };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, []);

  return <canvas ref={canvasRef} className="dino-canvas" role="img" aria-label="Dino runner game. Press space to jump." />;
}
