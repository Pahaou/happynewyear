const $ = (id) => document.getElementById(id);
const canvas = $("fireworks"), ctx = canvas.getContext("2d");
const sky = document.createElement("canvas"), sctx = sky.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const rand = (a, b) => a + Math.random() * (b - a);
const HORIZON = .68; // mặt nước bắt đầu ở 68% chiều cao màn hình
const COLORS = ["255,190,96", "255,92,124", "255,214,170", "255,136,72", "84,196,222"];

let W, H, horizon, unit, dpr;
let rockets = [], sparks = [], flash = 0, flashX = 0, flashY = 0;

function resize() {
  W = innerWidth; H = innerHeight; horizon = Math.round(H * HORIZON);
  unit = Math.min(W * 1.25, H); // cỡ pháo hoa theo màn hình
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  sky.width = W * dpr; sky.height = horizon * dpr;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sctx.lineCap = "round";
  drawScene();
}

// Cảnh nền vẽ một lần: trời, sao, thành phố xa và bóng của nó trên nước.
function drawScene() {
  const scene = $("scene"), c = scene.getContext("2d");
  scene.width = W * dpr; scene.height = H * dpr;
  c.scale(dpr, dpr);
  let seed = 27;
  const r = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const air = c.createLinearGradient(0, 0, 0, horizon);
  [[0, "#05121e"], [.45, "#0a2436"], [.8, "#17404f"], [1, "#37646a"]].forEach(([at, color]) => air.addColorStop(at, color));
  c.fillStyle = air;
  c.fillRect(0, 0, W, horizon);
  for (let i = 0; i < (W * horizon) / 5000; i++) {
    c.fillStyle = `rgba(255,243,224,${r(.15, .75)})`;
    c.beginPath(); c.arc(r(0, W), r(0, 1) ** 1.5 * horizon * .85, r(.3, 1.1), 0, 7); c.fill();
  }
  const city = c.createRadialGradient(W * .6, horizon, 0, W * .6, horizon, W * .6); // quầng sáng thành phố
  city.addColorStop(0, "rgba(255,190,130,.34)"); city.addColorStop(1, "rgba(255,190,130,0)");
  c.save(); c.translate(0, horizon * .72); c.scale(1, .28);
  c.fillStyle = city; c.fillRect(0, -3 * horizon, W, 4 * horizon); c.restore();
  for (const [color, tall, lit] of [["#1d4a57", .1, 0], ["#0d2b3a", .065, 1]]) {
    for (let x = -10; x < W;) {
      const w = r(9, 30), h = H * tall * r(.25, 1) * (.55 + .45 * Math.sin(x / W * 5 + lit * 2) ** 2);
      c.fillStyle = color;
      c.fillRect(x, horizon - h, w + 1, h);
      if (lit) for (let n = 0; n < h * w / 70; n++) {
        c.fillStyle = `rgba(255,214,150,${r(.25, .85)})`;
        c.fillRect(x + r(2, w - 3), horizon - r(2, h - 2), 1.3, 1.3);
      }
      x += w;
    }
  }
  const water = c.createLinearGradient(0, horizon, 0, H);
  water.addColorStop(0, "#234e58"); water.addColorStop(.25, "#0f303f"); water.addColorStop(.7, "#071927");
  c.fillStyle = water;
  c.fillRect(0, horizon, W, H - horizon);
  for (let i = 0; i < W / 9; i++) {
    const x = r(0, W), y = horizon + r(0, 1) ** 2 * H * .14;
    c.fillStyle = `rgba(255,214,150,${r(.05, .28)})`;
    c.fillRect(x, y, r(3, 16), 1);
  }
}

function launch(x, y, size = rand(.75, 1.15), done) {
  const from = x + rand(-.06, .06) * W, time = rand(.85, 1.15);
  rockets.push({ x: from, y: horizon, x0: from, tx: x, ty: y, age: 0, time, size, done });
}

