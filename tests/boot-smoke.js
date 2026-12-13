#!/usr/bin/env node
/*
 * 无浏览器启动冒烟测试：用最小 DOM / WebGL 桩执行页面内联脚本，
 * 验证启动路径、首帧渲染、自适应降档与按钮逻辑不会抛异常。
 * 运行：node tests/boot-smoke.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');

const appMatch = html.match(/<script>\n([\s\S]*?)<\/script>/);
assert(appMatch, '未找到内联应用脚本');
const appCode = appMatch[1];

const shaderMatch = {};
for (const id of ['vs', 'fs']) {
  const m = html.match(new RegExp('<script id="' + id + '"[^>]*>([\\s\\S]*?)</script>'));
  assert(m, '缺少着色器 ' + id);
  shaderMatch[id] = m[1];
}
assert(!/__VERT__|__FRAG__/.test(html), '着色器占位符未替换');
assert(shaderMatch.fs.includes('gl_FragColor'), '片元着色器内容异常');

function makeClassList() {
  const set = new Set();
  return {
    add: (c) => set.add(c),
    remove: (c) => set.delete(c),
    contains: (c) => set.has(c),
    toggle(c, force) {
      const on = force === undefined ? !set.has(c) : !!force;
      if (on) set.add(c); else set.delete(c);
      return on;
    }
  };
}

const calls = { drawArrays: 0, viewport: 0, uniformSteps: [] };

const gl = {
  MAX_TEXTURE_SIZE: 0x0d33,
  COMPILE_STATUS: 0x8b81,
  LINK_STATUS: 0x8b82,
  VERTEX_SHADER: 0x8b31,
  FRAGMENT_SHADER: 0x8b30,
  ARRAY_BUFFER: 0x8892,
  STATIC_DRAW: 0x88e4,
  FLOAT: 0x1406,
  TRIANGLES: 0x0004,
  createShader: () => ({}),
  shaderSource: () => {},
  compileShader: () => {},
  getShaderParameter: () => true,
  getShaderInfoLog: () => '',
  deleteShader: () => {},
  createProgram: () => ({}),
  attachShader: () => {},
  linkProgram: () => {},
  getProgramParameter: () => true,
  getProgramInfoLog: () => '',
  deleteProgram: () => {},
  getAttribLocation: () => 0,
  getUniformLocation: () => ({}),
  createBuffer: () => ({}),
  bindBuffer: () => {},
  bufferData: () => {},
  useProgram: () => {},
  enableVertexAttribArray: () => {},
  vertexAttribPointer: () => {},
  getExtension: () => null,
  getParameter: (p) => (p === 0x0d33 ? 4096 : 0),
  viewport: (x, y, w, h) => { calls.viewport++; calls.lastViewport = [w, h]; },
  uniform2f: () => {},
  uniform3f: () => {},
  uniform1f: (loc, v) => { if (v > 0 && v < 200) calls.uniformSteps.push(v); },
  drawArrays: () => { calls.drawArrays++; }
};

const ctx2d = {
  clearRect: () => {},
  fillRect: () => {},
  fillStyle: ''
};

function makeElement(id) {
  const el = {
    id,
    textContent: id === 'vs' || id === 'fs' ? shaderMatch[id] : '',
    title: '',
    hidden: false,
    width: id === 'spark' ? 560 : 300,
    height: id === 'spark' ? 88 : 150,
    dataset: {},
    style: {},
    classList: makeClassList(),
    addEventListener: () => {},
    removeEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    getContext(type) {
      if (id === 'gl' && (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl')) return gl;
      if (id === 'spark' && type === '2d') return ctx2d;
      return null;
    },
    closest: () => null
  };
  return el;
}

const elements = new Map();
for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
  elements.set(m[1], makeElement(m[1]));
}

const documentListeners = new Map();
const document = {
  hidden: false,
  visibilityState: 'visible',
  fullscreenElement: null,
  documentElement: { requestFullscreen: () => {} },
  body: { classList: makeClassList() },
  getElementById: (id) => elements.get(id) || null,
  querySelector: (sel) => {
    if (sel === '[data-action="hide"]') return elements.get('hideBtn');
    return null;
  },
  addEventListener: (type, fn) => {
    if (!documentListeners.has(type)) documentListeners.set(type, []);
    documentListeners.get(type).push(fn);
  },
  exitFullscreen: () => {}
};
// 隐藏按钮选择器需要返回一个可用元素
const hideBtn = makeElement('hideBtn');
hideBtn.dataset.action = 'hide';
document.querySelector = (sel) => (sel === '[data-action="hide"]' ? hideBtn : null);

const rafQueue = [];
let rafId = 0;
const sandbox = {
  console,
  Math,
  String,
  Number,
  Float32Array,
  Object,
  Array,
  JSON,
  Date,
  document,
  window: {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 2,
    addEventListener: () => {},
    location: { reload: () => {} }
  },
  requestAnimationFrame: (fn) => { rafQueue.push(fn); return ++rafId; },
  cancelAnimationFrame: () => {},
  setTimeout: () => 1,
  clearTimeout: () => {},
  parseInt,
  parseFloat,
  navigator: { userAgent: 'smoke-test' }
};
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
sandbox.window.requestAnimationFrame = sandbox.requestAnimationFrame;
sandbox.window.cancelAnimationFrame = sandbox.cancelAnimationFrame;

vm.createContext(sandbox);
vm.runInContext(appCode, sandbox, { filename: 'index-inline.js' });

function pump(frames, dt) {
  let ts = 1000;
  for (let i = 0; i < frames; i++) {
    ts += dt;
    const cb = rafQueue.shift();
    if (!cb) break;
    cb(ts);
  }
  return ts;
}

pump(3, 16.7);
assert.strictEqual(calls.drawArrays, 3, '首屏应立即渲染，实际 drawArrays=' + calls.drawArrays);
const glCanvas = elements.get('gl');
assert(glCanvas.width > 0 && glCanvas.height > 0, '画布尺寸无效');
const initialW = glCanvas.width;
const initialH = glCanvas.height;
assert.strictEqual(initialW, 2048, '默认极限档应为 2048x2048，实际 ' + initialW + 'x' + initialH);
assert.strictEqual(initialH, 2048, '默认极限档应为 2048x2048，实际 ' + initialW + 'x' + initialH);
assert.strictEqual(elements.get('aa').textContent, '2048²', '默认分辨率标记应为 2048²');

pump(20, 16.7);
const fpsText = elements.get('fps').textContent;
assert(fpsText !== '--' && fpsText !== '', 'FPS 未更新');

// 默认极限档：慢帧不再自动降档，保持手动选择
pump(120, 100);
assert.strictEqual(glCanvas.width, initialW, '手动档位不应自动改变分辨率');
assert(elements.get('uptime').textContent.match(/^\d\d:\d\d$/), '运行时长格式异常');
assert(elements.get('frameMs').textContent.endsWith('ms'), '帧时间未更新');

// 暂停
const pauseBtn = elements.get('pauseBtn');
const before = calls.drawArrays;
const clickHandlers = documentListeners.get('click') || [];
assert(clickHandlers.length > 0, '未注册点击处理器');
clickHandlers[0]({ target: { closest: () => ({ dataset: { action: 'pause' } }) } });
assert.strictEqual(elements.get('pausedTag').hidden, false, '暂停标记未显示');
assert.strictEqual(elements.get('pauseBtn').textContent, '继续');

// 恢复
clickHandlers[0]({ target: { closest: () => ({ dataset: { action: 'pause' } }) } });
pump(2, 16.7);
assert(calls.drawArrays > before, '恢复后未继续渲染');

// 切换画质：极限 (2048) -> 炼狱 (3072) -> 流畅 (512)
clickHandlers[0]({ target: { closest: () => ({ dataset: { action: 'quality' } }) } });
assert.strictEqual(elements.get('qualityBtn').textContent, '画质：炼狱', '第一次切换应为「炼狱」');
assert.strictEqual(glCanvas.width, 3072, '炼狱档应为 3072x3072');
clickHandlers[0]({ target: { closest: () => ({ dataset: { action: 'quality' } }) } });
assert(elements.get('qualityBtn').textContent.includes('流畅'), '第二次循环切换应为「流畅」');
assert.strictEqual(glCanvas.width, 512, '流畅档应为 512x512');

console.log('BOOT SMOKE OK');
console.log(JSON.stringify({
  framesDrawn: calls.drawArrays,
  initialCanvas: initialW + 'x' + initialH,
  fps: elements.get('fps').textContent,
  frameMs: elements.get('frameMs').textContent,
  quality: elements.get('qualityBtn').textContent
}, null, 2));
