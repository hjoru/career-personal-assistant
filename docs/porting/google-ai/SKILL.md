---
name: port-upstream-to-google-ai
description: 把上游 career-personal-assistant（claude.ai artifact 版）的新改動，移植到 Google 版 repo career-personal-assistant-google-ai（Google AI Studio：Express + Gemini + IndexedDB + Gmail OAuth）。自動同步 workflow 開 PR 前使用；人手動同步上游時也用這份。
---

# 把上游改動移植到 Google 版

上游 [`career-personal-assistant`](https://github.com/hjoru/career-personal-assistant) 是唯一的功能來源。Google 版 [`career-personal-assistant-google-ai`](https://github.com/hjoru/career-personal-assistant-google-ai) 共用上游的 app（`artifact/`、`skills/`），只換掉「怎麼呼叫 AI、連接器和儲存」那一層。

這份 skill 講**每次上游有新改動時怎麼同步**。第一次怎麼改寫成 Google AI Studio 應用，看 Google 版的 `claude-artifact-to-aistudio` skill（`docs/skills/claude-artifact-to-aistudio/SKILL.md`）：它有轉接層的技術細節和避坑清單，移植時要遵守。兩份衝突時以這份為準。

**上游改了結構（搬檔案、加新的執行期能力、改 `web/runtime/` 的介面）時，同一個 commit 要更新這份 skill**，否則下一次同步會照舊的規則做。

## 原則

1. **功能只在上游改。** Google 版不新增、不刪減 app 功能。
2. **共用檔案原樣複製，Google 版不改。** 要 Google 版不同的地方，放在轉接層，或在 `scripts/build-web.mjs` 產生 `web/dist/` 時轉換（`neutralizeClaudeCopy()`）。
3. **只移植這次 diff 裡有的東西。** 不順手重構、不改格式、不升級套件。
4. **不確定就不要猜。** 寫在 PR 說明的「要人工確認」。

## 步驟

### 1. 讀資料

自動同步時 workflow 會準備好 `.sync/`：

| 檔案 | 內容 |
|---|---|
| `.sync/commits.txt` | 這次要移植的上游 commit |
| `.sync/stat.txt` | 上游改了哪些檔案 |
| `.sync/shared.diff` | `artifact/`、`skills/` 的改動。**已經原樣複製好了**，看它是為了知道 app 用到什麼新能力、新參數、新文案 |
| `.sync/upstream.diff` | 其他檔案的改動，要逐段判斷移植或略過 |

手動同步時，自己用 `git diff <上次同步的上游 commit> <新 commit>` 產生同樣的資料，上次同步的 commit 記在 `.upstream-sha`。

先把 `commits.txt` 每個 commit 想成「它想做到什麼」，再看 diff。移植的是意圖，不是逐行照抄。

### 2. 把每個改動分類

| 類別 | 檔案 | 怎麼處理 |
|---|---|---|
| 共用（已原樣複製） | `artifact/`（`capabilities.json` 除外）、`skills/`、`LICENSE` | 不要再改。從 `shared.diff` 找出要調整轉接層的地方（第 3 步） |
| 轉接（照 diff 移植） | `web/runtime/ai.js`、`main.js`、`settings-ui.js`、`db-local.js`、`idb.js`、`shim.js`、`speech.js`、`web/sw.js`、`scripts/build-web.mjs`、`README.md`、`README.en.md` | 跟平台無關的部分移植，Google 版特有的內容保留 |
| 只在 Google 版 | `server.js`、`package.json`、`bun.lock`、`metadata.json`、`firebase-applet-config.json`、`public/`、`web/runtime/gmail.js`、`docs/skills/`、`docs/screenshots/` | 只在第 3 步說要改時才改（例如新的模型等級要加到 `server.js`） |
| 各自維護 | `.github/`、`.upstream-sha` | 不同步。Google 版只留 `.github/workflows/sync-upstream.yml` |
| 只在上游 | `artifact/capabilities.json`、`install/`、`web/README.md`、`.github/workflows/pages.yml`、`docs/porting/`、`docs/articles/` | 不要加回 Google 版。`install/` 裡跟功能有關的說明，改寫到 Google 版 README 對應的段落 |

上游新增的檔案，依用途歸到上表的類別，在 PR 說明寫出你怎麼歸類。

### 3. 逐類移植

#### 3.1 app.js 用到新的執行期能力

`artifact/app.js` 用 `claude.use("<能力>")` 取得能力。在 `shared.diff` 搜尋 `claude.use(`、`.sample(`、`sample.json(`、`mcp.call(`、`tts`、`dictation`。

| 能力 | 上游 | Google 版 |
|---|---|---|
| `db`、`assets` | artifact 內建資料庫／`db-local.js` + `sw.js` | 同：IndexedDB，不能用時 `{memory:true}` |
| `sample` | artifact 內建 Claude／`ai.js`（使用者自備 key） | `ai.js` 呼叫 `POST /api/ai/generate`；`server.js` 用環境變數 `GEMINI_API_KEY` 和 `@google/genai` 呼叫 Gemini |
| `tts`、`dictation` | artifact 內建／`speech.js` | `speech.js`（Web Speech） |
| `mcp` | claude.ai 連接器（Gmail、Google 試算表） | `gmail.js`：只支援 Gmail 的 `search_threads`、`get_thread`；其他 server 丟 `held_export` |

- **新的能力**：在 `web/runtime/main.js` 的 `caps` 加上實作；做不到就不加（`use()` 丟 `unavailable`，app.js 會處理），寫在 PR 說明。
- **`mcp` 的新工具**：Gmail 的在 `gmail.js` 補上，只能用 `gmail.readonly`。其他 server（例如 Google 試算表）不要自己實作，寫在 PR 說明。

#### 3.2 sample 的參數或模型等級

- `sample(輸入, { onText, signal, webSearch, images, effort, model, modelTier })` 的新參數：在 `ai.js` 的 `builtinSample()` 放進送給 `/api/ai/generate` 的 `opts`，再到 `server.js` 對應成 Gemini 的參數。Gemini 沒有對應的就忽略，不要報錯。
- 新的 `modelTier`：`ai.js` 的 `TIERS.builtin`、`server.js` 的 `TIER_MODELS`、`ALLOWED_MODELS` 三處都要加，用 Gemini 的模型。
- 上游改了 Claude／Gemini 模型名稱、使用者自備 key 的設定：**略過**，Google 版不用使用者的 key。
- 上游改了 `ai.js` 的共用小工具（`asTurns`、`toBase64`、`parseJson`、`IMG_TYPES`、錯誤代碼）：照搬。

#### 3.3 介面文案提到 Claude

- **不要改 `artifact/`。** 在 `scripts/build-web.mjs` 的 `neutralizeClaudeCopy()` 加規則，改成中性的「AI」。`index.html`、`app.js`、`i18n-en.js` 三個檔案要套用同一組轉換，中英文 key 才對得上。
- 技術識別字（`window.claude`、`claude.ai` 網址、`Claude in Chrome`、模型 ID、對話角色 `我|Claude`）要加進 `PROTECTED_PATTERNS`。regex 要窄：`/「Claude[:：]/g`，不是 `/Claude[:：]/g`。
- Build 後檢查：`grep -o "Claude[^\"<]\{0,20\}" web/dist/app.js web/dist/index.html | sort | uniq -c`，新出現、使用者看得到的列在 PR 說明。

#### 3.4 英文對照表

- `artifact/i18n-en.js` 是共用檔案，原樣複製。
- **只有 Google 版才有的中文字串**（Gmail 連線卡片、預設 AI 狀態），英文不能放在 `artifact/i18n-en.js`，同步會被覆蓋。要在 `build-web.mjs` 產生 `web/dist/i18n-en.js` 時加進去（例如 `Object.assign(window.JH_EN, {...})` 接在檔案後面）。
- 檢查：`settings-ui.js`、`gmail.js` 用到的中文字串，在 `web/dist/i18n-en.js` 查得到。

#### 3.5 settings-ui.js

- 保留 Google 版自己的卡片：預設 AI（Gemini）狀態、Gmail 連線（Sign in with Google）。
- 上游改了跟平台無關的部分（備份與匯入、藏起不適用的功能、提醒）：移植。
- 上游改的是「選 Claude／Gemini、貼 API key」的卡片：略過。

#### 3.6 只有 Claude 環境才能用的功能

上游新增只能在 claude.ai 或 Claude in Chrome 用的功能時，Google 版在 `settings-ui.js` 把它藏起來。**用元素 ID 找**（例如 `document.getElementById("lc-sync-copy")?.closest(".card")`），不要比對中文標題（英文介面下會失效）。不要刪 `artifact/` 的程式。

#### 3.7 README

- 功能介紹、功能表格跟上游同步，「Claude」改成中性說法。
- 安裝與部署段落是 Google 版自己的（Google AI Studio：Import from GitHub、Settings > Secrets 設 `GEMINI_API_KEY`、Publish），不要換成上游的方式。
- 截圖不動；上游加了新截圖的，在 PR 說明列出要補拍哪些。截圖要先遮掉專案名稱、專案 ID、帳號 Email。

### 4. 改轉接層時的避坑清單

- `package.json` 不要加 `"type": "module"`：`artifact/*.test.js` 用 CommonJS `require()`。`server.js` 用 CommonJS，build 腳本 `.mjs`，瀏覽器模組 ESM。
- SSE 串流不要用 `req.destroyed` 判斷使用者離開（`express.json()` 讀完 body 就是 `true`），用 `res.on("close")` 加 `res.writableEnded`。
- 錯誤分類：`402`（`prepayment credits are depleted`）要先於 `429` 判斷，regex 不要寫太寬。
- 多輪對話（`turns.length > 1`）或串流一律用主模型，即使 `effort: "low"`；單輪 JSON 擷取和 `modelTier: "quick"` 才用快速模型。
- `webSearch` 遇到 `429`：拿掉搜尋工具重試一次，回 `sources: []`、`webSearchFallback: true`，非 JSON 回覆開頭加提醒。
- `/api/ai/status` 只回 `{ available, provider, defaultModel, fastModel, tiers }`，不回金鑰或任何敏感資訊。
- 改寫 `<select>` 時寫原始中文 `<option>`，不要複製被 `i18n.js` 翻譯過的 `outerHTML`。
- Gmail access token 只放記憶體，不寫進 `localStorage`／`sessionStorage`。
- 語音辨識 `onerror` 時先送 `state: "idle"` 再 reject。
- 跟 app 無關的 skill 放 `docs/skills/`，不要放 `skills/`（測試會檢查 `skills/` 跟 `artifact/skills.js` 一致）。

### 5. 驗收

全部通過才算完成；沒通過的，修好或寫在 PR 說明：

```bash
npm install
npm test          # artifact 的單元測試
npm run lint      # 語法檢查
npm run build     # 產生 web/dist/
node --check web/dist/app.js && node --check web/dist/i18n-en.js
```

再做 3.3、3.4 的檢查。有 `GEMINI_API_KEY` 的話，啟動 `npm start` 實際呼叫 `/api/ai/status` 和 `/api/ai/generate`（JSON 走快速模型、多輪串流走主模型）；CI 裡沒有 key 就略過，寫在 PR 說明。

### 6. 寫 PR 說明

自動同步時寫到 `.sync/pr-body.md`，用繁體中文：

```
## 上游改動
<上游 commit 範圍，每個 commit 一行：標題＋它想做到什麼>

## 原樣複製
<artifact/、skills/ 有變動的檔案>

## 移植
- <檔案>：<做了什麼、為什麼>

## 略過
- <上游改動>：<為什麼 Google 版不需要>

## 要人工確認
- <需要人決定或做不到的：要補拍的截圖、Gemini 沒有對應的功能、沒實作的連接器>

## 驗收結果
<npm test / lint / build 的結果，以及 3.3、3.4 的檢查結果>
```

## 安全與隱私

- 不把任何 API key、token、密碼寫進 repo，也不在畫面做 API key 輸入框。Gemini key 只在伺服器環境變數 `GEMINI_API_KEY`。
- `firebase-applet-config.json` 不改，內容不貼進 PR 說明或 log。
- 不加真實個人資料。範例用虛構的公司（Orbit Payments、Northwind Data、Riverstone Bank、Lumen Retail）、`(02)0000-0000`、`@example.com`、「範例路」；不用格式正確的身分證字號。
- Gmail 只用 `gmail.readonly`。

## 不要做

- 不改 `artifact/`、`skills/`（已經原樣複製）。
- 不改 `.upstream-sha`、`.github/`（workflow 負責）。
- 不 commit、不 push、不合併 PR、不改 repo 設定或 secrets。
- 不把上游的 git 歷史合併進來（兩個 repo 沒有共同歷史），只移植檔案內容。
