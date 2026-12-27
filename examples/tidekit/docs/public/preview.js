// 普通脚本可以直接在 file:// 页面运行。数据与 SDK 的 BAY01 样本一致。
(() => {
  const values = [1.4, 1.85, 2.32, 2.68, 2.82, 2.65, 2.24, 1.72, 1.16, 0.7, 0.42, 0.48,
    0.8, 1.29, 1.86, 2.33, 2.55, 2.48, 2.08, 1.53, 1.02, 0.65, 0.54, 0.78];
  const byId = id => document.getElementById(id);
  const hour = byId("hour");
  const plot = hour.parentElement;
  const y = values.map(height => 120 - 38 * height);
  const slope = y.map((v, i) => {
    const previous = v - y[i - 1], next = y[i + 1] - v;
    return previous * next > 0 ? 2 * previous * next / (previous + next) : 0;
  });
  let path = "M0 " + y[0];
  for (let i = 1; i < y.length; i++) {
    const x = i * 40;
    path += ` C${x - 80/3} ${y[i-1] + slope[i-1]/3} ${x - 40/3} ${y[i] - slope[i]/3} ${x} ${y[i]}`;
  }
  byId("curve").setAttribute("d", path);
  byId("wash").setAttribute("d", path + " V120 H0 Z");

  function update() {
    const i = hour.valueAsNumber;
    const height = values[i].toFixed(2);
    const time = String(i).padStart(2, "0") + ":00";
    const trend = i && i < 23 && slope[i] === 0
      ? (values[i] > values[i-1] ? "高潮" : "低潮")
      : (values[i] > (values[i-1] ?? 0) ? "涨潮中" : "落潮中");
    byId("height").textContent = height;
    byId("moment").textContent = time;
    byId("trend").textContent = trend;
    hour.setAttribute("aria-valuetext", `${time}，${height} 米，${trend}`);
    plot.style.setProperty("--x", i / 23 * 100 + "%");
    plot.style.setProperty("--y", y[i] / 120 * 100 + "%");
  }
  hour.addEventListener("input", update);
  hour.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const box = plot.getBoundingClientRect();
    hour.value = Math.round((event.clientX - box.left) / box.width * 23);
    update();
  });
  update();
})();
