# GTM、SEO 與分享預覽檢查

檢查日期：2026-12-15（台灣）。

## 追蹤結果

- 線上首頁 `https://taiwantravelinfo.github.io/` 有載入共用 `js/analytics.js`。
- GTM `GTM-N38CZ8XN` 公開容器正常回應，包含 GA4 設定。
- 使用 Chrome 開啟線上首頁，確認有 GTM 載入請求及 1 次 GA4 收集請求。
- `analytics.js` 具有重複載入保護；未另加第二套 GA 初始化，避免重複計算。
- 補齊新活動頁、活動詳細頁、景點詳細頁及米其林詳細頁缺少的 GTM noscript iframe。

這些檢查確認追蹤程式與請求有運作；搜尋排名、實際流量增減及 Google 收錄情況仍需查看 GA4／Search Console 的報表，不能單憑 HTML 判斷。

## 已補齊的設定

57 個有載入正式追蹤程式的公開頁面：17 個根目錄頁、38 篇 blog 文章與 2 個 app 頁。

- Chrome / Google 搜尋可讀的 favicon：ICO、32 / 48 / 96px PNG。
- iOS 儲存捷徑圖示：180px apple-touch-icon。
- 靜態 HTML 的 Open Graph 與 Twitter Card 標題、描述、網址、分享圖、圖片尺寸與說明。
- 共用分享圖 `assets/social-share.jpg`：1200 × 630，沿用現有台灣主視覺照片與品牌 Logo，加入網站名稱。
- 原本缺少的 canonical、description，以及新詳細頁的語言替代連結。
- 移除舊 blog 指向 `cafe.html?article=…` 的 31 筆錯誤 hreflang 標籤。該咖啡頁不再解析這些文章參數；保留可用的原文章語言配對。
- 景點頁 title / description 改為現有內容描述，移除舊瀑布流與 Booking 等過時文案。
- sitemap 檔案與 robots.txt 引用已檢查，活動列表包含在 sitemap 中。

`js/site-meta.js` 在頁面載入及詳細內容更新後，同步 canonical、OG 與 Twitter 的標題、描述及網址。詳細頁保留 id / slug；會排除追蹤與列表篩選參數，語言切換連結保留詳細頁 ID。

## 靜態網站的預覽方式

LINE、Facebook 等分享爬蟲通常只讀初始 HTML；本次直接把預設縮圖寫進 HTML，沒有依賴 JavaScript 才補標籤。

活動、景點、咖啡等以 query ID 載入的詳細頁，目前共用品牌縮圖及初始頁面標題。瀏覽器載入完成後會顯示該項目的標題與描述；若要每筆活動在社群上都有獨立的照片與文案，需要額外預先產生各項目的靜態頁或使用伺服器回應專屬 metadata，不能只靠前端修改 OG。

本次為工作區修改，尚未執行提交、推送或發布。正式發布新 HTML、JS、favicon 和分享圖後，公開網址才會提供新設定；既有分享可能仍使用平台快取。

## 維護與驗證

新增正式頁面後執行：

```sh
python3 scripts/sync_site_metadata.py
python3 scripts/check_site_metadata.py
node --test scripts/test_site_meta.cjs
```

同步器只處理根目錄、blog 與 app 中已載入 `js/analytics.js` 的正式頁，不改備份、驗證檔或未追蹤的設計稿。生成流程可重複執行，不會累積重複標籤。

擴充檢查另發現既有報導測試 `the twelve bundled editions contain ten displayable samples with matching IDs` 失敗：目前可顯示 1 筆，測試預期 10 筆。該測試、報導程式與中文資料均與 HEAD 相同，確認不是本次 metadata 修改造成；未更動報導資料或放寬測試。SEO／GTM 專項檢查均通過。
