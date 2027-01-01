const $ = (id) => document.getElementById(id);
const top_ = $("top"), under = $("under"), tearButton = $("tear");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Tên nằm sau dấu # nên không bị gửi lên máy chủ.
const readNames = () => {
  const params = new URLSearchParams(location.hash.slice(1));
  return ["den", "tu"].map((key) => (params.get(key) || "").trim().slice(0, 30));
};
let [to, from] = readNames();

// Sửa lời chúc ở đây. Ngày âm đã đối chiếu với lịch âm 2026-2027.
const sheets = () => [
  { date: "2026-12-31", lunar: "23 tháng 11", title: "Tờ cuối cùng",
    wish: to ? `${from || "Có người"} gửi ${to} một cuốn lịch. Xé tờ này để sang năm mới.` : "Năm cũ còn đúng một tờ. Xé nốt để sang năm mới." },
  { date: "2027-01-01", lunar: "24 tháng 11", title: "Năm mới đến rồi", holiday: true, petals: true,
    wish: `Chúc ${to || "bạn"} một năm khỏe mạnh, làm gì cũng trôi chảy và luôn có thời gian cho người mình thương.` },
  { date: "2027-01-30", lunar: "23 tháng Chạp", title: "Ông Công ông Táo",
    wish: "Chúc căn bếp nhà mình quanh năm đỏ lửa, có toàn chuyện vui để báo lên trời." },
  { date: "2027-02-05", lunar: "29 tháng Chạp", title: "Tất niên", holiday: true,
    wish: "Chúc ai đi xa cũng về kịp bữa cơm cuối năm, mâm cơm đủ mặt cả nhà." },
  { date: "2027-02-06", lunar: "mùng 1 tháng Giêng", title: "Mùng một Tết cha", holiday: true, petals: true,
    wish: "Chúc cả nhà an khang, trong nhà đầy tiếng cười, ra ngõ gặp toàn điều lành." },
  { date: "2027-02-07", lunar: "mùng 2 tháng Giêng", title: "Mùng hai Tết mẹ", holiday: true,
    wish: "Chúc ông bà, cha mẹ sống lâu, khỏe mạnh để năm nào cũng lì xì con cháu." },
  { date: "2027-02-08", lunar: "mùng 3 tháng Giêng", title: "Mùng ba Tết thầy", holiday: true, petals: true,
    wish: `Chúc ${to || "bạn"} học được thêm điều hay, gặp được người tốt. Năm mới vui vẻ!${from ? ` ${from} chúc.` : ""}` },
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
    node.textContent = text; // tên lấy từ link, không bao giờ chèn bằng innerHTML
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
  const all = sheets(), last = index === all.length - 1;
  draw(top_, all[index]);
  draw(under, all[index + 1]);
  top_.classList.toggle("last", last);
  tearButton.textContent = last ? "Xem lại từ đầu" : "Xé tờ lịch";
}

// Mép răng cưa của tờ giấy vừa bị xé.
function tornEdge() {
  const points = ["100% 100%", "0% 100%"];
  for (let x = 0; x <= 100; x += 4) points.push(`${x}% ${(Math.random() * 2.5).toFixed(1)}%`);
  return `polygon(${points.join()})`;
}

async function tear(dx = 0, direction = 1) {
  if (busy) return;
  const all = sheets();
  if (index === all.length - 1) { index = 0; render(); return; }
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
  if (all[index].petals) dropPetals();
}

tearButton.addEventListener("click", () => tear());

// Kéo ngang để xé; vuốt dọc vẫn cuộn trang bình thường.
let startX = null;
top_.addEventListener("pointerdown", (e) => {
  if (busy || !e.isPrimary || e.button || index === sheets().length - 1) return;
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

// Cánh mai, cánh đào rơi.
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
    color: Math.random() < .7 ? "#f8c924" : "#f29bb0",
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

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const params = new URLSearchParams();
  for (const key of ["den", "tu"]) if (data.get(key).trim()) params.set(key, data.get(key).trim());
  const url = `${location.origin}${location.pathname}#${params}`;
  $("link").value = url;
  $("result").hidden = false;
  try {
    await navigator.clipboard.writeText(url);
    $("status").textContent = "Đã sao chép link. Dán vào Zalo hoặc Messenger để gửi.";
  } catch {
    $("link").select();
    $("status").textContent = "Trình duyệt không cho sao chép tự động. Hãy giữ vào link ở trên để sao chép.";
  }
});
$("link").addEventListener("focus", (e) => e.target.select());

addEventListener("hashchange", () => { [to, from] = readNames(); index = 0; render(); });
render();
