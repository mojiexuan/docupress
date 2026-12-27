import { createMarkdown } from "markdown-it-docu-press";
import { createDomSink } from "markdown-it-docu-press/dom";
import { createTypewriter } from "markdown-it-docu-press/typewriter";
import mountChat from "virtual:chat-example";

const field = id => document.getElementById(id);
const input = field("source");
const preview = field("preview");
const play = field("play");
const reset = field("reset");
const fade = field("fade");
const merge = field("batch");
const md = play ? createMarkdown() : undefined;
let timer, stream;

function controls() {
  play.textContent = stream ? "停止回放" : "开始回放";
  fade.disabled = Boolean(stream);
  merge.disabled = Boolean(stream) || fade.checked;
}

function stop() {
  clearTimeout(timer);
  stream?.dispose();
  stream = undefined;
  controls();
}

function clearStats(status) {
  field("status").textContent = status;
  for (const id of ["chunks", "updates", "stable"]) field(id).textContent = "0";
}

function show() {
  stop();
  preview.innerHTML = md.render(input.value);
  clearStats("即时预览");
}

function replay() {
  if (stream) return show();
  const chars = Array.from(input.value);
  const smooth = fade.checked;
  let offset = 0, sent = 0, updates = 0;
  clearStats("接收中");
  preview.replaceChildren();
  const sink = smooth ? null : createDomSink(preview);
  function onUpdate(update) {
    sink?.(update);
    field("stable").textContent = String(update.stableLength);
    field("updates").textContent = String(++updates);
  }
  const current = smooth
    ? createTypewriter(md, preview, { onUpdate })
    : md.createStream({ debounceMs: merge.checked ? 32 : 0, onUpdate });
  stream = current;
  controls();

  // 淡入模式模拟忽快忽慢的网络。普通模式使用等距分片，便于比较防抖效果。
  const packets = [[36, 120], [8, 180], [15, 70], [18, 240], [10, 95]];
  const step = Math.max(1, Math.ceil(chars.length / 240));
  async function send() {
    if (stream !== current) return;
    const [size, delay] = smooth ? packets[sent % packets.length] : [step, 24];
    const chunk = chars.slice(offset, offset + size);
    try {
      if (chunk.length) {
        current.push(chunk.join(""));
        offset += chunk.length;
        field("chunks").textContent = String(++sent);
      }
      if (offset < chars.length) {
        timer = setTimeout(send, delay);
        return;
      }
      if (smooth) field("status").textContent = "淡入中";
      await current.end();
      if (stream === current) field("status").textContent = "回放完成";
    } catch (error) {
      if (stream !== current) return;
      field("status").textContent = "回放中断";
      console.error(error);
    }
    if (stream === current) stop();
  }
  send();
}

if (play) {
  play.addEventListener("click", replay);
  fade.addEventListener("change", controls);
  reset.addEventListener("click", () => {
    input.value = input.defaultValue;
    fade.checked = merge.checked = true;
    show();
  });
  input.addEventListener("input", show);
  window.addEventListener("pagehide", stop);
  play.disabled = reset.disabled = false;
  show();
} else if (document.querySelector(".chat-demo")) {
  mountChat();
  const question = field("question");
  const messages = field("messages");
  for (const button of document.querySelectorAll(".chat-prompts button")) {
    button.addEventListener("click", () => {
      if (field("send").disabled) return;
      question.value = button.textContent;
      question.form.requestSubmit();
    });
  }
  messages.setAttribute("aria-label", "对话记录");
  messages.setAttribute("role", "log");
  // 只有消息区域增高时才跟随滚动，无需在每个字符淡入时测量布局。
  const viewport = document.createElement("div");
  viewport.className = "chat-history";
  messages.before(viewport);
  viewport.append(messages);
  const observer = new ResizeObserver(() => { viewport.scrollTop = viewport.scrollHeight; });
  observer.observe(messages);
}
