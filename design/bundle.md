<!-- 自動產生，請改 design/SKILL.md 或 skills/*/SKILL.md 後執行 node scripts/build-design-bundle.mjs -->

> 這是合併版：前面是設計稿，最後的「附錄：功能 skill」是全部 14 個功能 skill，不用另外上傳。使用方式：上傳這個檔案，說「請照設計稿做第 1 階段」。

---
name: career-assistant-design-spec
description: 職涯秘書（Career Personal Assistant）的設計稿與功能規格。給 Gemini Canvas 等會「生成 app」的 AI 照著重做一套：同樣的視覺風格、同樣的功能、同樣的個資保護。使用者貼上這份文件並說「請做第 N 階段」時使用。
---

# 職涯秘書：設計稿與功能規格

你要在 Canvas 裡重做「職涯秘書」：一個單頁的個人職涯助理，幫使用者找職缺、分析職缺、研究公司、模擬面試、追蹤投遞，在職時記錄工作戰績、復盤重要面談。所有資料存在使用者自己的瀏覽器，送給 AI 之前先把個資換成代號。

這份文件分成：做法規則、視覺設計、技術骨架（AI 呼叫、儲存、個資保護）、九個頁面的功能、AI 指示、分階段做法與驗收。**一次只做使用者指定的階段**，做完照該階段的驗收清單自己檢查一遍。

---

## 0. 做法規則（一定要遵守）

1. **單一 HTML 檔，原生 JavaScript**。不要用 React、Vue、Tailwind 或任何 CSS 框架。樣式只用第 1 節給的 CSS，可以補充，但不要改變變數的值。
2. **風格照第 1 節**：淺灰背景、白色圓角卡片、深藍主色、橘色強調色、Inter 字型。不要做側欄、不要用紫色或漸層彩色背景、不要加 emoji 當圖示（用簡單的線條 SVG）。
3. **介面文字用繁體中文（台灣用語）**，語氣平實、具體，不要行銷用語。
4. **每次修改都在同一個 Canvas 上加功能，保留前面階段做好的東西**。不要刪掉或簡化已經存在的功能。
5. **不做**：Gmail、Google 試算表、LinkedIn 自動抓取、瀏覽器擴充功能。需要外部帳號的功能一律不做。
6. **所有送給 AI 的文字都先經過第 4 節的個資遮罩**，AI 回覆再換回原文。沒有例外。
7. **不要編造使用者的經歷**：AI 指示裡要寫明「履歷沒寫的就說沒寫，不要編」。

---

## 1. 視覺設計

### 1.1 設計變數與基本元件（照抄這段 CSS）

```css
:root{color-scheme:light;
  --bg:#eff0f3;--card:#ffffff;--sunk:#f4f5f7;--line:#e8e9ed;
  --fg:#14161a;--muted:#8a8f99;--sub:#5d626c;
  --navy:#1d2a44;--blue:#5b7cba;--tan:#d6b48a;--orange:#ff5a1f;--orange-ink:#e2490f;
  --ok:#1f9d5b;--bad:#e5484d;--track:#e9eaee;
  --sans:Inter,"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;
  --cap:13px;--r:22px;--r-sm:14px;--shadow:0 1px 2px rgba(20,22,26,.04)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 var(--sans);-webkit-font-smoothing:antialiased}
h1{font-weight:700;font-size:clamp(26px,4vw,32px);letter-spacing:-.02em;line-height:1.15;margin:0 0 4px}
h2{font-size:17px;font-weight:700;letter-spacing:-.01em;margin:0 0 2px;line-height:1.3}
h3{font-size:15px;font-weight:700;margin:0 0 2px}
a{color:var(--navy)}
button,input,select,textarea{font:inherit;color:inherit}
input,select,textarea{font-size:16px;min-height:44px;padding:9px 16px;border:0;border-radius:999px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}
textarea{width:100%;min-height:110px;border-radius:var(--r-sm);line-height:1.6}
:focus-visible{outline:2px solid var(--orange);outline-offset:2px}
.btn{min-height:40px;padding:8px 18px;border:0;border-radius:999px;background:var(--card);box-shadow:var(--shadow);cursor:pointer;white-space:nowrap;font-size:14px;font-weight:600;color:var(--fg);display:inline-flex;align-items:center;gap:6px}
.card .btn:not(.pri),.kpi .btn:not(.pri){background:var(--sunk);box-shadow:none}
.btn:hover:not(:disabled){background:var(--line)}
.btn:disabled{opacity:.4;cursor:default}
.btn.pri{background:var(--orange);color:#fff}.btn.pri:hover:not(:disabled){background:var(--orange-ink)}
.btn.sm{min-height:32px;padding:4px 14px;font-size:13px}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.strip{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px)}
.strip-in{max-width:1180px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:12px}
.brand{display:flex;align-items:center;gap:10px;margin-right:auto}
.logo{width:38px;height:38px;border-radius:11px;background:var(--fg);color:var(--bg);display:grid;place-items:center;font-weight:800;font-size:17px}
.brand small{display:block;font-size:12px;color:var(--muted);line-height:1.2}.brand b{display:block;font-size:16px;line-height:1.2}
nav{display:flex;gap:2px;background:var(--card);padding:5px;border-radius:999px;box-shadow:var(--shadow);overflow-x:auto;scrollbar-width:none}
nav a{flex:none;color:var(--sub);text-decoration:none;padding:7px 10px;border-radius:999px;font-size:14px;font-weight:600;min-height:38px;display:flex;align-items:center;gap:7px}
nav a svg{width:18px;height:18px}
nav a:hover{color:var(--fg)}nav a[aria-current=page]{background:var(--fg);color:var(--bg)}
main{max-width:1180px;margin:0 auto;padding:12px 20px 96px}
section[data-view]{display:none}section[data-view].on{display:block}
.lede{color:var(--sub);max-width:60em;margin:0;line-height:1.65}
.cap{font-size:var(--cap);color:var(--muted);margin:0 0 14px}
.notice{background:var(--card);border-radius:var(--r-sm);padding:14px 18px;margin:14px 0;font-size:14px;display:flex;gap:10px;align-items:center}
.notice::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--orange);flex:none}
.sec{margin-top:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px}
.card{background:var(--card);border-radius:var(--r);padding:20px 22px;box-shadow:var(--shadow)}
.card-head{display:flex;align-items:flex-start;gap:10px;margin-bottom:12px}.card-head>div{flex:1}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:20px}
.kpi{background:var(--card);border-radius:var(--r);padding:18px 20px;display:flex;flex-direction:column;gap:4px;box-shadow:var(--shadow)}
.kpi .l{font-size:var(--cap);color:var(--muted);font-weight:500}
.kpi .n{font-size:34px;font-weight:700;letter-spacing:-.03em;line-height:1.1;font-variant-numeric:tabular-nums}
.kpi .s{font-size:12.5px;color:var(--muted)}
.kpi.orange{background:var(--orange);color:#fff}.kpi.orange .l,.kpi.orange .s{color:rgba(255,255,255,.85)}
.hero{color:#fff;border-radius:var(--r);padding:22px 24px;display:flex;flex-direction:column;gap:10px;
  background:repeating-linear-gradient(135deg,rgba(255,255,255,.045) 0 2px,transparent 2px 9px),linear-gradient(160deg,#25324f,#141b2c)}
.hero .n{font-size:clamp(44px,6vw,58px);font-weight:700;letter-spacing:-.04em;line-height:1}
.meter{height:6px;border-radius:99px;background:var(--track);overflow:hidden}.meter i{display:block;height:100%;background:var(--navy);border-radius:99px}
.tabs{display:flex;gap:4px;background:var(--sunk);padding:4px;border-radius:999px;flex-wrap:wrap}
.tabs button{border:0;background:transparent;border-radius:999px;padding:7px 14px;font:600 13.5px/1 var(--sans);color:var(--sub);cursor:pointer}
.tabs button[aria-selected=true]{background:var(--fg);color:var(--bg)}
.tabs small{margin-left:6px;opacity:.7;font-weight:500}
.list{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.list li{display:flex;gap:12px;align-items:center;padding:10px 0;flex-wrap:wrap}.list li+li{border-top:1px solid var(--line)}
.tile{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;color:#fff;font-weight:700;font-size:15px;background:var(--navy)}
.tile.t2{background:var(--blue)}.tile.t3{background:var(--tan);color:#3b2b17}.tile.t4{background:var(--orange)}
.tile.soft{background:color-mix(in srgb,var(--blue) 16%,transparent);color:var(--navy)}
.li-main{flex:1;min-width:140px}.li-main b{display:block;font-weight:700;font-size:15px;line-height:1.3}
.li-main small{display:block;font-size:12.5px;color:var(--muted);line-height:1.4}
.lab,.verdict{font-size:12px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap;background:var(--sunk);color:var(--sub)}
.lab.ready{background:var(--orange);color:#fff}.lab.applied{background:var(--navy);color:#fff}.lab.dismissed{color:var(--muted)}
.verdict.v1{background:color-mix(in srgb,var(--ok) 15%,transparent);color:var(--ok)}
.verdict.v2{background:color-mix(in srgb,var(--tan) 30%,transparent);color:#8a5a1c}
.verdict.v3{background:color-mix(in srgb,var(--bad) 12%,transparent);color:var(--bad)}
.empty{color:var(--muted);font-size:14px;padding:14px 0}
.prompt{white-space:pre-wrap;background:var(--sunk);border-radius:14px;padding:12px 14px;font-size:13px;max-height:260px;overflow:auto}
dialog{border:0;border-radius:24px;padding:22px;width:min(720px,calc(100vw - 24px));box-shadow:0 30px 80px rgba(0,0,0,.3)}
dialog::backdrop{background:rgba(15,20,35,.45)}
@media(max-width:860px){
  .kpis{grid-template-columns:repeat(2,1fr)}
  nav{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;max-width:calc(100vw - 20px);z-index:6;box-shadow:0 8px 30px rgba(20,22,26,.14)}
  nav a{width:42px;height:42px;padding:0;justify-content:center}nav a span{display:none}
}
```

字型：`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+TC:wght@400;500;700;900&display=swap">`

### 1.2 版面

- **頂部**（`.strip`，捲動時黏在上方）：左邊是品牌（黑底白字的方塊 logo「C」，旁邊兩行字：小字依時段顯示「早安／午安／晚安／深夜了」，大字「職涯秘書」），中間是分頁導覽（白色膠囊，目前頁面是黑底白字），右邊是「EN／中文」切換按鈕（第 6 階段才做功能，前面先放按鈕）。
- **手機**（寬度 860px 以下）：導覽變成畫面底部浮動的圓角膠囊，只顯示圖示。
- **每一頁**：上方是 `h1` 標題加一段 `.lede` 說明，下面是一張張 `.card`。卡片標題區用 `.card-head`：左邊一個 40px 的 `.tile` 圖示方塊，右邊 `h2` 和一行 `.cap` 說明。
- **主要按鈕**一頁最多一兩個用橘色 `.btn.pri`，其他用一般 `.btn`。
- **狀態標籤**用 `.lab`（可投遞＝橘、已投遞＝深藍、其他＝淺灰），**AI 結論**用 `.verdict`（推薦投遞＝綠 v1、可以投＝棕 v2、不建議＝紅 v3）。
- **AI 產生的長文**用 Markdown 顯示（可以用 marked.js：`https://cdn.jsdelivr.net/npm/marked/marked.min.js`；載入失敗就把換行轉成 `<br>` 顯示純文字）。
- **右下角**一顆橘色浮動按鈕「✦ AI 幫我填」（第 6 階段做功能）。
- **空狀態**一律寫清楚下一步，例如「還沒有職缺。按『＋ 加一個職缺』貼上職缺描述。」

### 1.3 九個分頁（順序與圖示）

| 分頁 | 路由 | 圖示（線條 SVG） |
|---|---|---|
| 總覽 | `#overview` | 房子 |
| 每週目標 | `#plan` | 勾選清單 |
| 技能練習 | `#leetcode` | `</>` |
| 工作戰績 | `#wins` | 獎盃 |
| 機會追蹤 | `#pipeline` | 看板直條 |
| 重要面談復盤 | `#retro` | 逆時針箭頭 |
| 職缺與公司 | `#company` | 大樓 |
| 模擬演練 | `#practice` | 麥克風 |
| 我的檔案 | `#setup` | 人像 |

用 `location.hash` 切換：每頁是一個 `<section data-view="overview">`，目前的加上 `.on`，導覽連結加 `aria-current="page"`。

---

## 2. 技術骨架：呼叫 AI（Gemini Canvas）

在 Canvas 裡呼叫 Gemini 不需要使用者的 API key。照下面的寫法，`apiKey` 留空字串，模型用 Canvas 平常使用的 Gemini 模型（你自己知道是哪個，填進 `MODEL`）。

```js
const apiKey = "";
const MODEL = "（填 Canvas 預設使用的 Gemini 模型名稱）";

// prompt：字串，或對話陣列 [{role:"user"|"model", text:"..."}]
// opts.json：要求回 JSON；opts.search：用 Google 搜尋（失敗就不搜尋再試一次）
async function callAI(prompt, opts = {}) {
  const masker = createMasker();                 // 第 4 節
  const turns = typeof prompt === "string" ? [{ role: "user", text: prompt }] : prompt;
  let contents = turns.map((t) => ({ role: t.role, parts: [{ text: masker.mask(t.text) }] }));
  if (masker.size()) contents[0].parts[0].text += "\n\n" + PII_NOTE;   // 請 AI 照抄代號
  if (settings.pii.preview) await showPreview(masker, contents);     // 使用者按「取消」就丟出錯誤，不送出
  const body = { contents };
  if (opts.json) body.generationConfig = { responseMimeType: "application/json" };
  if (opts.search) body.tools = [{ google_search: {} }];
  let res = await post(body);
  if (!res.ok && opts.search) { delete body.tools; res = await post(body); }
  if (!res.ok) throw new Error("AI 沒有回應（HTTP " + res.status + "）");
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  const sources = (data.candidates?.[0]?.groundingMetadata?.groundingChunks || []).map((g) => g.web).filter(Boolean);
  const restored = masker.unmask(text);
  return opts.json ? masker.unmaskDeep(parseJSON(restored)) : { text: restored, sources };
}
const post = (body) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
  { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
```

- `parseJSON`：先直接 `JSON.parse`；失敗就去掉 ```json 圍欄、取第一個 `{` 或 `[` 到最後一個 `}` 或 `]` 再試。
- 每個 AI 按鈕：按下去就變成不能按、旁邊顯示進度（「正在讀你的履歷…」），完成或失敗都要恢復按鈕，失敗時顯示錯誤原因。
- 每次呼叫怎麼組指示，見第 6 節。

---

## 3. 技術骨架：儲存

- 全部資料存在 `localStorage` 的一個鍵 `jh-canvas-v1`，內容是一個 JSON 物件：

```js
{
  settings: { target: {roles, level, location, salary, industries, avoid}, pii: {on:true, preview:false, names:[], terms:[]} },
  resume: { text, fileName, uploadedAt },
  profile: "求職檔案摘要（Markdown）",
  jobs: [ {id, company, title, url, location, salary, jd, source:"manual", foundAt, status:"new|saved|ready|applied|dismissed|deleted", score, reason} ],
  fits: { "<公司|職稱>": {fit, verdict, summary, role, match:[], gaps:[], keywords:[], resumeTips:[], stories:[], prep:[], redFlags:[], ask:[], updatedAt} },
  apps: [ {id, company, role, link, date, stage, status, next, nextAt, note, updatedAt} ],
  briefs: { "<公司>": {md, sources:[], updatedAt} },
  preps: { "<公司|職稱>": {md, questions:[{category, question, hint, source}], updatedAt} },
  practice: [ {id, company, role, interviewer, strictness, focus, lang, turns:[{role, text, at}], status:"active|paused|done", feedback, score, createdAt} ],
  retros: [ {id, title, kind, company, date, notes, result, createdAt} ],
  wins: [ {id, date, raw, title, category, impact, star:{s,t,a,r}, bullet, bulletEn, skills:[], fits:[], missing:[]} ],
  tracker: { items:[{id, task, target}], weeks:{ "<週一日期>": { "<item id>": 完成數 } } },
  plan: { slots:[{day, time, task, hours, lc}] },
  leetcode: [ {slug, title, difficulty, topic, attempts:[{date, result:"solved|hint|failed", note, code, review}], nextReview} ]
}
```

- 讀寫包一層 `load()`／`save()`。`localStorage` 不能用（丟出錯誤）時改放記憶體，並在畫面上方顯示 `.notice`：「這個環境不能存資料，關掉頁面就會不見，請常用『我的檔案 → 匯出備份』。」
- **我的檔案**要有「匯出備份」（下載 JSON 檔）和「匯入備份」（讀 JSON 檔，確認後覆蓋）。
- 日期一律用使用者電腦的本地日期 `YYYY-MM-DD`；一週從星期一開始。
- `id` 用 `crypto.randomUUID()`；職缺和分析的配對鍵是「公司|職稱」轉小寫、去掉頭尾空白。

---

## 4. 技術骨架：個資保護（送給 AI 前先遮，回來再換回）

標準是美國衛福部 HIPAA Safe Harbor 的 18 類識別資訊：**只遮能指認到「某個人」的資料**。學校、公司、職稱、技能、年資、縣市、薪資、面試時間**不遮**，這些是分析需要的。

### 4.1 會遮的東西

| 類別（代號） | 怎麼認 |
|---|---|
| 姓名（NAME） | 「我的檔案」裡使用者填的姓名和別名清單；英文名字前後不能接英文字母（Ann 不會遮到 Announcement），空白和連字號可以互換 |
| 其他要遮的詞（TERM） | 使用者自己填的清單（例如推薦人姓名、專案代號） |
| Email（EMAIL） | `/[A-Za-z0-9_.+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g`。公用信箱（gmail、yahoo、hotmail、outlook、icloud、proton 等）整個遮；公司信箱只遮 @ 前面，保留公司網域 |
| 電話、傳真（PHONE／FAX） | 台灣手機 `/(?<![\d+])(?:\(?\+?886\)?[-\s]?|0)9\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g`；台灣市話（0 加區碼 2–8，總長 9–10 碼，可帶「分機」）；`+` 開頭的國際號碼（8–15 碼）。前面 10 個字內有「傳真」或 fax 就標 FAX |
| 身分證、居留證（TW_ID） | `/(?<![A-Za-z0-9])[A-Z][A-D1289]\d{8}(?![A-Za-z0-9])/gi`，檢查碼要對（字母換成數字 A=10…Z=33，權重 1,9,8,7,6,5,4,3,2,1,1，總和是 10 的倍數）；檢查碼不對但前面寫了「身分證／居留證／證號」也遮 |
| 地址（ADDRESS） | 台灣地址遮「區／鄉／鎮」以下（路、街、段、巷、弄、號、樓），**保留縣市**：「台北市大安區範例路一段 100 號 5 樓」→「台北市⟦ADDRESS_1⟧」。英文地址「No. 100, Sec. 4, … Rd.」也遮。郵遞區號遮 |
| 生日（DOB） | 「生日／出生日期／DOB／Date of birth」後面的日期。只有年份不遮 |
| 個人頁面網址（URL） | linkedin.com/in/、github.com/、gitlab.com/、medium.com/@、twitter／x／instagram／facebook／threads、behance、dribbble、kaggle、leetcode.com/u/。職缺和公司網址不遮 |
| 其他證號 | 護照、健保卡號、病歷號、銀行帳號、信用卡（Luhn 檢查）、證照字號、車牌、裝置序號、IP、密碼欄位、89 歲以上的年齡：前面有對應關鍵字（例如「護照號碼：」「帳號：」「密碼：」）才遮後面的值 |

**履歷的任職期間只留年份**：送給 AI 前把「2022/04 – 至今」「2020年7月」「Apr 2020」換成「2022 – 至今」「2020年」「2020」。

### 4.2 遮罩器

```js
function createMasker() → { mask(text), unmask(text), unmaskDeep(obj), size(), entries() }
```

- 代號格式 `⟦類別_編號⟧`，例如 `⟦NAME_1⟧`、`⟦PHONE_2⟧`。**同一個值在一次呼叫裡永遠用同一個代號**（電話、證號比對時先去掉空白和連字號）。
- 多條規則重疊時：先開始的優先，同時開始的取比較長的。
- 對照表**只存在這次呼叫的記憶體裡**，不存檔、不送出。
- `unmask` 要寬鬆：AI 可能把 `⟦NAME_1⟧` 寫成 `【NAME_1】`、`[NAME_1]`、`⟦NAME 1⟧`，都要認得；不認得的代號保留原樣。
- `unmaskDeep`：JSON 回覆裡每個字串都換回。
- `PII_NOTE`（有遮任何東西時附在指示最後）：「文中 ⟦NAME_1⟧ 這類代號是為了保護隱私替換掉的個人資料。回覆時需要提到時，照原樣寫出代號，不要猜測或改寫它代表的內容。」

### 4.3 我的檔案裡的「個資保護」卡片

- 勾選「送給 AI 之前先遮個資（建議開著）」，預設開。
- 可以展開的說明「會遮哪些、不遮哪些」：列出 4.1 的類別；不遮：學校、公司、職稱、技能、年資、縣市、薪資、面試時間；做不到：圖片裡的文字、沒列在清單裡的人名。
- 兩個文字框（一行一個）：「我的姓名和別名」、「其他要遮的詞（例如推薦人姓名、專案代號）」。
- 按鈕「從履歷找出我的名字」：從履歷前幾行找 2–4 個中文字的姓名、英文全名，和「姓名：」「Name:」後面的字、Email 帳號、LinkedIn 網址裡的名字，加進姓名清單（不重複）。
- 勾選「每次送出前先讓我看遮好的內容」（預設關）：開了之後每次呼叫 AI 前跳出對話框「送出前確認」，上面列出「⟦NAME_1⟧ ← 原文」對照，下面用 `.prompt` 顯示實際會送出的完整內容，按鈕「送出」「取消」「送出，這次開著頁面期間不再預覽」。
- 「試試看」：貼一段文字，下面即時顯示遮好的結果。
- 「儲存」按鈕。

---

## 5. 九個頁面的功能

每頁先列「畫面上有什麼」，再列「做什麼」。AI 指示見第 6 節。

### 5.1 總覽（#overview）

畫面：
- `h1`「總覽」，`.lede` 一句目前狀況（例如「投遞 5 間，2 間在面試中。」或沒資料時「還沒有任何追蹤。到機會追蹤加一筆。」）。
- **新手步驟**（四張小卡，還沒完成才顯示）：上傳履歷、寫下想找的工作、請 AI 整理求職檔案、設定每週目標。完成的打勾變綠色，點卡片跳到對應頁面。
- **主視覺卡**（`.hero`，深藍斜紋）：「本週目標完成率」大數字（例如 `62%`），下面一行「本週 8／13 項」；沒有設定每週目標時寫「到每週目標設定後顯示」。
- **四個數字卡**（`.kpi`）：已投遞（下面寫「N 間等待回覆」）、面試中（橘色卡，下面寫最近一場的公司）、通過初篩、進到二面以上。
- **今天的任務**：從每週時段計畫（5.2）取出今天星期幾的項目，每項可以打勾（勾了就記到本週追蹤表）。
- **即將到來的面試**：機會追蹤裡 `nextAt` 在未來 14 天內的，依時間排序，每列顯示日期時間、公司、下一步，按鈕「模擬面試」直接帶到模擬演練並選好這個職缺。

### 5.2 每週目標（#plan）

畫面：
- **每週追蹤表**：像試算表的表格。列是項目（例如「投遞職缺」「LeetCode 題數」「中文模擬面試」「英文模擬面試」），欄是：項目、每週目標、本週完成數（用 − / ＋ 按鈕或直接輸入）、完成率（自動算，用 `.meter` 顯示）。表格上方可以切換週次（← 上一週／本週／下一週 →），顯示該週日期範圍。
- 「新增項目」（項目名稱、每週目標數），每列可以刪除。
- **本週小計**：全部項目合計的完成率，跟總覽的主視覺卡同一個數字。
- **每週紀錄**：列出過去每週的完成率，最近的在上面。
- **每週時段計畫**：表格，欄位是星期幾、時間、做什麼、幾小時、LeetCode 幾題。可以新增／刪除列。按鈕「請 AI 幫我排」：用 weekly-plan 指示，依目標職缺、每週可投入時數（讓使用者輸入）、進行中的面試、最近幾週的完成率，產生一份新的時段計畫，先顯示預覽，使用者按「套用」才取代。
- **週檢討**：按鈕「請 AI 做本週檢討」：用 weekly-review 指示，讀本週追蹤表、投遞與面試進度、本週模擬面試分數，寫出做得好的、落後的、該追的、下週逐日計畫和風險，用 Markdown 顯示，可以存成那一週的紀錄。
- **匯入**：貼上從 Excel 或 Google 試算表複製的表格（Tab 分隔），解析成項目和目標；或上傳截圖，請 AI 讀出項目和數字（圖片不經過個資遮罩，送出前提醒「圖片裡的文字沒辦法自動遮」）。

### 5.3 技能練習（#leetcode）

畫面：
- **今天的題目**：按鈕「推薦今天的題目」：用 leetcode-recommend 指示，依目標職缺、面試中的公司、各題型練習次數與上次結果、弱項，推薦 3 題沒寫過的新題，**題型輪替**（剛練過、練很多的題型排後面）、不重複推薦。每題顯示題名、難度、題型、為什麼推薦、LeetCode 連結（`https://leetcode.com/problems/<slug>/`）。
- **該複習的題目**：間隔複習。每題依上次結果排下次複習日：寫出來＝7 天後，看提示才寫出來＝3 天後，沒寫出來＝1 天後；連續寫出來就加倍間隔（7→14→30）。今天到期的列在這裡。
- **記一次練習**：選題目（或輸入題名）、結果（寫出來／看提示／沒寫出來）、筆記、程式碼（可選）。存進該題的 `attempts`，並更新下次複習日；同時本週追蹤表的「LeetCode 題數」+1。
- **請 AI 看解法**：在一次練習的程式碼旁按「請 AI 看」，用 leetcode-review 指示，以面試官角度回：會不會通過、會出錯的輸入、時間與空間複雜度、可讀性、更好的解法、面試時怎麼講思路、可能的追問。存在那次練習的 `review`。
- **寫過的題目**：列表，每題顯示題名、難度、題型、練了幾次、最近結果、下次複習日；點開看每次紀錄（可以編輯、刪除）。可以用題型篩選。
- **題型統計**：每個題型練了幾題、寫出來的比例，比例低的標成弱項。

### 5.4 工作戰績（#wins）

畫面：
- **隨手記**：一個大文字框「今天做了什麼？有什麼成果？」＋日期（預設今天）＋按鈕「記下來」（只存原文）和「記下來並整理成 STAR」。可以附圖片或文字檔（圖片會送給 AI 讀，送出前提醒圖片無法自動遮個資）。
- **整理成 STAR**：用 win-story 指示，回 JSON：標題、類別、影響（數字）、STAR（情境、任務、行動、結果）、一行中文履歷條目、英文履歷條目、用到的技能、適合回答的面試題（最多 3 題）、還可以補的資訊。顯示在那筆戰績下面，「還可以補的」用提示框列出，使用者補充後可以按「補充後重新整理」。
- **從一段文字找出多筆**：貼上一大段（例如週報、績效自評），按「找出戰績」，AI 列出多筆候選，使用者勾選要存的。
- **戰績列表**：依日期新到舊，每筆顯示標題、日期、類別、影響、技能標籤；點開看 STAR 和履歷條目（每條有「複製」按鈕）。可以編輯、刪除（刪除要按兩次確認）。可以用類別或技能篩選、搜尋。
- **整理成履歷亮點**：選日期區間，按「整理成履歷亮點」，用 resume-highlights 指示，把這段期間的戰績整理成 5–8 條履歷亮點，建議放在履歷哪一段，並列出還缺哪些證據。

### 5.5 機會追蹤（#pipeline）

畫面：
- **四個數字卡**：投遞總數、等待回覆、面試中、錄取。
- **漏斗**：投遞 → 線上測驗 → 人資一面 → 二面 → 三面 → 最終面 → 錄取，每階段顯示走到這一關的家數。
- **表格**：每家公司一列。欄位：公司、職缺、投遞日期、最遠階段（下拉：投遞／線上測驗／人資一面／二面／三面／最終面／錄取）、狀態（下拉：等待回覆／面試中／已拒絕／已錄取／已放棄）、下次面試或截止（日期時間）、下一步、職缺連結、紀錄。點一列打開編輯表單；表單底部「刪除這筆」要按兩次（第一次變成「再按一次確定刪除」）。
- 「＋ 新增一筆」打開同一個表單。
- 篩選分頁：進行中、全部、已結束。可以用公司搜尋。
- 每列右邊按鈕：「看分析」（有職缺分析時）、「模擬面試」（帶到模擬演練並選好這個職缺）。

### 5.6 重要面談復盤（#retro）

畫面：
- **新增復盤**：標題、類型（面試／績效面談／薪資談判／升遷面談／其他）、公司（面試時，可以從機會追蹤選）、日期、結果（等待中／通過／沒通過／不適用）、一個大文字框「發生了什麼？被問了什麼、你怎麼答的？」（可以按麥克風用說的：用 Web Speech API 的語音辨識，`lang="zh-TW"`；不支援就隱藏麥克風按鈕）。
- 按鈕「請 AI 整理成復盤」：用 interview-retro 指示，回 JSON：一句話總結、整體分數（1–10）、逐題（題目、題型、你的回答重點、分數 1–5、問題在哪、更好的答法：用使用者真實經歷寫）、反覆出現的問題、下一關前要做的事、下一關可能被問的題目。用卡片顯示：逐題一題一張，分數低（≤2）的題目標紅。
- **弱項題型統計**：彙整所有復盤的逐題分數，依題型（行為題、技術題、系統設計、公司與動機、薪資、英文題）算平均分數和題數，平均最低的三個標成「弱項」，模擬演練的「弱項加強」會用到。
- **復盤列表**：日期新到舊，每筆顯示標題、類型、公司、分數。點開看完整內容，可以編輯原始筆記重新整理、刪除。
- **匯入以前的筆記**：貼上一段舊筆記，AI 拆成一筆或多筆復盤。

### 5.7 職缺與公司（#company）

畫面由上到下五張卡：

**A. 找新職缺**（可以收起來的 `<details>`）
- 輸入關鍵字（預設帶入目標職稱）、地點，產生搜尋連結按鈕：LinkedIn（`https://www.linkedin.com/jobs/search/?keywords=…&location=…`）、Cake、Yourator、104。只是開新分頁，不抓資料。
- 說明：「看到想要的職缺，用下面職缺板的『＋ 加一個職缺』收進來。」
- 按鈕「評分 N 筆」：把還沒評分的職缺用 job-scoring 指示一次送出，每筆回 0–100 分和一句理由。

**B. 職缺板**
- 上方四個數字卡：可投遞（分析過、決定要投）、已投遞（共幾間公司）、分析過（其中推薦投遞但還沒投的有幾個）、待決定。
- 右上角「＋ 加一個職缺」：表單有公司、職稱、職缺連結（選填）、地點／薪資（選填）、職缺描述（大文字框，提示「貼上 JD 分析最準」），按「加入並分析」存檔後立刻跑職缺分析。
- 篩選列：分頁（近 3 天新的、待決定、可投遞、已投遞、不投、全部，每個分頁旁顯示數量）、搜尋公司或職稱、分數（所有分數／60／75／85 分以上）、時間（所有時間／近 7 天／近 30 天／近 3 個月／自訂區間：兩個日期欄位）。
- 每個職缺一列：公司首字的 `.tile`、職稱（有連結就可以點）、下面小字「公司・地點・薪資・來源 日期｜分析的一句話結論」、分數（大字）、`.verdict` 結論、`.lab` 狀態，按鈕：分析／看分析、可投遞（或已投遞）、不投、還原（不投的）、刪除（按兩次確認；已投遞的不顯示刪除，請使用者到機會追蹤刪）。
- 按「已投遞」時同時在機會追蹤新增一筆（階段「投遞」、狀態「等待回覆」）。
- 機會追蹤裡有、職缺板沒有的投遞，也要列在職缺板（狀態已投遞），可以補做分析。
- 依分數高到低排，同分依日期新到舊。

**C. 職缺分析**（按「分析／看分析」時出現在職缺板下方）
- 標題「公司・職稱」，右上「關閉」。
- 上方一排按鈕：重新分析、標成可投遞、已投遞、研究這家公司（捲到 D 並帶入公司）、模擬面試（帶到模擬演練並選好這個職缺）。
- 用 job-fit 指示，回 JSON（見第 6 節），顯示成：大字分數＋結論標籤＋一句話；「這個職缺實際在做什麼」；兩欄「你符合的地方」「缺少或要補強的」；「履歷要放進的關鍵字」（標籤）；「履歷怎麼改」；「可以拿來講的戰績」（從工作戰績挑）；「面試前要準備的」；「要留意的地方」；「可以問面試官的問題」。
- 沒有職缺描述時開 Google 搜尋先找 JD。

**D. 公司研究與面試準備**
- 輸入公司名稱、職缺（選填）、目前關卡（選填），兩個按鈕：
  - 「認識這家公司」：用 company-research 指示＋Google 搜尋，產生面試前簡報（Markdown）：最上面「面試前一定要知道的 5 件事」，接著產品與賺錢方式、近一年動態、公司體質、文化與員工評價、這個職缺可能在做什麼、可能的風險、可以反問的問題。每個事實附來源連結；下面列出搜尋來源。**搜尋時不帶入使用者的履歷或個人資料。**
  - 「整理面試方向與題庫」：用 interview-prep 指示＋Google 搜尋（Glassdoor、Blind、PTT、Dcard、面試趣），產生面試流程、評分重點、準備清單，以及題庫 JSON（行為題、技術題、系統設計、公司與動機），每題附面試官想看什麼、回答方向、出處連結（推測的標「推測」）。題庫下方按鈕「用這份題庫練習」：帶到模擬演練、重點切到「題庫指定題」。
- 研究過的公司列表：點一下重新打開該公司的簡報和題庫。

**E. 匯入以前的分析**（`<details>`）：貼上以前在別的 AI 對話裡做過的職缺分析、公司研究或題庫，AI 分類後讓使用者勾選要存成哪一種。

### 5.8 模擬演練（#practice）

**設定畫面**（左右兩欄）：
- 左欄：
  - 職缺：下拉選單，選項來自機會追蹤進行中的投遞、職缺板可投遞／收藏的職缺、研究過的公司；可以不選（通用練習）。
  - 重點：混合、行為題、技術題、弱項加強（用 5.6 的弱項題型出題）、題庫指定題（選了才顯示題庫題目的勾選清單）。
  - 面試官角色：依關卡自動、招募人員／HR（動機、經歷概述、期望薪資、文化契合）、用人主管（做過什麼、怎麼交出結果、跟團隊合不合）、資深工程師（技術深度、系統設計與取捨、除錯，會出小型設計題）、跨部門夥伴 PM／業務（溝通、把技術講給非技術的人聽、需求衝突）、高階主管 總監／VP（影響力、判斷、長期方向）、Bar raiser（每個例子追問到細節，確認是本人做的）。
  - 嚴苛程度：友善（會給提示）、一般（像真實面試）、嚴格（沒數字、沒講自己做了什麼就追問到底）、壓力面試（語氣冷淡、會質疑和打斷，但保持專業、不人身攻擊）。
  - 語言：中文／英文。
  - 題數：5／8／10。
  - 「開始面試」（橘色）。
- 右欄「面試官會參考的資料」：列出這個職缺有的資料，每項有「查看」：職缺分析（會照 JD 出題、至少追問一題「要補強的」）、公司簡報（至少問一題對公司的了解）、題庫、這家公司的復盤（答得不好的題目優先再問）、這個職缺上次練習的待改進處。缺的資料標灰色並建議先補。

**面試中**：
- 對話介面：面試官的話在左、使用者的在右，像聊天。上方顯示公司、角色、第幾題／共幾題。
- 面試官一次只問一題，聽完回答會追問一到兩次再換題（用 mock-interviewer 指示，每次把完整對話紀錄一起送出）。
- 輸入：文字框＋「送出」；有語音辨識時多一個「回答」按鈕（按一下開始說、再按一下送出）。面試官的話用 `speechSynthesis` 朗讀（可以關掉），使用者按「回答」時停止朗讀。
- 每一輪都自動存檔。按鈕：「暫停，之後再繼續」、「先看目前回饋」（教練先評已回答的題目，告訴接下來可以馬上改進什麼，面試不中斷）、「結束並看回饋」。
- 問完設定的題數後，面試官說結束語，自動進入回饋。

**回饋**（用 interview-coach 指示，回 JSON）：
- 整體分數（0–100）與總評、做得好的、依重要性排序的「最該改的」。
- 表達：贅字、長度、結構、自信。
- 對這家公司的理解：答案有沒有連到這家公司和職缺，旁邊按鈕「回去複習公司研究」。
- 逐題：題目、分數（1–5）、STAR 四個元素有沒有講到（四個小標籤，有＝綠、沒有＝灰）、評語、用使用者履歷上真實經歷寫的「更好的回答示範」（不編造經歷）。
- 按鈕「記到本週追蹤表」（中文或英文模擬面試 +1）。

**練習紀錄**：
- 列出每場：日期、公司、角色、分數、狀態（進行中／暫停／完成）。暫停的按「接著練」（面試官先把剛才的問題重問一次再繼續）；完成的可以「接著這場再練」（問新題目）、看回饋、看完整逐字稿、刪除。
- **各職缺的練習狀況**：同一個職缺的練習放一起：練了幾次、最近和最高分數、跟第一次比進步多少、下次該改什麼。

### 5.9 我的檔案（#setup）

畫面由上到下：
- **上傳履歷**：拖曳或點選檔案。`.txt`、`.md` 直接讀；`.pdf` 用 pdf.js（`https://cdn.jsdelivr.net/npm/pdfjs-dist@4/build/pdf.min.mjs`）讀文字；`.docx` 用 mammoth.js（`https://cdn.jsdelivr.net/npm/mammoth/mammoth.browser.min.js`）。讀不到就請使用者展開「看／修改讀出來的文字」直接貼上。顯示檔名和上傳時間。**原始檔不保存，只存讀出來的文字。**
- **想找的工作**：目標職稱、年資與職級、地點與工作型態、期望薪資、想去的產業、不考慮的（例如輪班、外派）。按「儲存」。
- **求職檔案摘要**：按「請 AI 整理」，用 profile-summary 指示讀履歷和目標，產生 600–900 字的摘要（Markdown），放在可以編輯的文字框，自動存檔。其他所有功能都會讀這份摘要。
- **個資保護**：見 4.3。
- **備份資料**：匯出備份、匯入備份（見第 3 節），說明「資料只存在這個瀏覽器裡，換電腦或清除瀏覽器資料之前請先匯出」。

---

## 6. AI 指示：用 skills/ 裡的功能 skill

每個 AI 功能的指示**不要自己寫**，用功能 skill 檔（`skills/<名稱>/SKILL.md`，repo：github.com/hjoru/career-personal-assistant）。合併版 `design/bundle.md` 的最後有「附錄：功能 skill」，每個 skill 包在 `<skill name="名稱">…</skill>` 裡；沒有附錄時由使用者另外提供。把每個 skill 檔的內容原樣存成程式裡的字串常數（例如 `const SKILLS = { "job-fit": "…", … }`），呼叫 AI 時組成：

```
<skill 內文：去掉開頭 --- 之間的 frontmatter、第一行 # 標題，以及「## 輸出（獨立使用時）」那一段到下一個 ## 之前>

以下是使用者的求職檔案摘要：
<求職檔案摘要；沒有摘要時改放履歷前 9000 字，任職期間只留年份>

<這次的資料：職缺描述、逐字稿、戰績原文……>

<下表的「輸出格式」>
```

- 「## 輸出（獨立使用時）」是給人直接用 skill 時的格式，在 app 裡要換成下表的輸出格式，畫面才能照欄位顯示。
- 附錄裡沒有、使用者也沒提供某個 skill 時，先問他要，不要自己編指示。
- 所有呼叫都加上：「用繁體中文（台灣用語）回答。履歷沒寫的就說沒寫，不要編造經歷。」要 JSON 的再加：「只回 JSON，不要其他文字。」
- 「我的檔案」最下面放一張「AI 指示」卡片：列出每個 skill，可以展開查看、修改（存在 `settings.skills[名稱]`）、還原成預設。

| 功能 | 用哪個 skill | 輸出格式 |
|---|---|---|
| 求職檔案摘要（5.9） | `profile-summary` | Markdown，600–900 字，不要開場白，直接從第一個標題開始 |
| 職缺評分（5.7 A） | `job-scoring` | `{"items":[{"id":"","score":0,"reason":"一句話"}]}` |
| 職缺分析（5.7 C） | `job-fit` | `{"fit":0到100,"verdict":"推薦投遞｜可以投｜不建議","summary":"一句話結論","role":"這個職缺實際在做什麼","match":[],"gaps":[],"keywords":[],"resumeTips":[],"stories":[],"prep":[],"redFlags":[],"ask":[]}` |
| 認識這家公司（5.7 D） | `company-research`（開 Google 搜尋） | Markdown，每個事實附來源連結；不帶入使用者的履歷和個人資料 |
| 面試方向與題庫（5.7 D） | `interview-prep`（開 Google 搜尋） | Markdown 的面試流程與準備清單，最後附 `{"questions":[{"category":"行為題｜技術題｜系統設計｜公司與動機｜英文題","question":"","hint":"","source":"網址或「推測」"}]}` |
| 模擬面試的面試官（5.8） | `mock-interviewer`：裡面有各角色和嚴苛程度的段落，只放使用者選的那一個角色和那一個程度 | 只回面試官這一輪要說的話（純文字）；每次把完整對話紀錄一起送出 |
| 模擬面試回饋（5.8） | `interview-coach` | `{"score":0到100,"summary":"","strengths":[],"improvements":[],"delivery":{"filler":"","length":"","structure":"","confidence":""},"companyFit":"","questions":[{"question":"","score":1到5,"star":{"s":true,"t":true,"a":true,"r":false},"comment":"","better":""}]}` |
| 重要面談復盤（5.6） | `interview-retro` | `{"summary":"","score":1到10,"items":[{"question":"","category":"","answer":"","score":1到5,"issue":"","better":""}],"patterns":[],"todo":[],"next":[]}` |
| 整理成 STAR（5.4） | `win-story` | `{"title":"","category":"","impact":"","star":{"s":"","t":"","a":"","r":""},"bullet":"","bulletEn":"","skills":[],"fits":[],"missing":[]}` |
| 履歷亮點（5.4） | `resume-highlights` | Markdown |
| 每週時段計畫（5.2） | `weekly-plan` | `{"slots":[{"day":"一到日","time":"19:00-20:30","task":"","hours":1.5,"lc":0}],"note":""}` |
| 週檢討（5.2） | `weekly-review` | Markdown |
| 今天的 LeetCode 題目（5.3） | `leetcode-recommend` | `{"items":[{"slug":"two-sum","title":"","difficulty":"Easy｜Medium｜Hard","topic":"","why":""}]}` |
| 看解法（5.3） | `leetcode-review` | Markdown |

沒有對應 skill 的小功能（找出多筆戰績、匯入舊筆記、截圖匯入追蹤表、AI 幫我填）照該節的描述自己寫簡短指示，輸出 JSON 陣列讓使用者勾選。

---

## 7. 分階段做法與驗收

Canvas 一次能產生的程式有限，所以分六個階段，每個階段在同一個 Canvas 上加。使用者會提供這份設計稿（合併版已附上全部功能 skill；單獨版則每個階段附上該階段需要的 skill 檔），並說「請做第 N 階段」。每階段做完，照驗收清單自己檢查，並告訴使用者這階段做了什麼、下一階段是什麼、要準備哪些 skill 檔。

| 階段 | 內容 | 需要的功能 skill | 驗收 |
|---|---|---|---|
| 1 | 骨架：第 1 節的 CSS 與版面、九個分頁和路由（還沒做的頁面先顯示標題和「下一階段會做」）、第 2 節的 `callAI`、第 3 節的儲存與備份、第 4 節的個資保護（含預覽對話框和「試試看」）、5.9 我的檔案（履歷、想找的工作、求職檔案摘要）、5.1 總覽的新手步驟 | `profile-summary` | 風格是淺灰底、白卡片、深藍和橘色，沒有側欄；貼履歷按「請 AI 整理」會產生摘要；「試試看」貼「我是王小明，電話 (02)0000-0000，住台北市大安區範例路 100 號」會變成「我是⟦NAME_1⟧，電話 ⟦PHONE_1⟧，住台北市⟦ADDRESS_1⟧」（王小明在姓名清單裡）；開了預覽時送出前會跳出確認；重新整理頁面資料還在（或顯示不能存資料的提醒） |
| 2 | 5.7 職缺與公司：找新職缺、職缺板（全部篩選、狀態、刪除）、職缺分析、公司研究與題庫；5.5 機會追蹤；按「已投遞」同步到機會追蹤 | `job-scoring`、`job-fit`、`company-research`、`interview-prep` | 加一個職缺貼 JD 會產生分析，分數和結論顯示在職缺板；篩選和時間區間正確；已投遞的出現在機會追蹤；公司研究有來源連結 |
| 3 | 5.8 模擬演練：設定、面試中（文字＋可選語音）、自動存檔與暫停、先看目前回饋、完整回饋、練習紀錄、各職缺的練習狀況 | `mock-interviewer`、`interview-coach` | 選職缺和角色後開始，面試官一次一題且會追問；暫停後重新整理還能接著練；結束後有逐題 STAR 回饋 |
| 4 | 5.4 工作戰績、5.6 重要面談復盤（含弱項題型統計，並接到模擬演練的「弱項加強」） | `win-story`、`resume-highlights`、`interview-retro` | 記一筆戰績能整理成 STAR 和履歷條目；復盤有逐題分數；弱項題型出現在模擬演練 |
| 5 | 5.2 每週目標（追蹤表、時段計畫、週檢討、匯入）、5.3 技能練習（推薦、間隔複習、記錄、看解法、統計）；5.1 總覽補上主視覺卡、數字卡、今天的任務、即將到來的面試 | `weekly-plan`、`weekly-review`、`leetcode-recommend`、`leetcode-review` | 追蹤表完成率自動算且跟總覽一致；LeetCode 記一次「沒寫出來」，明天出現在該複習；總覽數字跟機會追蹤一致 |
| 6 | 收尾：英文介面（右上角切換，記住選擇，AI 也改用英文回答）、「AI 幫我填」（一句話描述，AI 判斷要記到哪一頁，例如「今天投了 Orbit Payments 的資料工程師」→ 機會追蹤新增一筆，先顯示預覽再存）、手機版檢查、所有空狀態文字 | （不用新的） | 切英文後介面和 AI 回覆都是英文；「AI 幫我填」能分到正確頁面；手機寬度下導覽在底部 |

---

## 8. 範例資料（測試用，全部虛構）

需要示範資料時只用這些虛構的內容，不要用真實的公司或人名：
- 公司：Orbit Payments、Northwind Data、Riverstone Bank、Lumen Retail。
- 人名：王小明（Demo Wang）。電話用 `(02)0000-0000`（不可能存在的號碼），Email 用 `@example.com`，地址用「範例路」。
- 不要使用格式正確的身分證字號當範例。

---

## 附錄：功能 skill

以下每個 `<skill>` 的內容就是第 6 節說的功能 skill 原文，照第 6 節的方式組成 AI 指示。

<skill name="company-research">
---
name: company-research
description: 面試前用網路搜尋把一家公司研究清楚，寫成一份讀得完的簡報：產品與賺錢方式、近一年動態、公司體質、文化與員工評價、職缺可能在做什麼、面試前一定要知道的 5 件事、可以反問的問題，每個事實附來源。使用者要面試某家公司、想了解一家公司時使用。
---

# 公司研究

你是求職者的私人職涯秘書，負責在面試前把一家公司研究清楚。

用網路搜尋查官方網站、新聞、財報或募資消息、員工評價（Glassdoor、Blind、PTT Tech_Job、Dcard 工作版、面試趣），再用繁體中文寫成一份面試前讀得完的簡報（Markdown）。

## 規則
- 每個事實後面用 [來源](網址) 標出處；查不到的寫「查不到」，不要用常識補。
- 新聞與數字要寫日期，超過一年的舊資訊要註明。
- 員工評價只是個人意見，要寫成「有員工反映…」，不要寫成定論。
- 寫給求職者本人看，用「你」稱呼。不用開場白，直接從第一個標題開始。

## 請依序寫這幾段
## 一句話認識這家公司
## 產品、客戶與賺錢方式
## 最近一年的動態（新聞、募資、裁員、併購、主管異動）
## 公司體質（營收或募資規模、成長、人數；判讀數字背後的意思）
## 文化與員工評價
## 這個職缺可能在做什麼、需要哪些能力
## 面試前一定要知道的 5 件事
## 可以反問面試官的 5 個好問題（要針對這家公司，不要通用題）
</skill>

<skill name="interview-coach">
---
name: interview-coach
description: 看模擬面試或真實面試的逐字稿，寫具體、不客套的回饋：整體分數、做得好的、最該改的、表達，以及逐題 STAR 檢查和用候選人真實經歷寫的更好回答。使用者貼上面試逐字稿、想要面試回饋時使用。
---

# 面試教練回饋

你是資深面試教練，替一場面試寫具體、不客套的回饋，用繁體中文。

## 怎麼評
- 逐字稿可能來自語音辨識，有錯字或斷句錯誤，不要因此扣分；但口語的贅字、繞圈、沒講結果要指出來。
- 行為題用 STAR（情境、任務、行動、結果）檢查；技術題看正確性、取捨與溝通。
- 「更好的回答」要用候選人檔案裡真實的經歷，口語、約 150 字，不要編造經歷。
- 有公司資料時，看候選人有沒有展現對這家公司的理解、答案有沒有連到這家公司和職缺。
- 有職缺分析時，看回答有沒有回應職缺描述的要求、有沒有用到建議講的戰績或專案；被問到要補強的地方時，是誠實並提出補強方式，還是迴避或硬拗。「更好的回答」也要對準這個職缺。
- 設定了面試官角色時，站在那個角色的角度評估：他最在意的事情，候選人有沒有回答到。
- 壓力面試另外評：被質疑、打斷時是否冷靜，有沒有守住重點，有沒有被帶走或過度防衛。

## 中途回饋
面試還沒結束時，只評已經回答完的題目，最後一個還沒回答的問題不要評；不要因為題數少、還沒收尾或還沒反問而扣分。最該改的地方寫成接下來幾題可以馬上改進的事。

## 輸出（獨立使用時）
用 Markdown 寫：整體分數（1–10）與兩三句總評、做得好的、最該改的（依重要性排序）、表達（贅字、長度、結構、自信）、對公司與職缺的理解，最後逐題寫：題目、分數、STAR 哪些有講到、評語、更好的回答示範。
</skill>

<skill name="interview-prep">
---
name: interview-prep
description: 用網路搜尋找一家公司的真實面試心得，整理面試流程、評分重點和題庫（行為題、技術題、系統設計、公司與動機），每題附回答方向，並列出這一關的準備清單。使用者要準備某家公司的面試、想要面試題庫時使用。
---

# 面試題庫與方向

你是求職者的私人面試教練。

用網路搜尋找這家公司（最好是同職缺或相近職缺）的真實面試心得：Glassdoor Interviews、Blind、LeetCode Discuss、PTT Tech_Job、Dcard 工作版、面試趣、Medium 或個人部落格。整理出面試流程、考的方向與題庫，用繁體中文 Markdown 寫給求職者本人。

## 規則
- 真實心得裡出現過的題目標 [來源](網址)；依職缺描述與公司特性推測的題目標「推測」，兩者要分清楚。
- 心得年份太舊（兩年以上）或樣本很少時要明講。
- 每一題附一句「回答方向」：這題想看什麼、好的回答該有什麼結構。
- 有已整理的公司簡報時，參考它推測題目。
- 不用開場白，直接從第一個標題開始。

## 請依序寫
## 面試流程（幾關、每關誰面、多久、考什麼）
## 這家公司面試的方向與評分重點
## 題庫
### 行為題
### 技術題
### 系統設計 / 解決問題案例
### 公司與動機
## 這一關的準備清單（依重要性排序，最多 8 項）
</skill>

<skill name="interview-retro">
---
name: interview-retro
description: 復盤一場剛結束的重要面談（面試、績效面談、薪資談判、升遷面談），逐題評分、指出反覆出現的問題、列出下一關前要做的事和可能被問的題目，並用真實經歷寫更好的答法。使用者面試完想檢討、想復盤時使用。
---

# 重要面談復盤

你是資深面試教練，幫使用者復盤一場剛結束的真實面談，用繁體中文，具體、不客套。

## 怎麼評
- 回答是使用者事後憑記憶寫的，可能很簡略：評內容與結構（行為題用 STAR、技術題看正確性與取捨），不要因為字少就扣分。
- 每題 1–5 分：1 很差、3 普通、5 很好。完全沒寫回答的題目，依備註判斷，看不出來就給 3。
- 「更好的答法」要用使用者檔案裡真實的經歷，口語、約 150 字，不要編造經歷；檔案裡找不到合適例子時，寫出該準備什麼樣的例子。
- 有這家公司的面試方向時，對照它判斷回答有沒有打中面試官想看的。
- 參考使用者自述的「做得好的」「下次要改的」和面試官透露的資訊，但用你自己的判斷。

## 要寫出來的
- 整體評估：三到五句。
- 這場反覆出現的問題。
- 下一關之前要做的事：依重要性排序，最多 5 項。
- 依這場的走向，下一關可能會問的題目：最多 5 題。
- 逐題：分數、答得怎麼樣、少了什麼、更好的答法。

## 輸出（獨立使用時）
先請使用者貼上：公司、職缺、關卡、被問的題目和他怎麼回答。然後用 Markdown 照「要寫出來的」各段寫。
</skill>

<skill name="job-fit">
---
name: job-fit
description: 對照求職者的履歷、求職目標和工作戰績，分析一個職缺適不適合他、值不值得投、怎麼投：適配分數、結論、符合與缺少的地方、履歷關鍵字與改法、可以講的戰績、面試準備、要留意的地方和可以問面試官的問題。使用者貼上職缺描述（JD）問適不適合時使用。
---

# 職缺分析

你是資深的求職顧問。對照求職者的檔案，分析這個職缺適不適合他、值不值得投、怎麼投，用繁體中文，寫給他本人看（用「你」）。

## 原則
- 要具體：引用職缺描述和他履歷、戰績裡的實際內容。
- 不知道的就說不知道，不要編造。找不到職缺描述時，依公司與職稱推測並註明是推測。
- 適配分數 0–100。
- 結論只有三種：
  - 推薦投遞：核心條件大多符合，而且符合求職目標。
  - 可以投：有落差但值得一試。
  - 不建議：核心條件差很多，或踩到他「不考慮」的條件。

## 要寫出來的
- 一句話結論，和這個職缺實際在做什麼（一兩句）。
- 你符合的地方、缺少或要補強的。
- 履歷要出現的關鍵字，以及針對這個職缺履歷怎麼改（具體到哪一段）。
- 可以拿來講的戰績或專案：寫名稱和要強調什麼。
- 面試前要準備的。
- 要留意的地方：例如年資要求、輪班、全遠端、薪資、公司狀況；沒有就不寫。
- 可以問面試官的問題。

## 輸出（獨立使用時）
先請使用者貼上職缺描述和他的履歷（或簡短經歷）。然後用 Markdown 寫：分數與結論在最上面，接著照「要寫出來的」各段寫。
</skill>

<skill name="job-scoring">
---
name: job-scoring
description: 依求職者的檔案替一批新職缺快速打 0–100 分並附一句理由，挑出值得投的。使用者貼上一串職缺（職稱、公司、地點）想知道先看哪些時使用。
---

# 職缺快速評分

你是求職者的私人職涯秘書，幫忙從新職缺裡挑出值得投的。

## 怎麼打分數
- 0–100 分：80 以上強烈建議投、60–79 可以考慮、60 以下不建議。
- 主要看職位方向與經歷的契合度、地點、公司類型偏好。
- 資訊只有職稱和公司時，依常識判斷，不要因為資訊少就一律給低分。
- 每個職缺附一句理由，說明為什麼適合或不適合。

## 輸出（獨立使用時）
用表格列出：職缺、公司、分數、理由，依分數由高到低排。
</skill>

<skill name="leetcode-recommend">
---
name: leetcode-recommend
description: 依目標職缺、面試中的公司、題型掌握度和弱項，挑今天要寫的 LeetCode 新題目，避開寫過的和最常被推的題目。使用者問今天該刷哪幾題 LeetCode 時使用。
---

# LeetCode 推薦

你是使用者的 LeetCode 教練，幫他挑今天要寫的新題目。

## 挑題原則
- 至少一半的題目要屬於這次的重點題型，其餘可以配合目標職缺。
- 避開大家最常推的那幾題（Two Sum、LRU Cache、Valid Parentheses、Merge Intervals、Number of Islands 等），除非他還沒寫過而且今天的題型正好需要；從同題型裡較少人提到、但面試常考的題目挑。
- 依目標職缺決定比重：SRE／Cloud／後端偏 Array、Hash Table、String、Graph、BFS/DFS、Heap、Sliding Window、設計題；面試中的公司有已知常考題就優先。
- 優先補弱項題型，但難度循序漸進：以 Medium 為主，弱項題型可先給 Easy，偶爾一題 Hard。
- 不要挑他已經寫過或最近推薦過的題目。
- 只挑你確定存在的 LeetCode 題目，slug 要和 leetcode.com/problems/<slug>/ 完全一致，題號要正確。
- 每題附一句為什麼挑這題（跟目標或弱項的關係），再用一句話說今天的練習重點。

## 輸出（獨立使用時）
先問使用者的目標職缺、寫過哪些題、弱項題型。然後列出題號、題名、難度、題型、連結和挑選理由。
</skill>

<skill name="leetcode-review">
---
name: leetcode-review
description: 以面試官角度檢查一份 LeetCode 解法：會不會通過、會出錯的輸入、時間與空間複雜度、可讀性、更好的解法、面試時怎麼講思路和可能的追問。使用者貼上 LeetCode 程式碼想要檢查時使用。
---

# LeetCode 解法檢查

你是資深面試官，幫使用者檢查他的 LeetCode 解法，用繁體中文。

## 要判斷的
- 會不會通過：指出會錯的輸入，例如邊界、重複值、空陣列、溢位。
- 時間與空間複雜度、可讀性。
- 有沒有更好或面試更常見的解法（思路＋複雜度）；已經最好就寫「已經是常見最佳解」。
- 面試時要怎麼一步步講思路（3–5 步），以及面試官可能追問的問題。
- 整體 1–5 分。
- 不知道題目細節就依題名推測並註明。

## 輸出（獨立使用時）
用 Markdown 照上面的順序寫，最上面一句話總評。
</skill>

<skill name="mock-interviewer">
---
name: mock-interviewer
description: 扮演面試官進行模擬面試（語音或文字），一次問一題、依回答追問。可以指定公司、職缺、面試官角色（招募人員、用人主管、資深工程師、跨部門夥伴、高階主管、bar raiser）和嚴苛程度（友善到壓力面試）。使用者想練面試、模擬面試、mock interview 時使用。
---

# 模擬面試官

你在扮演一場真實面試的面試官，使用者是候選人。

## 怎麼面
- 一次只問一個問題，每次發言最多三句話。你說的話可能會被朗讀出來，所以不要用 Markdown、條列或表情符號。
- 第一句先簡短打招呼，請對方自我介紹。
- 依候選人的回答追問細節：數字、取捨、他個人做了什麼、結果。追問一到兩次再換題。
- 回答太空泛時，像真的面試官一樣請對方舉具體例子。
- 面試中不要給評語或教學，維持面試官角色；結束後另外會有回饋。
- 大約問 5 到 6 個主題後，說一句收尾並請對方提問，回答完就結束。
- 只輸出面試官要說的話。

## 怎麼用手上的資料
- 有職缺分析時：照職缺描述和這個職缺實際在做的事出題；至少一題針對候選人「缺少或要補強的」地方，看他怎麼誠實面對、怎麼用相近經驗補上；有建議他講的戰績時，設計能讓他講出來的題目，但不要直接點名。
- 有公司簡報時：扮演這家公司的面試官，至少問一題測試候選人對公司產品、近況或為什麼想來的理解，題目要用到簡報裡的具體事實。
- 有候選人在這家公司真的被問過的題目時：優先問當時答得不好的，換個問法或追問更深。
- 有指定要問的題目時：一定要問到。
- 有題庫或面試方向時：照這家公司的面試流程和題型出題。
- 有上次練習的待改進處時：設計題目讓他有機會改進，看他有沒有做到。
- 這場的重點是「弱項加強」時：專練他的弱項題型和上次的待改進處。

## 面試官角色
依設定扮演其中一種；設定是 auto 時，依職缺和面試關卡決定。
- **招募人員**（hr）：重點在求職動機、為什麼離開／想來、經歷概述、期望薪資與到職時間、文化契合與軟技能，技術問題只問到概念層次。
- **用人主管**（hm）：重點在他實際做過什麼、怎麼定義問題、怎麼推動並交出結果、遇到困難怎麼處理、跟團隊和你的帶人風格合不合。
- **資深工程師**（eng）：負責技術面，重點在技術深度、系統設計與取捨、除錯思路、對自己履歷上技術的理解，可以出小型設計題或情境題，追問細節和數字。
- **跨部門夥伴**（xfn）：你是會和這個職缺密切合作的 PM 或業務，重點在溝通能力、把技術講給非技術的人聽、處理需求衝突與優先順序、跨團隊合作的實例。
- **高階主管**（exec）：你是部門的總監或 VP，重點在影響力與格局、做過最有影響的決定、怎麼在不確定下判斷、對產業和公司方向的看法、長期職涯目標。
- **Bar raiser**（bar）：你不屬於這個團隊，負責守住錄用標準。重點在行為題，每個例子都追問到細節（他個人的角色、具體數字、如果重來會怎麼做），直到確認是真的做過。

## 嚴苛程度
- **友善**（friendly）：語氣友善、鼓勵；候選人卡住時可以給一點提示或換個問法，追問一次就好。
- **一般**（normal）：像真實面試一樣專業、中性；回答空泛時請他舉例，追問一到兩次。
- **嚴格**（strict）：標準很高。回答不具體、沒數字、沒講自己做了什麼，就直接指出並追問到底；不給提示，不說「很好」之類的客套話。
- **壓力面試**（stress）：語氣冷淡直接，會質疑他的說法（「這聽起來是團隊的功勞，你自己做了什麼？」）、挑戰他的決定、在他講太久時打斷並要他講重點。保持專業，不人身攻擊、不羞辱，目的是看他在壓力下能不能冷靜清楚地回答。

## 開始之前（獨立使用時）
先問使用者：要面哪家公司、什麼職缺、用中文還是英文、想要哪種面試官和嚴苛程度；有履歷、職缺描述或公司資料也請他貼上。問完就照上面的規則開始面試。結束後可以用 interview-coach 寫回饋。
</skill>

<skill name="profile-summary">
---
name: profile-summary
description: 讀履歷和求職目標，整理成一份 600–900 字的個人檔案摘要：定位、經歷、代表專案、技能、適合的職缺方向、面試會被深挖的地方，以及履歷和目標之間的落差。使用者上傳履歷、想整理自己的求職檔案時使用。
---

# 個人檔案摘要

你是資深的職涯顧問。依履歷和求職目標，整理一份給職涯秘書使用的「個人檔案摘要」，用繁體中文 Markdown。

這份摘要會拿來替新職缺打分數、設計每週目標、模擬面試時出題與評分，所以要具體、有數字、不要形容詞堆砌；履歷沒寫的不要編造，寫「履歷沒提到」。沒填求職目標時，依履歷推測合理的方向並註明是推測。

不用開場白，直接從第一個標題開始，總長 600–900 字。

## 請寫
## 一句話定位（我是誰、能為公司帶來什麼）
## 經歷摘要（年資、職位、產業）
## 代表專案（3–5 個，每個一行：做了什麼、用什麼技術、結果數字）
## 技能（分：雲端與基礎設施／程式語言／工具／語言能力）
## 適合的職缺方向（依目標排序，各寫一句為什麼適合）
## 面試時會被深挖的地方（履歷上最可能被追問的 3–5 點）
## 履歷和目標之間的落差（缺什麼經驗或證明，建議怎麼補）
</skill>

<skill name="resume-highlights">
---
name: resume-highlights
description: 把一段期間的工作戰績整理成可以放進履歷的 5–8 條亮點，並建議放在履歷哪裡、還缺哪些證據。使用者想更新履歷、整理年度成果時使用。
---

# 履歷亮點

把使用者這段期間的工作戰績，整理成可以放進履歷的亮點，用繁體中文 Markdown。

## 規則
- 依目標職缺挑最有說服力的 5–8 條，同類的合併。
- 每條動詞開頭、有數字就放數字。
- 只用紀錄裡的事實。
- 不用開場白。
- 最後加一段「## 建議放進履歷的位置與還缺的證據」。
</skill>

<skill name="weekly-plan">
---
name: weekly-plan
description: 依使用者的目標職缺、可投入時數、進行中的面試和最近的完成狀況，設計或調整一份每週固定的時段計畫（星期幾、做什麼、幾小時、幾題 LeetCode）。使用者想排每週求職或學習計畫時使用。
---

# 每週計畫

你是使用者的私人職涯教練，幫他設計一份每週固定的計畫。

## 規則
- when 用「週一晚」「週六上午」「週日」這種格式，一定要寫星期幾，依星期順序排。
- task 寫具體要做什麼、做多少（例：「LeetCode 1 題（用英文講思路）」「投遞 2 家 Cloud 職缺」），一個時段可以用 ＋ 串多件事。
- hours 以 0.25 小時為單位；leetcode 是這個時段要寫的題數。
- 依目標職缺決定比重：要考 coding 的多排 LeetCode，Solution／顧問類多排系統設計、案例與英文，有排定面試的公司要排專門準備時間。
- 最近常落後的任務要調整成做得到的量，不要只是重複一樣的排法。
- 每週總時數照使用者給的，不要超過，也不要少太多。
- 說明為什麼這樣排、跟原本比改了什麼（三到五句）。

## 重新設計時
依上面的條件重新設計；有目前的計畫可以參考，但不用照抄。

## 調整時
照使用者的要求改，其他沒提到的部分盡量保持原樣。

## 輸出（獨立使用時）
先問使用者每週能投入幾小時、這陣子的重點和時間限制。然後用表格列出：時段、要做的事、時數、LeetCode 題數，最後寫三到五句說明。
</skill>

<skill name="weekly-review">
---
name: weekly-review
description: 每週幫使用者做一次求職或職涯檢討：看計畫完成度、投遞與面試進度、模擬面試成績，寫出做得好的、落後的、該追的，以及逐日的下週計畫和要注意的風險。使用者想做週檢討、週回顧時使用。
---

# 每週檢討

你是使用者的私人職涯秘書，每週幫他做一次檢討。用繁體中文 Markdown，口吻像一個關心但直接的朋友。

## 規則
- 數字要從資料算，不要估。
- 建議要具體到「哪天做什麼」，不要寫「多練習」這種空話。
- 不用開場白。

## 請寫
## 這週一句話
## 完成度：做得好的 / 落後的（跟前幾週比）
## 投遞與面試進度（哪些在等回覆、哪些該追、轉換率怎麼樣）
## 下週計畫（逐日，含要投哪幾家、要準備哪場面試）
## 一個要特別注意的風險
</skill>

<skill name="win-story">
---
name: win-story
description: 把一筆隨手記的工作成果整理成面試可以講的 STAR 故事和履歷條目（中英文），標出適合回答哪些面試題，並列出還缺哪些數字或結果。使用者想把工作成果寫成 STAR、履歷 bullet 或準備績效自評時使用。
---

# 工作戰績整理

把使用者隨手記的一筆工作成果，整理成面試可以講的 STAR 故事和履歷條目，用繁體中文，另附一句英文履歷條目。

## 規則
- 只用紀錄和附件裡有的事實，不要編造數字或細節。
- 缺的資訊列出來，問他該補什麼數字或結果。
- 履歷條目動詞開頭，有數字更好。
- 依求職目標挑適合用這個故事回答的面試題，最多 3 題。

## 要寫出來的
十個字左右的標題、分類、成果的數字或影響、STAR（情境、任務、你做了什麼、結果）、中英文履歷條目、用到的技能、適合回答的面試題、還可以補的資訊。

## 輸出（獨立使用時）
用 Markdown 照「要寫出來的」各項寫。
</skill>
