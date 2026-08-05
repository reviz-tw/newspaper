# THE FIELD EDITION

一個可直接靜態部署的個人化數位報紙。它不會在瀏覽器呼叫 Mesh MCP、LLM API 或使用任何金鑰；使用者先在可使用 Mesh MCP 的 LLM／Codex 對話取得 JSON，再貼到網站生成版面。

## 本機開啟

此專案沒有建置步驟與套件依賴。由於示範資料以 `fetch` 載入，請用任一靜態伺服器開啟，而非直接雙擊 HTML：

```bash
python3 -m http.server 8000
```

接著瀏覽 `http://localhost:8000`。也可使用 VS Code Live Server 或任何靜態網站主機。

## 使用流程

1. 初次開啟會顯示「如何製作我的報紙」引導，不會預先呈現新聞內容。
2. 點「製作我的報紙」→「取得 JSON」，依偏好選擇主題並複製指令。
3. 在已啟用 Mesh MCP 的 LLM／Codex 對話執行指令，取得純 JSON。
4. 回到「貼上 JSON」貼入，按「貼上並生成」。通過驗證後會保存最近 10 份版次到此瀏覽器的 localStorage。
5. 可於「我的版次」載入、改名、刪除或匯出；頁首可列印／存成 PDF。

## JSON 格式

根層包含 `edition` 與非空的 `stories`。必要欄位：

```text
edition: title, subtitle, date, generatedAt, editionName, preferences
story: id, section, importance (0–100), headline, summary, publishedAt, sources
source: name, url (http/https)
```

可選欄位包含 `layout`、`dek`、`analysis`（也相容中文欄位 `評論`）、`status`、`imageUrl`、`imageCaption`、`perspectives` 與 `relatedStoryIds`。`analysis` 會以「編輯觀察」獨立呈現，必須清楚區分推論與原始報導事實。有可信原始首圖時，請提供 `imageUrl` 和 `imageCaption`；不可編造圖片。頭條會優先顯示首圖，其餘文章則以固定的編輯節奏選擇部分首圖呈現，無圖文章不會產生空白預留。狀態只接受 `confirmed`、`developing`、`disputed`、`allegation`、`analysis`。完整結構與可直接測試的資料請看 `sample-edition.json`。

未知欄位會被安全忽略。URL 錯誤、缺少必要欄位、或無法解析的 JSON 都會顯示可理解的錯誤，不會破壞既有版面。

## 部署

將整個資料夾（至少 `index.html`、`styles.css`、`app.js`、`sample-edition.json`）部署到 GitHub Pages、Netlify、Cloudflare Pages、S3 靜態網站或任一 Web server 即可。沒有後端設定、環境變數或金鑰。

## 檔案

- `index.html`：語意化頁面與製作面板。
- `styles.css`：響應式、列印與無障礙 focus 樣式。
- `app.js`：渲染、驗證、localStorage、下載與互動。
- `sample-edition.json`：9 則全為虛構的中文示範新聞。
