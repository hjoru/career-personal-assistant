# 移植到 Google 版的 guideline

給自動同步用的 Claude Code 看：這個 repo（上游）有新 commit 時，照這份把改動移植到 Google 版 repo [`career-personal-assistant-google-ai`](https://github.com/hjoru/career-personal-assistant-google-ai)。人要手動移植時也照這份做。

Google 版 repo 另外有一份 `docs/skills/claude-artifact-to-aistudio/SKILL.md`，記錄**第一次**怎麼把 artifact 改寫成 Google AI Studio 網頁應用（轉接層怎麼做、伺服端 AI 路由、建置期去品牌化、踩過的雷）。這份 guideline 講的是**之後每次**上游有新改動時怎麼同步。兩份衝突時以這份為準（例如那份說清掉 `.github/`，但同步用的 workflow 要留著）；移植轉接層時，那份的技術細節和避坑清單要遵守。

**改了這個 repo 的結構（搬檔案、加新的執行期能力、改 `web/runtime/` 的介面）時，同一個 commit 要更新這份 guideline**，不然下一次自動同步會照舊的規則做。

## 1. 原則

1. **上游是唯一來源。** 功能、頁面、skill、個資保護都只在上游改。Google 版只負責「換掉呼叫 AI 和連接器的那一層」。
2. **共用檔案原樣複製，Google 版不改它們。** 需要不同的文案或行為，放在轉接層，或在 `scripts/build-web.mjs` 產生 `web/dist/` 時轉換（Google 版已經有 `neutralizeClaudeCopy()` 這樣做）。
3. **改動越小越好。** 只移植這次上游 diff 裡有的東西，不順手重構、不改格式、不升級套件。
4. **不確定就不要猜。** 移植不了或需要人決定的，寫在 PR 說明的「要人工確認」，不要硬做。

## 2. 檔案分類

| 類別 | 檔案 | 怎麼處理 |
|---|---|---|
| 共用（原樣複製） | `artifact/`（`capabilities.json` 除外）、`skills/`、`LICENSE` | 同步腳本已經直接複製上游版本，**不要再改**。需要 Google 版不同的地方，改轉接層或 build 轉換 |
| 轉接（照 diff 移植） | `web/runtime/ai.js`、`main.js`、`settings-ui.js`、`db-local.js`、`idb.js`、`shim.js`、`speech.js`、`web/sw.js`、`scripts/build-web.mjs`、`README.md`、`README.en.md` | 看上游這次對它們的 diff，把**跟平台無關的部分**移植過去，Google 版特有的內容保留（見第 3 節） |
| 只在 Google 版（不要動） | `server.js`、`package.json`、`bun.lock`、`metadata.json`、`firebase-applet-config.json`、`public/`、`web/runtime/gmail.js`、`docs/skills/`、`docs/screenshots/` | 除非第 3 節說要改（例如新的模型等級要加到 `server.js`），否則不動 |
| 各自維護（不同步） | `.github/`、`.upstream-sha` | Google 版只留同步用的 `.github/workflows/sync-upstream.yml` |
| 只在上游（不要搬） | `artifact/capabilities.json`（claude.ai artifact 才用得到）、`install/`、`web/README.md`、`.github/workflows/pages.yml`、`docs/porting/`、`docs/articles/` | Google 版已經刪掉，不要加回來。上游在 `install/` 改了跟功能有關的說明，改寫到 Google 版 README 對應的段落 |

上游新增的檔案：`artifact/`、`skills/` 底下的由腳本複製；其他位置的，依它的用途歸到上表的類別，在 PR 說明寫出你怎麼歸類。

## 3. 各種上游改動怎麼移植

### 3.1 app.js 用到新的執行期能力

`artifact/app.js` 透過 `claude.use("<能力>")` 取得能力。兩邊的對應：

| 能力 | 上游（claude.ai artifact／網頁版） | Google 版 |
|---|---|---|
| `db` | artifact 內建資料庫／`db-local.js` | `db-local.js`（IndexedDB；不能用時 `{memory:true}`） |
| `sample` | artifact 內建 Claude／`ai.js`（使用者自備 key） | `ai.js` 呼叫伺服器 `POST /api/ai/generate`，`server.js` 用環境變數 `GEMINI_API_KEY` 呼叫 Gemini |
| `tts`、`dictation` | artifact 內建／`speech.js` | `speech.js`（瀏覽器 Web Speech） |
| `assets` | artifact 內建／`db-local.js` + `sw.js` | 同網頁版 |
| `mcp` | claude.ai 連接器（Gmail、Google 試算表） | `gmail.js`：只支援 Gmail 的 `search_threads`、`get_thread`；其他 server 丟出 `held_export` 錯誤 |

- 上游開始用一個**新的能力**：在 `web/runtime/main.js` 的 `caps` 加上實作；做不到就不加（`use()` 會丟出 `unavailable`，app.js 本來就會處理），並在 PR 說明寫出來。
- 上游用到 **`mcp` 的新工具**：Gmail 的工具在 `gmail.js` 補上（只能用 `gmail.readonly` 權限）；其他 server（例如 Google 試算表）不要自己實作，寫在 PR 說明。

### 3.2 sample 的參數或模型等級改了

- `sample(輸入, { onText, signal, webSearch, images, effort, model, modelTier })` 的新參數：在 `ai.js` 的 `builtinSample()` 把它放進送給 `/api/ai/generate` 的 `opts`，再到 `server.js` 對應成 Gemini 的參數。Gemini 沒有對應的就忽略，不要報錯。
- 新的模型等級（`modelTier`）：`ai.js` 的 `TIERS.builtin`、`server.js` 的 `TIER_MODELS` 和 `ALLOWED_MODELS` 三處都要加，用 Gemini 的模型。
- 上游改了 Claude 或 Gemini 的模型名稱、或使用者自備 key 的設定：**Google 版不用使用者的 key，這類改動略過**。
- 上游在 `ai.js` 改了共用的小工具（`asTurns`、`toBase64`、`parseJson`、`IMG_TYPES`、錯誤代碼）：照搬。

### 3.3 介面文案提到 Claude

- 共用檔案裡的「Claude」文案**不要改 `artifact/`**。在 `scripts/build-web.mjs` 的 `neutralizeClaudeCopy()` 加轉換規則，改成中性的「AI」。
- 技術識別字（`window.claude`、`claude.ai` 網址、`Claude in Chrome`、模型 ID 等）已經在 `PROTECTED_PATTERNS` 保護，新的識別字也加進去。
- Build 後檢查：`grep -o "Claude[^\"<]\{0,20\}" web/dist/app.js web/dist/index.html | sort | uniq -c`，把新出現、使用者看得到的文案列在 PR 說明。

### 3.4 英文對照表

- `artifact/i18n-en.js` 是共用檔案，原樣複製。
- **只有 Google 版才有的中文字串**（例如 Gmail 連線卡片、預設 AI 狀態的文字），英文翻譯不能放在 `artifact/i18n-en.js`，同步時會被覆蓋。要在 `scripts/build-web.mjs` 產生 `web/dist/i18n-en.js` 時加進去。
- 每次同步後檢查：Google 版自己的畫面（`settings-ui.js`、`gmail.js`）用到的中文字串，在 `web/dist/i18n-en.js` 都還查得到。

### 3.5 settings-ui.js

- Google 版保留自己的卡片：預設 AI（Gemini）狀態、Gmail 連線（Sign in with Google）。
- 上游新增或改了跟平台無關的部分（備份與匯入、藏起不適用的功能、提醒文字）：移植過去。
- 上游改的是「選 Claude／Gemini、貼 API key」的卡片：略過。

### 3.6 只有 Claude 環境才能用的功能

上游新增只能在 claude.ai 或 Claude in Chrome 使用的功能時，Google 版要在 `settings-ui.js` 用既有的方式藏起來（跟現在藏起擴充功能區塊一樣），不要刪 `artifact/` 的程式。

### 3.7 README 與安裝說明

- 功能介紹、功能表格：跟上游同步，但把「Claude」改成中性說法，安裝與部署段落保持 Google 版（Google AI Studio、`GEMINI_API_KEY`）。
- 截圖不動（Google 版有自己的截圖）；上游加了新的截圖項目，在 PR 說明列出要補拍哪些。
- 安裝與部署段落是 Google 版自己的（Google AI Studio：Import from GitHub、Settings > Secrets 設 `GEMINI_API_KEY`、Publish），不要換成上游的 claude.ai 安裝方式。

## 4. 安全與隱私（一定要遵守）

- 不要把任何 API key、token、密碼寫進 repo。Gemini key 只存在伺服器環境變數 `GEMINI_API_KEY`。
- `firebase-applet-config.json` 不要改、不要把內容貼進 PR 說明或 log。
- 不加任何真實的個人資料。範例一律用虛構的公司（Orbit Payments、Northwind Data、Riverstone Bank、Lumen Retail）、`(02)0000-0000`、`@example.com`、「範例路」；不要用格式正確的身分證字號。
- Gmail 只用唯讀權限（`gmail.readonly`），不要加寄信、刪信的權限。

## 4.5 轉接層的避坑清單（摘自 Google 版 skill）

移植 `server.js`、`web/runtime/`、`build-web.mjs` 時特別注意：

- `package.json` 不要加 `"type": "module"`：`artifact/*.test.js` 用 CommonJS `require()`。`server.js` 用 CommonJS，build 腳本用 `.mjs`，瀏覽器模組用 ESM。
- SSE 串流不要用 `req.destroyed` 判斷使用者離開（`express.json()` 讀完 body 就是 `true`），用 `res.on("close")` 加 `res.writableEnded`。
- 錯誤分類：`402`（`prepayment credits are depleted`）要先於 `429` 判斷，regex 不要寫太寬。
- 多輪對話（`turns.length > 1`）或串流一律用主模型，即使 `effort: "low"`；單輪 JSON 擷取和 `modelTier: "quick"` 才用快速模型。
- `webSearch` 遇到 `429` 時拿掉搜尋工具重試一次，回 `sources: []` 和 `webSearchFallback: true`，非 JSON 回覆開頭加提醒。
- 藏起不適用的卡片用元素 ID（例如 `document.getElementById("lc-sync-copy")?.closest(".card")`），不要比對中文標題；改寫 `<select>` 時寫原始中文 `<option>`，不要複製被 `i18n.js` 翻譯過的 `outerHTML`。
- 保護識別字的 regex 要窄（`/「Claude[:：]/g`，不是 `/Claude[:：]/g`），`index.html`、`app.js`、`i18n-en.js` 三個檔案套用同一組轉換，中英文 key 才對得上。
- Gmail 的 access token 只放記憶體，不寫進 `localStorage`／`sessionStorage`。
- 語音辨識 `onerror` 時先送 `state: "idle"` 再 reject。
- 跟 app 無關的 skill 放 `docs/skills/`，不要放 `skills/`（測試會檢查 `skills/` 跟 `artifact/skills.js` 一致）。

## 5. 驗收

依序執行，全部通過才算完成；沒通過的，修好或寫在 PR 說明：

```bash
npm install
npm test          # artifact 的單元測試
npm run lint      # 語法檢查
npm run build     # 產生 web/dist/
```

再做第 3.3、3.4 節的檢查。可以的話，照 Google 版 skill 的「四層驗證」實際呼叫 `/api/ai/status`、`/api/ai/generate`（需要 `GEMINI_API_KEY`，CI 裡沒有就略過並寫在 PR 說明）。

## 6. 不要做的事

- 不要改 `artifact/`、`skills/`（腳本已經複製上游版本）。
- 不要改 `.upstream-sha`（workflow 會更新）。
- 不要合併 PR、不要推到 `main`、不要改 repo 設定或 secrets。
- 不要把上游的 commit 歷史合併進來（兩個 repo 沒有共同歷史），只移植檔案內容。

## 7. PR 說明格式

```
## 上游改動
<上游 commit 範圍與每個 commit 一行標題>

## 原樣複製
<artifact/、skills/ 有變動的檔案>

## 移植
- <檔案>：<做了什麼、為什麼>

## 略過
- <上游改動>：<為什麼 Google 版不需要>

## 要人工確認
- <需要人決定或沒辦法自動做的，例如要補拍的截圖、Gemini 沒有對應的功能>

## 驗收結果
<npm test / lint / build 的結果，以及第 3.3、3.4 節的檢查結果>
```
