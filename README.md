# Central Marination Pilot｜中央醃製測試管理

KFC Taiwan OPS 專案管理系統（2027 Pilot）。

## 已實作

- 40家Pilot餐廳（北一10、北二9、中一21，含新竹11店）。
- 週別／RC篩選、回饋進度、未回饋清單、CSV匯出與複製通知。
- RC Excel：工時及GES分別判斷是否實際填答；空白範本列不視為已回饋，數值0為有效。
- OP Excel：餐廳店號＋週起日合併系統數據，拒絕只有RC彙總的報表。
- 簡要GES與SPMH統計、異常與改善追蹤。
- 每週趨勢：全市場、Pilot Total、既有2→6、新增0→6；實際值、前期變化、RC篩選及Excel匯出。不設目標或對照餐廳。
- 週起日預設有資料的最新完整週；可手動選擇其他週。
- 全市場：完整餐廳明細OP報表可勾選同步彙總；另提供全市場每週彙總Excel範本及匯入（含GES）。缺少市場資料不以Pilot替代。
- Supabase Auth登入，僅授權Email可讀寫；不在GitHub存放商業資料或伺服端密鑰。

## 資料庫

- Supabase project: `gypknjyelbibnigwlnun` (yu1 / DE-Manpower)
- Schema: `central_marination`（stores、weekly_feedback、weekly_ops、weekly_market、import_log）
- 透過獨立的 public RPC 存取（security invoker + RLS），拒絕匿名讀取或寫入。
- **正式資料沒有存放在Repository內。**

## 上線前操作（必要）

1. GitHub `Settings → Pages`，在 **Build and deployment** 選擇 **Deploy from a branch**，Branch 選 `main`，Folder 選 `/(root)`，點 Save。
2. 預計網址：`https://linyu79813-hue.github.io/central-marination-pilot/`。請以 GitHub Pages 頁面實際顯示之網址為準。
3. Supabase → Authentication → Users → Add user，確認 `admin@kfctaiwan.com` 管理員帳號（沿用現有管理員帳號）。請依Supabase介面選擇傳送邀請或建立密碼，勿在聊天中提供密碼。
4. 以該帳號登入網站。Email OTP如需數字驗證碼，應在 Supabase Auth Email Template 中確認 `{{ .Token }}` 設定；否則使用密碼登入。
5. 第一次登入後，可上傳既有 RC Excel。**請勿上傳原始內部營運資料到公開GitHub。**

## 資料處理規則

- RC：北一 Ron（10）、北二 Yvonne（9）、中一 Michelle（21），新竹11店屬中一管理、cohort = new。
- Pilot正式測試自2027-01-12起，2026-11-30起收集基準週資料。
- 依照 `store_code + week_start` 合併，不覆蓋已存在的非空白欄位。
- RC回饋及OP營運數據分離；系統已有SPMH也不代表RC回饋完成。
- 目前完成判定：醃漬工時欄、異常原因或改善行動任一有值，視為工時頁有回饋；GES有效份數、好吃度或文字欄位任一有值，視為GES頁有回饋。工時／GES兩者都有才算完整。
- 本版不包含AI自動分析或自動寄送提醒；也未包含完整的COL及對照店成效歸因。

## 技術

HTML / CSS / Vanilla JS；SheetJS XLSX 0.18.5 (browser CDN)；Supabase REST / Auth / RPC。

## 安全與限制

GitHub Pages 是公開可訪問的靜態前端，實際營運資料由Supabase的RLS保護。前端採用可公開的publishable key，沒有service_role或secret key。務必維持授權Email白名單、Auth驗證、RLS。管理員如需更換Email，應同步調整資料庫 RLS 並安排新Auth帳號。