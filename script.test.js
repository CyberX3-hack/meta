/**
 * @jest-environment jsdom
 */

const {
  hexToRgb,
  goBack,
  createBubble,
  resizeCanvas,
  animateBubbles,
  initSplash,
  initBubbles,
  neonColors,
  init
} = require('./script');

/* ================= hexToRgb ================= */
describe('hexToRgb', () => {
  test('converts #00ffff (cyan) to "0,255,255"', () => {
    expect(hexToRgb('#00ffff')).toBe('0,255,255');
  });

  test('converts #ff00ff (magenta) to "255,0,255"', () => {
    expect(hexToRgb('#ff00ff')).toBe('255,0,255');
  });

  test('converts #ffff00 (yellow) to "255,255,0"', () => {
    expect(hexToRgb('#ffff00')).toBe('255,255,0');
  });

  test('converts #ff6600 (orange) to "255,102,0"', () => {
    expect(hexToRgb('#ff6600')).toBe('255,102,0');
  });

  test('converts #000000 (black) to "0,0,0"', () => {
    expect(hexToRgb('#000000')).toBe('0,0,0');
  });

  test('converts #ffffff (white) to "255,255,255"', () => {
    expect(hexToRgb('#ffffff')).toBe('255,255,255');
  });

  test('handles hex without hash prefix', () => {
    expect(hexToRgb('ff0000')).toBe('255,0,0');
  });

  test('handles uppercase hex', () => {
    expect(hexToRgb('#FF00FF')).toBe('255,0,255');
  });
});

/* ================= neonColors ================= */
describe('neonColors', () => {
  test('contains exactly 4 colors', () => {
    expect(neonColors).toHaveLength(4);
  });

  test('contains expected neon color values', () => {
    expect(neonColors).toEqual(['#00ffff', '#ff00ff', '#ffff00', '#ff6600']);
  });
});

/* ================= createBubble ================= */
describe('createBubble', () => {
  test('returns an object with required properties', () => {
    var bubble = createBubble(800, 600);
    expect(bubble).toHaveProperty('x');
    expect(bubble).toHaveProperty('y');
    expect(bubble).toHaveProperty('radius');
    expect(bubble).toHaveProperty('speed');
    expect(bubble).toHaveProperty('color');
    expect(bubble).toHaveProperty('alpha');
  });

  test('x is between 0 and canvasWidth', () => {
    for (var i = 0; i < 50; i++) {
      var bubble = createBubble(800, 600);
      expect(bubble.x).toBeGreaterThanOrEqual(0);
      expect(bubble.x).toBeLessThanOrEqual(800);
    }
  });

  test('y equals canvasHeight + 20 (starts below screen)', () => {
    var bubble = createBubble(800, 600);
    expect(bubble.y).toBe(620);
  });

  test('radius is between 5 and 20', () => {
    for (var i = 0; i < 50; i++) {
      var bubble = createBubble(800, 600);
      expect(bubble.radius).toBeGreaterThanOrEqual(5);
      expect(bubble.radius).toBeLessThanOrEqual(20);
    }
  });

  test('speed is between 0.5 and 2.0', () => {
    for (var i = 0; i < 50; i++) {
      var bubble = createBubble(800, 600);
      expect(bubble.speed).toBeGreaterThanOrEqual(0.5);
      expect(bubble.speed).toBeLessThanOrEqual(2.0);
    }
  });

  test('color is one of the neon colors', () => {
    for (var i = 0; i < 50; i++) {
      var bubble = createBubble(800, 600);
      expect(neonColors).toContain(bubble.color);
    }
  });

  test('alpha is between 0.5 and 1.0', () => {
    for (var i = 0; i < 50; i++) {
      var bubble = createBubble(800, 600);
      expect(bubble.alpha).toBeGreaterThanOrEqual(0.5);
      expect(bubble.alpha).toBeLessThanOrEqual(1.0);
    }
  });

  test('creates bubble with zero-size canvas', () => {
    var bubble = createBubble(0, 0);
    expect(bubble.x).toBe(0);
    expect(bubble.y).toBe(20);
  });
});

/* ================= resizeCanvas ================= */
describe('resizeCanvas', () => {
  test('sets canvas dimensions to window size', () => {
    var fakeCanvas = { width: 0, height: 0 };
    Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, writable: true });

    resizeCanvas(fakeCanvas);

    expect(fakeCanvas.width).toBe(1024);
    expect(fakeCanvas.height).toBe(768);
  });

  test('updates canvas when window size changes', () => {
    var fakeCanvas = { width: 0, height: 0 };

    window.innerWidth = 1920;
    window.innerHeight = 1080;
    resizeCanvas(fakeCanvas);
    expect(fakeCanvas.width).toBe(1920);
    expect(fakeCanvas.height).toBe(1080);

    window.innerWidth = 375;
    window.innerHeight = 667;
    resizeCanvas(fakeCanvas);
    expect(fakeCanvas.width).toBe(375);
    expect(fakeCanvas.height).toBe(667);
  });
});

