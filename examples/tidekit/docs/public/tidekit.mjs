// TideKit v1.0.0 · 2026-06-18 北京时间，逐小时潮位（米）。数据纯属虚构，仅用于程序演示。
const stations = [
  {
    id: "BAY01",
    name: "月湾",
    heights: [
      1.4, 1.85, 2.32, 2.68, 2.82, 2.65, 2.24, 1.72, 1.16, 0.7, 0.42, 0.48,
      0.8, 1.29, 1.86, 2.33, 2.55, 2.48, 2.08, 1.53, 1.02, 0.65, 0.54, 0.78,
    ],
  },
  {
    id: "ISL02",
    name: "灯塔岛",
    heights: [
      0.96, 1.37, 1.82, 2.22, 2.49, 2.61, 2.48, 2.18, 1.72, 1.21, 0.78, 0.55,
      0.61, 0.91, 1.36, 1.89, 2.28, 2.45, 2.34, 2.01, 1.55, 1.09, 0.76, 0.63,
    ],
  },
];

export function getStations() {
  return stations.map(({ id, name }) => ({ id, name }));
}

export function getTides(stationId) {
  const station = stations.find(({ id }) => id === stationId);
  if (!station) throw new RangeError("未知站点 " + stationId);
  return station.heights.map((height, hour) => ({
    time: String(hour).padStart(2, "0") + ":00",
    height,
  }));
}

export function getExtremes(series) {
  if (!Array.isArray(series)) throw new TypeError("请传入潮位记录数组");
  if (series.length === 0) throw new RangeError("至少需要一条潮位记录");
  let high = series[0];
  let low = series[0];
  for (const point of series) {
    if (typeof point?.time !== "string" || !Number.isFinite(point.height)) {
      throw new TypeError("潮位记录需要时间和数值高度");
    }
    if (point.height > high.height) high = point;
    if (point.height < low.height) low = point;
  }
  return { high, low };
}
