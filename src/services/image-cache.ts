import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const maxBytes = 20 * 1024 * 1024;

// PlantUML 等服务返回的 URL 没有扩展名。按内容识别，避免保存错误页或登录页面。
function imageType(data: Buffer) {
  const header = data.subarray(0, 64);
  const signature = header.toString("hex");
  if (signature.startsWith("89504e470d0a1a0a")) return "png";
  if (signature.startsWith("ffd8ff")) return "jpg";
  if (signature.startsWith("00000100")) return "ico";
  const ascii = header.toString("latin1");
  if (/^GIF8[79]a/.test(ascii)) return "gif";
  if (/^RIFF....WEBP/s.test(ascii)) return "webp";
  if (/^....ftyp(?:avif|avis)/s.test(ascii)) return "avif";
  if (ascii.startsWith("BM")) return "bmp";
  const start = data.subarray(0, 16384).toString("utf8");
  if (/^\s*(?:(?:<\?xml[^>]*>|<!--[\s\S]*?-->|<!DOCTYPE svg[^>]*>)\s*)*<svg(?:\s|\/?>)/i.test(start)) {
    return "svg";
  }
  throw new Error("Expected an image, received invalid or unsupported data");
}

async function download(url: URL) {
  if (url.username || url.password) throw new Error("Image URLs must not contain credentials");
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
    headers: { Accept: "image/*" },
    credentials: "omit",
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error(`HTTP ${response.status}`);
  }
  if (Number(response.headers.get("content-length")) > maxBytes) {
    await response.body.cancel();
    throw new Error("Image exceeds 20 MiB");
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error("Image exceeds 20 MiB");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

async function saveImage(url: URL, cache: string, directory: string) {
  const key = createHash("sha256").update(url.href).digest("hex");
  const cached = join(cache, key);
  let data: Buffer;
  try {
    data = await readFile(cached);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    data = await download(url);
    imageType(data);
    await mkdir(cache, { recursive: true });
    await writeFile(cached, data);
  }
  const name = key.slice(0, 32) + "." + imageType(data);
  await mkdir(join(directory, "assets", "images"), { recursive: true });
  await writeFile(join(directory, "assets", "images", name), data);
  return "/assets/images/" + name;
}

/** 每次构建最多同时处理六张图片。缓存键包含查询参数，不包含 SVG 的片段标识。 */
export function createImageCache(work: string) {
  const cache = join(work, "cache", "images");
  const jobs = new Map<string, Promise<string>>();
  const slots = Array.from({ length: 6 }, () => Promise.resolve());
  let next = 0;
  return async (source: string, directory: string) => {
    const url = new URL(source.startsWith("//") ? "https:" + source : source);
    const fragment = url.hash;
    url.hash = "";
    const key = url.href;
    let job = jobs.get(key);
    if (!job) {
      const slot = next++ % slots.length;
      job = slots[slot].then(() => saveImage(url, cache, directory));
      jobs.set(key, job);
      slots[slot] = job.then(() => {}, () => {});
    }
    return await job + fragment;
  };
}
