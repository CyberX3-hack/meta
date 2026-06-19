/* ================= SHARED: NEON PALETTE FROM CSS VARIABLES ================= */
const rootStyle = getComputedStyle(document.documentElement);
const neonColors = [
  rootStyle.getPropertyValue('--neon-cyan').trim()    || '#00ffff',
  rootStyle.getPropertyValue('--neon-magenta').trim()  || '#ff00ff',
  rootStyle.getPropertyValue('--neon-yellow').trim()   || '#ffff00',
  rootStyle.getPropertyValue('--neon-orange').trim()   || '#ff6600'
];

/* ================= SPLASH SCREEN (RUN ONCE PER SESSION) ================= */
const splash = document.getElementById("splash");
const splashText = document.getElementById("splash-text");

if (splash && splashText && !sessionStorage.getItem("splashSeen")) {
  sessionStorage.setItem("splashSeen", "true");

  const text = "Zetech University";
  splashText.textContent = "";

  [...text].forEach((char, i) => {
    const span = document.createElement("span");
    span.textContent = char === " " ? "\u00A0" : char;
    span.style.opacity = "0";
    span.style.display = "inline-block";
    span.style.transform = "translateY(-50px)";
    span.style.transition = "all 0.5s ease";

    span.style.background =
      `linear-gradient(90deg,${neonColors[0]},${neonColors[1]},${neonColors[2]})`;
    span.style.webkitBackgroundClip = "text";
    span.style.webkitTextFillColor = "transparent";
    span.style.textShadow =
      `0 0 8px ${neonColors[0]}, 0 0 12px ${neonColors[1]}, 0 0 16px ${neonColors[2]}`;

    splashText.appendChild(span);

    setTimeout(() => {
      span.style.opacity = "1";
      span.style.transform = "translateY(0)";
    }, i * 100);
  });

  setTimeout(() => {
    splash.style.transition = "opacity 0.8s ease";
    splash.style.opacity = "0";
    setTimeout(() => splash.remove(), 800);
  }, 3000);

} else if (splash) {
  splash.remove();
}

/* ================= BACK BUTTON (NO RELOAD) ================= */
function goBack() {
  document.body.style.transition = "opacity 0.3s ease";
  document.body.style.opacity = "0";
  setTimeout(() => {
    if (history.length > 1) history.back();
    else window.location.href = "index.html";
  }, 300);
}

/* ================= BUBBLE BACKGROUND ================= */
const canvas = document.getElementById('bubble-canvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  let bubbles = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function createBubble() {
    return {
      x: Math.random() * canvas.width,
      y: canvas.height + 20,
      radius: 5 + Math.random() * 15,
      speed: 0.5 + Math.random() * 1.5,
      color: neonColors[Math.floor(Math.random() * neonColors.length)],
      alpha: 0.5 + Math.random() * 0.5
    };
  }

  for (let i = 0; i < 80; i++) bubbles.push(createBubble());

  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    const bigint = parseInt(hex, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `${r},${g},${b}`;
  }

  function animateBubbles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    bubbles.forEach((b, i) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${hexToRgb(b.color)}, ${b.alpha})`;
      ctx.fill();

      b.y -= b.speed;

      if (b.y + b.radius < 0) {
        bubbles[i] = createBubble();
      }
    });

    requestAnimationFrame(animateBubbles);
  }
  animateBubbles();

  document.addEventListener('mousemove', e => {
    const b = createBubble();
    b.x = e.clientX;
    b.y = e.clientY;
    bubbles.push(b);
  });
}
