/* ================= SPLASH SCREEN (RUN ONCE PER SESSION) ================= */
const splash = document.getElementById("splash");
const splashText = document.getElementById("splash-text");

if (splash && splashText && !sessionStorage.getItem("splashSeen")) {
  sessionStorage.setItem("splashSeen", "true");

  const text = "Zetech University"; // Splash text
  splashText.textContent = ""; // Clear existing text

  // Create each letter as a span
  [...text].forEach((char, i) => {
    const span = document.createElement("span");
    span.textContent = char === " " ? "\u00A0" : char;
    span.style.opacity = "0";
    span.style.display = "inline-block";
    span.style.transform = "translateY(-50px)";
    span.style.transition = "all 0.5s ease";

    // Gradient glow effect
    span.style.background = "linear-gradient(90deg,#00ffff,#ff00ff,#ffff00)";
    span.style.webkitBackgroundClip = "text";
    span.style.webkitTextFillColor = "transparent";
    span.style.textShadow = "0 0 8px #00ffff, 0 0 12px #ff00ff, 0 0 16px #ffff00";

    splashText.appendChild(span);

    // Animate letters one by one
    setTimeout(() => {
      span.style.opacity = "1";
      span.style.transform = "translateY(0)";
    }, i * 100);
  });

  // Fade out splash after 3 seconds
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

  if (!ctx) {
    console.error('Failed to get 2D rendering context from bubble-canvas.');
  } else {
    const MAX_BUBBLES = 200;
    let bubbles = [];

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Use bright neon colors
    const neonColors = ['#00ffff', '#ff00ff', '#ffff00', '#ff6600'];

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

    // Convert hex color to rgb for transparency
    function hexToRgb(hex) {
      if (typeof hex !== 'string') {
        console.warn('hexToRgb: expected a string, got', typeof hex);
        return '0,0,0';
      }
      hex = hex.replace('#', '');
      if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
        console.warn('hexToRgb: invalid hex color "' + hex + '"');
        return '0,0,0';
      }
      const bigint = parseInt(hex, 16);
      const r = (bigint >> 16) & 255;
      const g = (bigint >> 8) & 255;
      const b = bigint & 255;
      return `${r},${g},${b}`;
    }

    // Generate initial bubbles
    for (let i = 0; i < 80; i++) bubbles.push(createBubble());

    function animateBubbles() {
      try {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        bubbles.forEach((b, i) => {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${hexToRgb(b.color)}, ${b.alpha})`;
          ctx.fill();

          b.y -= b.speed;

          // Reset bubble if it goes off-screen
          if (b.y + b.radius < 0) {
            bubbles[i] = createBubble();
          }
        });
      } catch (err) {
        console.error('Bubble animation error:', err);
      }

      requestAnimationFrame(animateBubbles);
    }
    animateBubbles();

    // Interactive bubbles on mouse move (capped to prevent memory issues)
    document.addEventListener('mousemove', e => {
      if (bubbles.length >= MAX_BUBBLES) {
        bubbles.shift();
      }
      bubbles.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8 + Math.random() * 10,
        speed: 1 + Math.random(),
        color: neonColors[Math.floor(Math.random() * neonColors.length)],
        alpha: 0.5 + Math.random() * 0.5
      });
    });
  }
}
