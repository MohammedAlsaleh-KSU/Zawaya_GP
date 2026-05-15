/** Lightweight confetti burst — no dependencies. */

const COLORS = ["#c4a574", "#d4b896", "#243d32", "#faf6ef", "#8a6f4a"];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * @param {number} [durationMs]
 */
export function fireConfetti(durationMs = 2200) {
  if (typeof document === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70;";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  const particles = Array.from({ length: 90 }, () => ({
    x: canvas.width * 0.5 + randomBetween(-40, 40),
    y: canvas.height * 0.42,
    vx: randomBetween(-6, 6),
    vy: randomBetween(-10, -4),
    w: randomBetween(6, 10),
    h: randomBetween(4, 8),
    rot: randomBetween(0, Math.PI * 2),
    vr: randomBetween(-0.2, 0.2),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    gravity: randomBetween(0.18, 0.28),
  }));

  const start = performance.now();

  function frame(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of particles) {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - elapsed / durationMs);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (elapsed < durationMs) {
      requestAnimationFrame(frame);
    } else {
      window.removeEventListener("resize", resize);
      canvas.remove();
    }
  }

  requestAnimationFrame(frame);
}
