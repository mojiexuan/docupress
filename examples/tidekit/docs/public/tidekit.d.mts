/** TideKit v1.0.0 的虚构站点编号。 */
export type StationId = "BAY01" | "ISL02";

export interface Station {
  id: StationId;
  name: string;
}

export interface TidePoint {
  /** 2026-06-18 北京时间，格式为 HH:mm。 */
  time: string;
  /** 模拟潮位，单位为米。 */
  height: number;
}

export function getStations(): Station[];

/** 返回从 00:00 到 23:00 的 24 条记录。 */
export function getTides(stationId: StationId): TidePoint[];

/** 返回非空序列中的最高和最低记录。并列时取先出现的记录。 */
export function getExtremes(series: readonly TidePoint[]): {
  high: TidePoint;
  low: TidePoint;
};
