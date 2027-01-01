const $ = (id) => document.getElementById(id);
const top_ = $("top"), under = $("under"), tearButton = $("tear");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Điền tên hai bạn ở đây.
const HER_NAME = "em yêu"; // ví dụ "em Lan"
const SIGNED = "Anh của em";

// Sửa lời chúc ở đây. Ngày âm đã đối chiếu với lịch âm 2026-2027.
const sheets = [
  { date: "2026-12-31", lunar: "23 tháng 11", title: "Tờ cuối cùng",
    wish: "Năm cũ còn đúng một tờ. Em xé giúp anh nhé, mình cùng sang năm mới." },
  { date: "2027-01-01", lunar: "24 tháng 11", title: "Năm mới đến rồi", holiday: true, petals: true,
    wish: "Chúc em một năm khỏe mạnh, ngủ ngon, cười nhiều. Chuyện gì lo lắng cứ chia cho anh một nửa." },
  { date: "2027-01-30", lunar: "23 tháng Chạp", title: "Ông Công ông Táo",
    wish: "Anh nhờ ông Táo báo lên trời một chuyện: có em là điều vui nhất của anh." },
  { date: "2027-02-05", lunar: "29 tháng Chạp", title: "Tất niên", holiday: true,
    wish: "Dọn nhà mệt thì nhắn anh. Chúc em bữa cơm cuối năm thật ngon, đủ mặt cả nhà." },
  { date: "2027-02-06", lunar: "mùng 1 tháng Giêng", title: "Mùng một Tết cha", holiday: true, petals: true,
    wish: "Chúc em và gia đình an khang. Mong năm Đinh Mùi thật dịu dàng với em." },
  { date: "2027-02-07", lunar: "mùng 2 tháng Giêng", title: "Mùng hai Tết mẹ", holiday: true,
    wish: "Chúc ba mẹ em luôn mạnh khỏe. Anh biết ơn ba mẹ vì đã có em." },
  { date: "2027-02-08", lunar: "mùng 3 tháng Giêng", title: "Mùng ba Tết thầy", holiday: true,
    wish: "Chúc em làm gì cũng thuận, gặp toàn người tốt. Lúc nào mệt thì đã có anh." },
  { date: "2027-02-14", lunar: "mùng 9 tháng Giêng", title: "Ngày của hai đứa", holiday: true, petals: true,
    wish: "Tết qua rồi, anh vẫn ở đây. Hôm nay em để dành cho anh nhé." },
];
$("name").textContent = $("letter-name").textContent = HER_NAME;
$("sign").textContent = SIGNED;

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
  add(el, "lunar", `${weekday}, ${sheet.lunar} âm lịch`);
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
  if (sheets[index].petals) dropPetals();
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

// Cánh đào rơi.
const canvas = $("petals"), ctx = canvas.getContext("2d");
let petals = [], frame = 0;
function dropPetals() {
  if (calm.matches) return;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  ctx.scale(scale, scale);
  petals = Array.from({ length: innerWidth < 600 ? 50 : 110 }, () => ({
    x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .8,
    size: 6 + Math.random() * 7, speed: 130 + Math.random() * 130, phase: Math.random() * 6.3,
    color: Math.random() < .7 ? "#e0446b" : "#fff3f0",
  }));
  cancelAnimationFrame(frame);
  let previous = performance.now();
  const step = (now) => {
    const dt = Math.min((now - previous) / 1000, .05);
    previous = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of petals) {
      p.y += p.speed * dt;
      p.phase += 2.5 * dt;
      ctx.save();
      ctx.translate(p.x + Math.sin(p.phase) * 22, p.y);
      ctx.rotate(p.phase);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * (.35 + .3 * Math.abs(Math.cos(p.phase))), 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    petals = petals.filter((p) => p.y < innerHeight + 20);
    if (petals.length) frame = requestAnimationFrame(step);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  frame = requestAnimationFrame(step);
}

// Số ngày đến Tết, tính theo ngày ở Việt Nam.
const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const daysLeft = (Date.parse("2027-02-06") - Date.parse(today)) / 864e5;
$("countdown").textContent = daysLeft > 0 ? `Còn ${daysLeft} ngày nữa là đến Tết Đinh Mùi.` : "Tết Đinh Mùi đã về.";

function openLetter() {
  $("hint").hidden = true;
  $("letter").hidden = false;
  $("letter").focus({ preventScroll: true });
  $("letter").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "center" });
  dropPetals();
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
