// 網頁版呼叫 AI：使用者自備 API key（只存在這台裝置的瀏覽器），可以選 Claude 或 Gemini。
// 介面跟 artifact 的 sample 一樣：
//   sample(輸入, { onText, signal, webSearch, images, effort, model, modelTier }) -> { text, sources, modelApplied }
//   sample.json(輸入, 同上) -> 解析好的 JSON
//   sample.limits() -> { webSearch, images }
// 輸入可以是一段文字，或對話陣列 [{ role: "user" | "assistant", content: "..." }]。

const ANTHROPIC_SDK = "https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.25.0/+esm";
const GENAI_SDK = "https://cdn.jsdelivr.net/npm/@google/genai@3.12.0/+esm";
const STORE = "jh-ai";

// 「我的檔案」的模型等級對應到各家的模型
export const TIERS = {
  claude: { complex: "claude-fable-5-2", default: "claude-opus-5-6", quick: "claude-haiku-5-5" },
  gemini: { complex: "gemini-3.1-pro-preview", default: "gemini-3.8-flash", quick: "gemini-3.5-flash-lite" },
};
export const PROVIDERS = {
  claude: { name: "Claude", keyUrl: "https://platform.claude.com/settings/keys", prefix: "claude-" },
  gemini: { name: "Gemini", keyUrl: "https://aistudio.google.com/apikey", prefix: "gemini-" },
};

const err = (code, message) => Object.assign(new Error(message || code), { code });

export function loadConfig() {
  try {
    const c = JSON.parse(localStorage.getItem(STORE) || "{}");
    return { provider: c.provider === "gemini" ? "gemini" : "claude", keys: c.keys && typeof c.keys === "object" ? c.keys : {} };
  } catch {
    return { provider: "claude", keys: {} };
  }
}
export function saveConfig(c) {
  localStorage.setItem(STORE, JSON.stringify({ provider: c.provider, keys: c.keys }));
}

function pickModel(provider, opts) {
  const m = String(opts.model || "");
  if (m && m.startsWith(PROVIDERS[provider].prefix)) return { model: m, fromTier: false };
  const tier = TIERS[provider][opts.modelTier] ? opts.modelTier : "default";
  return { model: TIERS[provider][tier], fromTier: true };
}

export async function toBase64(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}
export const IMG_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

export function asTurns(input) {
  if (typeof input === "string") return [{ role: "user", content: input }];
  const turns = (Array.isArray(input) ? input : []).map((t) => ({ role: t.role === "assistant" ? "assistant" : "user", content: String(t.content ?? "") }));
  if (!turns.length || turns[0].role !== "user") turns.unshift({ role: "user", content: "（開始）" });
  return turns;
}

export function parseJson(text) {
  const t = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(t); } catch {}
  const starts = ["{", "["].map((c) => t.indexOf(c)).filter((i) => i >= 0);
  const i = starts.length ? Math.min(...starts) : -1;
  const j = Math.max(t.lastIndexOf("}"), t.lastIndexOf("]"));
  if (i >= 0 && j > i) try { return JSON.parse(t.slice(i, j + 1)); } catch {}
  throw err("invalid_json");
}

// ── Claude ──
let anthropicMod = null;
async function claudeSample(key, model, input, opts, { json } = {}) {
  anthropicMod ||= await import(ANTHROPIC_SDK);
  const Anthropic = anthropicMod.default;
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });

  const turns = asTurns(input);
  const messages = turns.map((t) => ({ role: t.role, content: t.content }));
  const images = (opts.images || []).filter((b) => IMG_TYPES.includes(b?.type)).slice(0, 4);
  if (images.length) {
    const blocks = [];
    for (const b of images) blocks.push({ type: "image", source: { type: "base64", media_type: b.type, data: await toBase64(b) } });
    messages[messages.length - 1] = { role: messages.at(-1).role, content: [...blocks, { type: "text", text: messages.at(-1).content }] };
  }

  const params = { model, max_tokens: 64000, messages };
  // effort 只有較新的模型接受；Opus 5.6 / Sonnet 5.6 / Haiku 5.5 預設是 medium
  if (/^claude-(fable|mythos|opus-5|sonnet-5|haiku-5|opus-4-[5-8])/.test(model)) params.output_config = { effort: ["low", "medium", "high"].includes(opts.effort) ? opts.effort : "medium" };
  // 被安全機制擋下時，由伺服器自動改用適合的模型接著做
  if (/^claude-(fable-5|opus-5|sonnet-5-[56])/.test(model)) Object.assign(params, { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
  if (opts.webSearch) params.tools = [{ type: "web_search_20260318", name: "web_search", max_uses: 8 }];

  let text = "";
  const sources = new Map();
  let used = model;
  try {
    for (let turn = 0; turn < 6; turn++) {
      const stream = client.beta.messages.stream(params, { signal: opts.signal });
      stream.on("text", (delta) => { text += delta; if (!json) opts.onText?.({ text }); });
      const msg = await stream.finalMessage();
      used = msg.model || used;
      for (const b of msg.content) {
        if (b.type === "text") for (const c of b.citations || []) if (c.type === "web_search_result_location" && c.url) sources.set(c.url, { url: c.url, title: c.title || c.url });
        if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content) if (r.url && !sources.has(r.url)) sources.set(r.url, { url: r.url, title: r.title || r.url });
      }
      if (msg.stop_reason === "refusal") throw err("refused");
      if (msg.stop_reason === "pause_turn") { params.messages = [...params.messages, { role: "assistant", content: msg.content }]; continue; }
      break;
    }
  } catch (e) {
    throw claudeError(anthropicMod.default, e, opts.signal);
  }
  if (!text.trim()) throw err("empty_completion");
  return { text, sources: [...sources.values()], modelApplied: used };
}

