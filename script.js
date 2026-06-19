// Use bright neon colors
var neonColors = ['#00ffff', '#ff00ff', '#ffff00', '#ff6600'];

// Convert hex color to rgb for transparency
function hexToRgb(hex) {
  hex = hex.replace('#','');
  var bigint = parseInt(hex,16);
  var r = (bigint >> 16) & 255;
  var g = (bigint >> 8) & 255;
  var b = bigint & 255;
  return r + ',' + g + ',' + b;
}

/* ================= BACK BUTTON (NO RELOAD) ================= */
function goBack() {
  document.body.style.transition = "opacity 0.3s ease";
  document.body.style.opacity = "0";
  setTimeout(function () {
    if (history.length > 1) history.back();
    else window.location.href = "index.html";
  }, 300);
}

/* ================= SPLASH SCREEN (RUN ONCE PER SESSION) ================= */
function initSplash() {
  var splash = document.getElementById("splash");
  var splashText = document.getElementById("splash-text");

  if (splash && splashText && !sessionStorage.getItem("splashSeen")) {
    sessionStorage.setItem("splashSeen", "true");

    var text = "Zetech University";
    splashText.textContent = "";

    [...text].forEach(function (char, i) {
      var span = document.createElement("span");
      span.textContent = char === " " ? "\u00A0" : char;
      span.style.opacity = "0";
      span.style.display = "inline-block";
      span.style.transform = "translateY(-50px)";
      span.style.transition = "all 0.5s ease";

      span.style.background = "linear-gradient(90deg,#00ffff,#ff00ff,#ffff00)";
      span.style.webkitBackgroundClip = "text";
      span.style.webkitTextFillColor = "transparent";
      span.style.textShadow = "0 0 8px #00ffff, 0 0 12px #ff00ff, 0 0 16px #ffff00";

      splashText.appendChild(span);

      setTimeout(function () {
        span.style.opacity = "1";
        span.style.transform = "translateY(0)";
      }, i * 100);
    });

    setTimeout(function () {
      splash.style.transition = "opacity 0.8s ease";
      splash.style.opacity = "0";
      setTimeout(function () { splash.remove(); }, 800);
    }, 3000);

  } else if (splash) {
    splash.remove();
  }
}

/* ================= BUBBLE BACKGROUND ================= */
function createBubble(canvasWidth, canvasHeight) {
  return {
    x: Math.random() * canvasWidth,
    y: canvasHeight + 20,
    radius: 5 + Math.random() * 15,
    speed: 0.5 + Math.random() * 1.5,
    color: neonColors[Math.floor(Math.random() * neonColors.length)],
    alpha: 0.5 + Math.random() * 0.5
  };
}

function resizeCanvas(canvas) {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function animateBubbles(ctx, canvas, bubbles) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  bubbles.forEach(function (b, i) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(' + hexToRgb(b.color) + ', ' + b.alpha + ')';
    ctx.fill();

    b.y -= b.speed;

    if (b.y + b.radius < 0) {
      bubbles[i] = createBubble(canvas.width, canvas.height);
    }
  });

  requestAnimationFrame(function () {
    animateBubbles(ctx, canvas, bubbles);
  });
}

function initBubbles() {
  var canvas = document.getElementById('bubble-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var bubbles = [];

  resizeCanvas(canvas);
  window.addEventListener('resize', function () { resizeCanvas(canvas); });

  for (var i = 0; i < 80; i++) {
    bubbles.push(createBubble(canvas.width, canvas.height));
  }

  animateBubbles(ctx, canvas, bubbles);

  document.addEventListener('mousemove', function (e) {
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

/* ================= BOOTSTRAP ================= */
function init() {
  initSplash();
  initBubbles();
}

if (typeof document !== 'undefined' && document.readyState !== 'loading') {
  init();
} else if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', init);
}

/* ================= EXPORTS FOR TESTING ================= */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    hexToRgb: hexToRgb,
    goBack: goBack,
    createBubble: createBubble,
    resizeCanvas: resizeCanvas,
    animateBubbles: animateBubbles,
    initSplash: initSplash,
    initBubbles: initBubbles,
    neonColors: neonColors,
    init: init
  };
}
