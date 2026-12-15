# 活動日期、篩選與排序

`js/event_status.js` 提供 `EventTimeline`，參照
`ActivityEventFlutter/lib/domain/event_status.dart`。已接入 `events.html` 活動列表與 `event_info.html` 詳細頁，導覽入口位於「城市景點」後。

```html
<script src="js/content_loader.js"></script>
<script src="js/event_status.js"></script>
```

```js
// 同一次列表繪製共用一個 now，避免恰好跨越開始、結束或保留期限時產生不一致。
const now = new Date();
const visibleEvents = EventTimeline.prepareEvents(payload.Events, { now });
for (const event of visibleEvents) {
  const timing = EventTimeline.statusOf(event, { now, lang: getWebLang() });
  // 使用 timing.label、backgroundColor、foregroundColor 畫出狀態標籤。
}
```

- 未開始、進行中：全部保留，沒有未來天數上限。
- 已結束：結束滿 7 天仍保留，超過 7 × 24 小時才移除。
- 缺少任一日期、無法解析，或結束早於開始：保留並顯示「時間未知」。
- 狀態：now < start 為尚未開始；start ≤ now < end 為進行中；now ≥ end 為已結束。
- 排序：進行中 → 尚未開始 → 已結束 → 時間未知。同一狀態維持來源順序，不改動原始陣列及活動資料。
- 支援原始 JSON 的 StartDateTime / EndDateTime，以及 App 的 start / end。
- 僅年月日：開始 00:00:00，結束 23:59:59。支援 `YYYY-MM-DD`、`YYYY/MM/DD` 與中文年月日。
- ISO 日期有時區時依其時區計算；未帶時區時採台灣 UTC+08:00，避免海外訪客因裝置時區而得到不同結果。
- 標籤提供全站 12 種語言。依使用者指定顏色使用藏青 `#24344A`、抹茶綠 `#647653`、朱紅 `#C84938`；未知時間為中性灰。App 原始檔的 wafuu 色名目前實際對應藍色系，此處以本次指定的顏色為準。

日期異常不另外猜測或修正年份：1970 年的有效日期按已結束處理，通常會被 7 天規則移除；2126 年的有效日期則按原始日期判斷，不額外剔除。取消狀態亦不額外隱藏，遵循本次提供的日期篩選規範。

網頁完成載入、重新抓取資料及使用者切換條件時會重新呼叫 prepareEvents。頁面可見時每分鐘更新列表，重新切回頁面也會更新；詳細頁同步更新狀態標籤。

驗證：`node --test scripts/test_event_status.cjs`。