function burst(x, y, size) {
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const inner = COLORS[Math.floor(Math.random() * COLORS.length)];
  const willow = Math.random() < .35;
  const count = Math.round((W < 600 ? 130 : 210) * size);
  for (let i = 0; i < count; i++) {
    // Hướng ngẫu nhiên trên mặt cầu, chiếu xuống màn hình, cho chùm pháo có chiều sâu.
    const z = rand(-1, 1), a = rand(0, 6.283), ring = Math.sqrt(1 - z * z), core = i % 4 === 0;
    const speed = unit * (willow ? .5 : .62) * size * (core ? .5 : rand(.9, 1.05));
    sparks.push({ x, y, vx: Math.cos(a) * ring * speed, vy: Math.sin(a) * ring * speed,
      drag: 2.1, g: unit * (willow ? .13 : .07), age: 0, life: willow ? rand(2, 3.2) : rand(1.2, 2.1),
      color: willow ? COLORS[0] : core ? inner : color, width: rand(1, 2.1), twinkle: willow });
  }
  light(x, y, size);
}

function light(x, y, amount) { flash = Math.min(1, flash + amount * .8); flashX = x; flashY = y; }

// Pháo hoa xếp thành số 2027.
function burstYear(x, y) {
  const t = document.createElement("canvas"), c = t.getContext("2d", { willReadFrequently: true });
  const w = t.width = Math.round(Math.min(W * .88, H * .95)), h = t.height = Math.round(w * .46);
  c.font = `400 ${w * .5}px Imbue, Georgia, serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText("2027", w / 2, h / 2, w);
  const data = c.getImageData(0, 0, w, h).data, step = Math.max(3, Math.round(w / 150));
  const jitter = () => rand(-.6, .6) * step;
  for (let py = 0; py < h; py += step) for (let px = 0; px < w; px += step) {
    if (data[(py * w + px) * 4 + 3] < 128) continue;
    sparks.push({ x, y, vx: 0, vy: 0, tx: x - w / 2 + px + jitter(), ty: y - h / 2 + py + jitter(), dim: .3,
      pull: rand(2.5, 5), hold: rand(3.6, 4.6), drag: 1, g: unit * .12, age: 0, life: rand(5.2, 6.4),
      color: COLORS[Math.random() < .7 ? 0 : 1], width: rand(.3, .55) * step, twinkle: true });
  }
  light(x, y, 1.3);
}

function update(dt) {
  rockets = rockets.filter((r) => {
    const px = r.x, py = r.y;
    r.age += dt;
    const t = Math.min(1, r.age / r.time), ease = 1 - (1 - t) ** 2;
    r.x = r.x0 + (r.tx - r.x0) * ease; r.y = horizon + (r.ty - horizon) * ease;
    line(px, py, r.x, r.y, "255,220,154", .9 * (1 - t * .6), 1.8);
    if (t < 1) return true;
    r.done ? r.done(r.tx, r.ty) : burst(r.tx, r.ty, r.size);
    return false;
  });
  sparks = sparks.filter((s) => {
    const px = s.x, py = s.y;
    s.age += dt;
    if (s.tx !== undefined && s.age < s.hold) {
      const k = 1 - Math.exp(-s.pull * dt);
      s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k;
    } else {
      const k = Math.exp(-s.drag * dt);
      s.vx *= k; s.vy = s.vy * k + s.g * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    const left = 1 - s.age / s.life;
    if (left <= 0 || s.y > horizon) return false;
    const spark = s.twinkle ? rand(.45, 1) : 1;
    line(px, py, s.x, s.y, s.age < .12 ? "255,255,255" : s.color, Math.min(1, left * 1.6) * spark * (s.dim || .6), s.width);
    return true;
  });
}

function line(x1, y1, x2, y2, color, alpha, width) {
  sctx.strokeStyle = `rgba(${color},${alpha})`;
  sctx.lineWidth = width;
  sctx.beginPath(); sctx.moveTo(x1, y1); sctx.lineTo(x2, y2 + .01); sctx.stroke();
}

function paint(now) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighter";
  if (flash > .01) { // ánh sáng hắt lên trời và mặt nước
    for (const [y, a] of [[flashY, .2], [2 * horizon - flashY, .12]]) {
      const glow = ctx.createRadialGradient(flashX, y, 0, flashX, y, unit * .7);
      glow.addColorStop(0, `rgba(255,160,120,${a * flash})`); glow.addColorStop(1, "rgba(255,160,120,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, a === .2 ? 0 : horizon, W, a === .2 ? horizon : H - horizon);
    }
  }
  ctx.drawImage(sky, 0, 0, W, horizon);
  // Bóng trên nước: từng dải ngang lấy từ bầu trời lật ngược, lệch nhẹ như gợn sóng.
  const strip = 3, squash = horizon / (H - horizon) * .8;
  for (let y = 0; y < H - horizon; y += strip) {
    const from = horizon - (y + strip) * squash;
    if (from < 0) break;
    ctx.globalAlpha = .5 * (1 - y / (H - horizon)) + .08;
    const shift = Math.sin(y * .35 + now / 420) * (1.5 + y * .05) + Math.sin(y * .11 - now / 700) * 2;
    ctx.drawImage(sky, 0, from * dpr, W * dpr, strip * squash * dpr, shift, horizon + y, W, strip);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  document.body.style.setProperty("--flash", flash.toFixed(2));
}

let previous = 0, nextAmbient = 1200, fade = 0, mode = "idle";
function frame(now) {
  const dt = Math.min((now - previous) / 1000, .04);
  previous = now;
  fade += dt;
  if (fade > .045) { // mờ theo nhịp thưa: mờ quá nhẹ mỗi khung hình sẽ để lại vệt không tan
    sctx.globalCompositeOperation = "destination-out";
    sctx.fillStyle = `rgba(0,0,0,${1 - Math.exp(-7 * fade)})`;
    sctx.fillRect(0, 0, W, horizon);
    fade = 0;
  }
  sctx.globalCompositeOperation = "lighter";
  flash *= Math.exp(-3.2 * dt);
  update(dt);
  paint(now);
  if (mode !== "show" && now > nextAmbient) { // vài chùm nhỏ ở xa cho cảnh luôn sống
    nextAmbient = now + rand(2200, 4200);
    const wide = W > H; // tránh bắn đè lên chữ
    launch(W * (wide ? rand(.55, .95) : rand(.1, .9)), horizon * (wide ? rand(.25, .65) : rand(.74, .84)), mode === "letter" ? rand(.2, .32) : rand(.3, .45));
  }
  requestAnimationFrame(frame);
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function celebrate() {
  mode = "show";
  document.body.classList.add("started");
  $("go").hidden = true;
  if (!calm.matches) {
    for (const [x, y, pause] of [[.3, .42, 450], [.72, .3, 500], [.5, .2, 350], [.2, .25, 300], [.82, .5, 1500]]) {
      launch(W * x, horizon * y);
      await wait(pause);
    }
    launch(W / 2, horizon * .42, 1, burstYear);
    await wait(1200);
    $("year").textContent = "2027";
    for (const x of [.12, .88]) launch(W * x, horizon * .72, .5);
    await wait(4900);
  }
  mode = "letter";
  document.body.classList.add("reading");
  $("letter").hidden = false;
  $("letter").focus({ preventScroll: true });
  await wait(calm.matches ? 0 : 5600);
  $("go").textContent = "Xem lại";
  $("go").hidden = false;
}

$("go").addEventListener("click", () => {
  document.body.classList.remove("reading");
  $("letter").hidden = true;
  celebrate();
});

// Chạm vào trời để bắn thêm pháo hoa.
canvas.addEventListener("pointerdown", (e) => {
  if (!calm.matches && e.clientY < horizon * .9) launch(e.clientX, e.clientY);
});

addEventListener("resize", resize);
resize();
if (!calm.matches) requestAnimationFrame((now) => { previous = now; frame(now); });