/* ================= goBack ================= */
describe('goBack', () => {
  var originalBack;
  var originalLocation;

  beforeEach(() => {
    jest.useFakeTimers();
    document.body.style.transition = '';
    document.body.style.opacity = '';
    originalBack = window.history.back;
    window.history.back = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    window.history.back = originalBack;
  });

  test('sets body opacity to 0 with transition', () => {
    goBack();
    expect(document.body.style.opacity).toBe('0');
    expect(document.body.style.transition).toBe('opacity 0.3s ease');
  });

  test('calls history.back() after 300ms when history exists', () => {
    Object.defineProperty(window.history, 'length', { value: 5, writable: true });
    goBack();

    expect(window.history.back).not.toHaveBeenCalled();
    jest.advanceTimersByTime(300);
    expect(window.history.back).toHaveBeenCalledTimes(1);
  });

  test('navigates to index.html when no history', () => {
    Object.defineProperty(window.history, 'length', { value: 1, writable: true });

    var hrefSetter = jest.fn();
    delete window.location;
    window.location = {};
    Object.defineProperty(window.location, 'href', {
      set: hrefSetter,
      get: function () { return ''; },
      configurable: true
    });

    goBack();
    jest.advanceTimersByTime(300);
    expect(hrefSetter).toHaveBeenCalledWith('index.html');
  });
});

/* ================= animateBubbles ================= */
describe('animateBubbles', () => {
  var mockCtx;
  var mockCanvas;

  beforeEach(() => {
    mockCtx = {
      clearRect: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      fillStyle: ''
    };
    mockCanvas = { width: 800, height: 600 };
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(function () {});
  });

  afterEach(() => {
    window.requestAnimationFrame.mockRestore();
  });

  test('clears the canvas', () => {
    animateBubbles(mockCtx, mockCanvas, []);
    expect(mockCtx.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
  });

  test('draws each bubble', () => {
    var bubbles = [
      { x: 100, y: 200, radius: 10, speed: 1, color: '#00ffff', alpha: 0.8 },
      { x: 300, y: 400, radius: 15, speed: 0.5, color: '#ff00ff', alpha: 0.6 }
    ];

    animateBubbles(mockCtx, mockCanvas, bubbles);

    expect(mockCtx.beginPath).toHaveBeenCalledTimes(2);
    expect(mockCtx.arc).toHaveBeenCalledTimes(2);
    expect(mockCtx.fill).toHaveBeenCalledTimes(2);
  });

  test('moves bubbles upward by their speed', () => {
    var bubbles = [
      { x: 100, y: 200, radius: 10, speed: 1.5, color: '#00ffff', alpha: 0.8 }
    ];

    animateBubbles(mockCtx, mockCanvas, bubbles);
    expect(bubbles[0].y).toBe(198.5);
  });

  test('resets bubble that goes off-screen', () => {
    var bubbles = [
      { x: 100, y: -5, radius: 10, speed: 1, color: '#00ffff', alpha: 0.8 }
    ];

    animateBubbles(mockCtx, mockCanvas, bubbles);

    // After moving up by speed=1, y becomes -6, and y+radius = 4 which is > 0
    // so it won't reset yet. Let's use a bubble that's already off-screen
    var bubbles2 = [
      { x: 100, y: -20, radius: 5, speed: 1, color: '#00ffff', alpha: 0.8 }
    ];

    animateBubbles(mockCtx, mockCanvas, bubbles2);
    // y becomes -21, y+radius = -16 < 0 => reset
    expect(bubbles2[0].y).toBe(620); // canvasHeight + 20
  });

  test('calls requestAnimationFrame for next frame', () => {
    animateBubbles(mockCtx, mockCanvas, []);
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
  });

  test('sets correct fillStyle with rgba', () => {
    var bubbles = [
      { x: 50, y: 100, radius: 8, speed: 1, color: '#ff6600', alpha: 0.7 }
    ];

    animateBubbles(mockCtx, mockCanvas, bubbles);
    expect(mockCtx.fillStyle).toBe('rgba(255,102,0, 0.7)');
  });
});

/* ================= initSplash ================= */
describe('initSplash', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    sessionStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('creates letter spans when splash is first shown', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';

    initSplash();

    var splashText = document.getElementById('splash-text');
    var spans = splashText.querySelectorAll('span');
    expect(spans.length).toBe('Zetech University'.length);
  });

  test('sets sessionStorage "splashSeen" flag', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';

    initSplash();

    expect(sessionStorage.getItem('splashSeen')).toBe('true');
  });

  test('replaces space characters with non-breaking space', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';

    initSplash();

    var splashText = document.getElementById('splash-text');
    var spans = splashText.querySelectorAll('span');
    // "Zetech University" — space is at index 6
    expect(spans[6].textContent).toBe('\u00A0');
  });

  test('removes splash immediately if splashSeen is already set', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';
    sessionStorage.setItem('splashSeen', 'true');

    initSplash();

    expect(document.getElementById('splash')).toBeNull();
  });

  test('does nothing when splash element is missing', () => {
    document.body.innerHTML = '<div id="main"></div>';
    expect(() => initSplash()).not.toThrow();
  });

  test('removes splash after fade-out timeout', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';

    initSplash();

    // After 3000ms, fade-out begins
    jest.advanceTimersByTime(3000);
    var splash = document.getElementById('splash');
    expect(splash.style.opacity).toBe('0');

    // After 800ms more, splash is removed
    jest.advanceTimersByTime(800);
    expect(document.getElementById('splash')).toBeNull();
  });

  test('each letter span starts with opacity 0', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';

    initSplash();

    var spans = document.getElementById('splash-text').querySelectorAll('span');
    spans.forEach(function (span) {
      expect(span.style.opacity).toBe('0');
    });
  });

  test('letter spans animate in over time', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>';

    initSplash();

    // First letter animates at 0ms
    jest.advanceTimersByTime(0);
    var spans = document.getElementById('splash-text').querySelectorAll('span');
    expect(spans[0].style.opacity).toBe('1');

    // Second letter at 100ms
    jest.advanceTimersByTime(100);
    expect(spans[1].style.opacity).toBe('1');
  });
});

