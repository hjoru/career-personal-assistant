// 網頁版才有的畫面：「我的檔案」最上面的 AI 設定（選 Claude / Gemini、貼 API key）、資料備份，
// 還沒設定 key 時的提醒，以及藏起 artifact 才能用的功能（靠 Claude in Chrome 寫回資料庫的那些）。
import { loadConfig, saveConfig, listModels, PROVIDERS, TIERS } from "./ai.js";

const $ = (id) => document.getElementById(id);
const t = (s, v) => window.JH_I18N?.t?.(s, v) ?? s;

const BACKUP = `
  <details style="margin-top:14px;background:var(--sunk);border-radius:18px;padding:14px 16px">
    <summary style="cursor:pointer;font-weight:700">備份資料</summary>
    <p class="cap" style="margin:8px 0 10px">資料只存在這個瀏覽器裡。換電腦或清除瀏覽器資料之前，請先匯出備份；附件的原始檔不會包含在備份裡。</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" type="button" id="web-export">匯出備份</button><label class="btn sm" for="web-import" style="cursor:pointer">匯入備份</label><input type="file" id="web-import" hidden accept=".json,application/json"><span class="cap" id="web-backup-status" style="margin:0"></span></div>
  </details>`;

// Gemini Canvas 版：AI 由 Canvas 提供，沒有 key 和模型可以設定
const CANVAS_CARD = `
<div class="card sec" id="web-ai-card">
  <div class="card-head" style="margin-bottom:8px"><span class="tile t2" aria-hidden="true">✦</span><div><h2>AI 設定</h2><p class="cap">這個版本在 Gemini Canvas 裡執行，由 Canvas 代為呼叫 Gemini，不用 API key，用的是你登入的 Gemini 帳號。模型由 Canvas 決定，不能指定。</p></div></div>
  <p class="notice hidden" id="web-memory">這個環境不能存資料：關掉或重新整理頁面，資料就會不見。請常用下面的「匯出備份」存一份，下次打開時再匯入。</p>
${BACKUP}
</div>`;

const CARD = `
<div class="card sec" id="web-ai-card">
  <div class="card-head" style="margin-bottom:8px"><span class="tile t2" aria-hidden="true">✦</span><div><h2>AI 設定</h2><p class="cap">網頁版用你自己的 API key 呼叫 AI，費用由你的 API 帳戶支付。key 只存在這台裝置的瀏覽器裡，不會存進資料庫，也不會傳到 AI 服務以外的地方。</p></div></div>
  <div class="form">
    <label class="f">AI 服務<select id="web-provider"><option value="claude">Claude（Anthropic）</option><option value="gemini">Gemini（Google）</option></select></label>
    <label class="f">API key<input type="password" id="web-key" autocomplete="off" spellcheck="false" placeholder="貼上你的 API key"></label>
  </div>
  <p class="cap" style="margin:10px 0 0"><a id="web-key-link" target="_blank" rel="noopener noreferrer"></a></p>
  <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="btn pri" type="button" id="web-save">儲存並測試</button><button class="btn" type="button" id="web-clear">刪除這台裝置上的 key</button><span class="cap" id="web-status" style="margin:0"></span></div>
${BACKUP}
</div>`;

