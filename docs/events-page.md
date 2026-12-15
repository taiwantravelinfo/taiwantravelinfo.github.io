# 全台活動頁

- `events.html`：園遊會主視覺、主打活動海報、活動節目單。
- `event_info.html?id=<EventID>`：完整介紹、照片與署名、活動時間、地址、電話、費用、交通、停車、備註、主辦單位及官方網站。
- `js/event_data.js`：JSON 讀取、翻譯對應、安全連結及地點正規化。
- `js/event_status.js`：App 共用規範的時間、7 天保留、狀態及排序。
- `js/events.js`：頁面互動、組合篩選、詳細頁與收藏。
- `js/events_i18n.js`：12 種介面語言。後端德文內容採英文備援，與全站規則一致。
- `css/events.css`：暖紙色、朱紅、芥末黃、旗串、條紋棚簷與票券造型。

## 資料來源

主要資料使用 `https://raw.githubusercontent.com/qn5566/ActivityEvent/main/data/{lang}/EventList.json`。
可用 `window.EVENT_LIST_URL` 覆寫模板。

中文主資料提供穩定 ID、縣市、日期及座標；翻譯未提供的欄位或活動會保留中文內容。
遠端中文無法載入時改讀 `data/events.json`。此檔為 2026-12-14 的完整中文快照，包含 1,336 筆，介面會標示正在使用備用資料並提供重試。
更新本地備援時，以 ActivityEvent 專案 `data/zh/EventList.json` 的最新內容覆寫，保留根層 UpdateTime。

日期預設不限範圍，列表遵守 App 的日期篩選規範；另提供今天、這個週末、本月等主動選取的條件。
活動狀態、區域、縣市與搜尋字詞可以組合。日期篩選選取後，時間未知的活動不視為已確認在該期間舉行。
活動取消會顯示提示，不額外隱藏。尚未定義的活動分類代碼不自行命名。
費用欄位 0 不直接顯示成付費；沒有 FeeInfo 時顯示「費用請洽主辦單位」，明確標記免費時才顯示免費。

## 互動與維護

每次顯示 18 筆，可按「再看一些活動」載入更多。篩選條件保存在網址，返回列表或切換語言時保留。
卡片與詳細頁可收藏到既有的離線收藏夾。主視覺只從仍可顯示的活動中選取，優先進行中的市集與節慶；此選擇不影響列表的 App 排序。
圖片失效時使用本地 SVG 替代圖。資料及網址經過跳脫與協定檢查，不執行來源內容中的 HTML。

檢查：`node --test scripts/test_events.cjs scripts/test_event_status.cjs scripts/test_category_ui.cjs scripts/test_site_footer.cjs`。