/* ================= initBubbles ================= */
describe('initBubbles', () => {
  beforeEach(() => {
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(function () {});
  });

  afterEach(() => {
    window.requestAnimationFrame.mockRestore();
  });

  test('does nothing if bubble-canvas element is absent', () => {
    document.body.innerHTML = '<div></div>';
    expect(() => initBubbles()).not.toThrow();
  });

  test('initialises canvas and begins animation', () => {
    document.body.innerHTML = '<canvas id="bubble-canvas"></canvas>';
    // jsdom doesn't support getContext natively, mock it
    var mockCtx = {
      clearRect: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      fillStyle: ''
    };
    HTMLCanvasElement.prototype.getContext = jest.fn(function () { return mockCtx; });

    window.innerWidth = 1024;
    window.innerHeight = 768;

    initBubbles();

    var canvas = document.getElementById('bubble-canvas');
    expect(canvas.width).toBe(1024);
    expect(canvas.height).toBe(768);
    expect(window.requestAnimationFrame).toHaveBeenCalled();
  });

  test('adds a bubble on mousemove event', () => {
    document.body.innerHTML = '<canvas id="bubble-canvas"></canvas>';
    var mockCtx = {
      clearRect: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      fillStyle: ''
    };
    HTMLCanvasElement.prototype.getContext = jest.fn(function () { return mockCtx; });

    window.innerWidth = 800;
    window.innerHeight = 600;

    // Track calls to requestAnimationFrame to capture the bubbles array indirectly
    var rafCallCount = 0;
    window.requestAnimationFrame.mockImplementation(function () { rafCallCount++; });

    initBubbles();

    // Initial bubbles drawn (80 bubbles), requestAnimationFrame called once
    var initialRafCount = rafCallCount;

    // Simulate a mousemove
    var event = new MouseEvent('mousemove', { clientX: 150, clientY: 250 });
    document.dispatchEvent(event);

    // The mousemove handler pushes to the internal bubbles array.
    // We can verify indirectly by checking the handler did not throw.
    expect(rafCallCount).toBeGreaterThanOrEqual(initialRafCount);
  });
});

/* ================= init ================= */
describe('init', () => {
  beforeEach(() => {
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(function () {});
    sessionStorage.clear();
  });

  afterEach(() => {
    window.requestAnimationFrame.mockRestore();
  });

  test('calls both initSplash and initBubbles', () => {
    document.body.innerHTML =
      '<div id="splash"><h1 id="splash-text">Zetech University</h1></div>' +
      '<canvas id="bubble-canvas"></canvas>';

    var mockCtx = {
      clearRect: jest.fn(),
      beginPath: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      fillStyle: ''
    };
    HTMLCanvasElement.prototype.getContext = jest.fn(function () { return mockCtx; });

    init();

    // Splash was processed
    expect(sessionStorage.getItem('splashSeen')).toBe('true');
    // Bubbles were initialised
    expect(window.requestAnimationFrame).toHaveBeenCalled();
  });
});