export function mountSettings({ exportAll, importAll, persistent = true }, { canvas = false } = {}) {
  const md = $("md-card");
  if (!md || $("web-ai-card")) return;
  if (canvas) {
    md.insertAdjacentHTML("beforebegin", CANVAS_CARD);
    md.classList.add("hidden");
    $("web-memory").classList.toggle("hidden", persistent);
    hideArtifactOnly();
    mountBackup(exportAll, importAll);
    return;
  }
  md.insertAdjacentHTML("beforebegin", CARD);

  // 我的檔案的說明：資料存在瀏覽器，不是 artifact
  const lede = md.closest("section")?.querySelector(".lede");
  if (lede) lede.textContent = "上傳履歷、寫下想找的工作，每週目標、職缺推薦、公司研究後的面試準備和模擬面試都會以這份檔案為依據。資料存在這台裝置的瀏覽器裡。";

  // 還沒設定 key 的提醒
  const offline = $("offline");
  if (offline) offline.insertAdjacentHTML("afterend", `<p class="notice hidden" id="web-nokey">還沒設定 AI：到「我的檔案」最上面的 AI 設定，貼上你的 Claude 或 Gemini API key，才能使用分析和模擬面試。 <a href="#setup">前往設定</a></p>`);

  hideArtifactOnly();

  // 「指定模型」選單：Claude 用原本的選項，Gemini 換成 Gemini 的
  const pick = $("st-model-pick");
  const claudeOptions = pick ? pick.innerHTML : "";
  function modelOptions(provider, ids) {
    if (!pick) return;
    if (provider === "claude" && !ids) { pick.innerHTML = claudeOptions; return; }
    const keep = [...pick.options].filter((o) => o.value === "" || o.value === "custom").map((o) => o.outerHTML);
    const list = ids?.length ? ids : Object.values(TIERS[provider]);
    pick.innerHTML = keep[0] + list.map((id) => `<option value="${id}">${id}</option>`).join("") + (keep[1] || "");
    pick.dispatchEvent(new Event("jh-options"));
  }

  const cfg = loadConfig();
  function render() {
    $("web-provider").value = cfg.provider;
    $("web-key").value = cfg.keys[cfg.provider] || "";
    const p = PROVIDERS[cfg.provider];
    const link = $("web-key-link");
    link.href = p.keyUrl;
    link.textContent = t("取得 {0} API key", [p.name]);
    $("web-nokey")?.classList.toggle("hidden", !!cfg.keys[cfg.provider]);
  }
  render();
  modelOptions(cfg.provider);

  $("web-provider").addEventListener("change", (e) => {
    cfg.provider = e.target.value;
    saveConfig(cfg);
    render();
    modelOptions(cfg.provider);
    $("web-status").textContent = cfg.keys[cfg.provider] ? "" : t("貼上 {0} 的 API key 後按「儲存並測試」。", [PROVIDERS[cfg.provider].name]);
  });
  $("web-save").addEventListener("click", async () => {
    const key = $("web-key").value.trim();
    const st = $("web-status");
    if (!key) return (st.textContent = t("先貼上 API key。"));
    cfg.keys[cfg.provider] = key;
    saveConfig(cfg);
    render();
    st.textContent = t("測試中…");
    try {
      const ids = await listModels(cfg.provider, key);
      modelOptions(cfg.provider, ids.length ? ids : null);
      st.textContent = t("可以使用。這把 key 有 {0} 個模型可以選，可以在下面的「指定模型」挑。", [ids.length]);
    } catch (e) {
      st.textContent = e.code === "auth_failed" ? t("這把 key 不能用：可能打錯、過期或沒有權限。") : e.code === "network" ? t("連不上 AI 服務，請檢查網路。") : t("測試失敗：{0}", [e.message || e.code]);
    }
  });
  $("web-clear").addEventListener("click", () => {
    delete cfg.keys[cfg.provider];
    saveConfig(cfg);
    render();
    $("web-status").textContent = t("已刪除。");
  });

  mountBackup(exportAll, importAll);
}

function mountBackup(exportAll, importAll) {
  $("web-export").addEventListener("click", async () => {
    const data = await exportAll();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `career-assistant-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    $("web-backup-status").textContent = t("已匯出。");
  });
  $("web-import").addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const st = $("web-backup-status");
    if (!confirm(t("匯入會覆蓋同一筆的資料，確定要匯入嗎？"))) return;
    try {
      const n = await importAll(JSON.parse(await f.text()));
      st.textContent = t("匯入了 {0} 筆資料。", [n]);
    } catch (err) {
      st.textContent = t("匯入失敗：{0}", [err.message || err.code]);
    }
  });
}

// 藏起只有 claude.ai artifact 能用的功能：它們靠 Claude in Chrome 把資料寫回 artifact 的資料庫
function hideArtifactOnly() {
  for (const h of document.querySelectorAll(".card h2")) {
    if (h.textContent.trim() === "從 LeetCode 自動同步") h.closest(".card")?.classList.add("hidden");
  }
  $("ci-links")?.parentElement?.classList.add("hidden");
  $("ls-chrome")?.closest("div[style]")?.classList.add("hidden");
}
