const $ = (id) => document.getElementById(id);
const top_ = $("top"), under = $("under"), tearButton = $("tear");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const sheets = [
  { date: "2026-12-31", title: "Ngày cuối năm", wish: "Em xé tờ này để sang năm mới nhé." },
  { date: "2027-01-01", title: "Năm mới đến rồi", wish: "Chúc em có một năm mới thật vui vẻ.", holiday: true },
];

let index = 0, busy = false;

function draw(el, sheet) {
  el.replaceChildren();
  if (!sheet) return;
  const [year, month, day] = sheet.date.split("-").map(Number);
  const weekday = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"][new Date(year, month - 1, day).getDay()];
  const add = (parent, cls, text = "") => {
    const node = document.createElement("div");
    node.className = cls;
    node.textContent = text;
    parent.append(node);
    return node;
  };
  const head = add(el, "month");
  add(head, "", `Tháng ${month}`);
  add(head, "", year);
  add(el, "day", day);
  add(el, "title", sheet.title);
  add(el, "wish", sheet.wish);
  add(el, "weekday", weekday);
  el.classList.toggle("holiday", !!sheet.holiday);
}

function render() {
  const last = index === sheets.length - 1;
  draw(top_, sheets[index]);
  draw(under, sheets[index + 1]);
  top_.classList.toggle("last", last);
  tearButton.textContent = last ? "Mở thư của anh" : "Xé tờ lịch";
}

// Mép răng cưa của tờ giấy vừa bị xé.
function tornEdge() {
  const points = ["100% 100%", "0% 100%"];
  for (let x = 0; x <= 100; x += 4) points.push(`${x}% ${(Math.random() * 2.5).toFixed(1)}%`);
  return `polygon(${points.join()})`;
}

async function tear(dx = 0, direction = 1) {
  if (busy) return;
  if (index === sheets.length - 1) return openLetter();
  busy = true;
  if (!calm.matches) {
    top_.style.clipPath = tornEdge();
    await top_.animate([
      { transform: `translateX(${dx}px) rotate(${dx / 25}deg)`, opacity: 1 },
      { transform: `translate(${dx + direction * 60}px, 40px) rotate(${direction * 9}deg)`, opacity: 1, offset: .35 },
      { transform: `translate(${dx + direction * 160}px, 110vh) rotate(${direction * 38}deg)`, opacity: 1 },
    ], { duration: 750, easing: "cubic-bezier(.45,.05,.8,.6)" }).finished.catch(() => {});
  }
  top_.style.clipPath = top_.style.transform = "";
  index++;
  render();
  busy = false;
  dropHearts();
}

tearButton.addEventListener("click", () => tear());

// Kéo ngang để xé; vuốt dọc vẫn cuộn trang bình thường.
let startX = null;
top_.addEventListener("pointerdown", (e) => {
  if (busy || !e.isPrimary || e.button || index === sheets.length - 1) return;
  startX = e.clientX;
  top_.setPointerCapture(e.pointerId);
  top_.classList.add("dragging");
});
top_.addEventListener("pointermove", (e) => {
  if (startX === null) return;
  const dx = e.clientX - startX;
  top_.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`;
});
const release = (e) => {
  if (startX === null) return;
  const dx = e.clientX - startX;
  startX = null;
  top_.classList.remove("dragging");
  if (e.type === "pointerup" && Math.abs(dx) > 70) tear(dx, Math.sign(dx));
  else top_.style.transform = "";
};
top_.addEventListener("pointerup", release);
top_.addEventListener("pointercancel", release);

// Trái tim rơi.
const canvas = $("hearts"), ctx = canvas.getContext("2d");
const heart = new Path2D($("heart").getAttribute("d"));
let hearts = [], frame = 0;
function dropHearts() {
  if (calm.matches) return;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  ctx.scale(scale, scale);
  hearts = Array.from({ length: innerWidth < 600 ? 50 : 110 }, () => ({
    x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .8,
    size: 8 + Math.random() * 10, speed: 130 + Math.random() * 130, phase: Math.random() * 6.3,
    color: Math.random() < .7 ? "#e0446b" : "#fff3f0",
  }));
  cancelAnimationFrame(frame);
  let previous = performance.now();
  const step = (now) => {
    const dt = Math.min((now - previous) / 1000, .05);
    previous = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of hearts) {
      p.y += p.speed * dt;
      p.phase += 2.5 * dt;
      ctx.save();
      ctx.translate(p.x + Math.sin(p.phase) * 22, p.y);
      ctx.rotate(Math.sin(p.phase) * .4);
      ctx.fillStyle = p.color;
      ctx.scale(p.size / 40, p.size / 40);
      ctx.fill(heart);
      ctx.restore();
    }
    hearts = hearts.filter((p) => p.y < innerHeight + 20);
    if (hearts.length) frame = requestAnimationFrame(step);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  frame = requestAnimationFrame(step);
}

function openLetter() {
  $("hint").hidden = true;
  $("letter").hidden = false;
  $("letter").focus({ preventScroll: true });
  $("letter").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "center" });
  dropHearts();
}
$("again").addEventListener("click", () => {
  $("hint").hidden = false;
  $("letter").hidden = true;
  index = 0;
  render();
  scrollTo(0, 0);
  tearButton.focus({ preventScroll: true });
});

render();