function claudeError(A, e, signal) {
  if (e?.code) return e;
  if (signal?.aborted || e instanceof A.APIUserAbortError) return err("cancelled");
  if (e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError) return err("auth_failed", e.message);
  if (e instanceof A.NotFoundError) return err("model_not_found", e.message);
  if (e instanceof A.RateLimitError) return err("rate_limited", e.message);
  if (e instanceof A.APIConnectionError) return err("network", e.message);
  if (e instanceof A.APIError) return err("api_error", e.error?.error?.message || e.message);
  return err("api_error", e?.message || String(e));
}

// ── Gemini ──
let genaiMod = null;
async function geminiSample(key, model, input, opts, { json } = {}) {
  genaiMod ||= await import(GENAI_SDK);
  const ai = new genaiMod.GoogleGenAI({ apiKey: key });

  const turns = asTurns(input);
  const contents = turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] }));
  const images = (opts.images || []).filter((b) => IMG_TYPES.includes(b?.type)).slice(0, 4);
  for (const b of images) contents.at(-1).parts.unshift({ inlineData: { mimeType: b.type, data: await toBase64(b) } });

  const config = { abortSignal: opts.signal || undefined };
  if (opts.webSearch) config.tools = [{ googleSearch: {} }];
  else if (json) config.responseMimeType = "application/json"; // 搜尋工具不能和 JSON 模式同時用

  let text = "";
  const sources = new Map();
  try {
    const stream = await ai.models.generateContentStream({ model, contents, config });
    for await (const chunk of stream) {
      const t = chunk.text;
      if (t) { text += t; if (!json) opts.onText?.({ text }); }
      const cand = chunk.candidates?.[0];
      for (const g of cand?.groundingMetadata?.groundingChunks || []) if (g.web?.uri && !sources.has(g.web.uri)) sources.set(g.web.uri, { url: g.web.uri, title: g.web.title || g.web.uri });
      if (["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(cand?.finishReason) || chunk.promptFeedback?.blockReason) throw err("refused");
    }
  } catch (e) {
    throw geminiError(e, opts.signal);
  }
  if (!text.trim()) throw err("empty_completion");
  return { text, sources: [...sources.values()], modelApplied: model };
}

function geminiError(e, signal) {
  if (e?.code && typeof e.code === "string") return e;
  if (signal?.aborted || e?.name === "AbortError") return err("cancelled");
  if (genaiMod && e instanceof genaiMod.ApiError) {
    // 金鑰錯誤時 Gemini 回 400，只能從錯誤內容的 API_KEY_INVALID 判斷
    if (e.status === 401 || e.status === 403 || (e.status === 400 && /API_KEY_INVALID|API key not valid/i.test(e.message))) return err("auth_failed", e.message);
    if (e.status === 404) return err("model_not_found", e.message);
    if (e.status === 429) return err("rate_limited", e.message);
    return err("api_error", e.message);
  }
  if (e instanceof TypeError) return err("network", e.message);
  return err("api_error", e?.message || String(e));
}

// ── 對外的 sample ──
export function makeAi() {
  async function call(input, opts = {}, extra) {
    const cfg = loadConfig();
    const key = cfg.keys[cfg.provider];
    if (!key) throw err("no_api_key");
    const run = cfg.provider === "gemini" ? geminiSample : claudeSample;
    const { model, fromTier } = pickModel(cfg.provider, opts);
    try {
      return await run(key, model, input, opts, extra);
    } catch (e) {
      // 等級對應的預覽版模型可能已經下架：改用標準等級再試一次
      const fallback = TIERS[cfg.provider].default;
      if (e.code === "model_not_found" && fromTier && model !== fallback) return run(key, fallback, input, opts, extra);
      throw e;
    }
  }
  const sample = (input, opts) => call(input, opts);
  sample.json = async (input, opts = {}) => parseJson((await call(input, opts, { json: true })).text);
  sample.limits = async () => ({ webSearch: true, images: true });
  return sample;
}

// 設定畫面用：列出這把 key 能用的模型
export async function listModels(provider, key) {
  if (provider === "gemini") {
    genaiMod ||= await import(GENAI_SDK);
    const ai = new genaiMod.GoogleGenAI({ apiKey: key });
    const out = [];
    try {
      for await (const m of await ai.models.list()) {
        const id = String(m.name || "").replace(/^models\//, "");
        if (/^gemini-/.test(id) && (m.supportedActions || []).includes("generateContent")) out.push(id);
      }
    } catch (e) { throw geminiError(e); }
    return out;
  }
  anthropicMod ||= await import(ANTHROPIC_SDK);
  const client = new anthropicMod.default({ apiKey: key, dangerouslyAllowBrowser: true });
  const out = [];
  try {
    for await (const m of client.models.list()) out.push(m.id);
  } catch (e) { throw claudeError(anthropicMod.default, e); }
  return out;
}
