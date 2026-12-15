# 景點詳細頁資料對應

`spots.html` 的照片與名稱連至 `spot_info.html?id=<AttractionID>&lang=<語言>`。
詳細頁沿用 `loadSpotsContent` 載入多語資料，以 ID 對應中文備援及獨立票價、時段資料；網址保留城市與搜尋字詞，供返回列表使用。

## 資料分析

2026-12-15 檢視 ActivityEvent `data/zh/AttractionList.json`：共 5,945 筆景點，檔案更新時間為 2026-12-14。以下數量是當次快照，頁面持續讀取遠端最新資料。

| 資料欄位 | 非空筆數 | 詳細頁用途 |
| --- | ---: | --- |
| AttractionID / AttractionName | 5,945 | 穩定網址、標題及跨檔對應 |
| Description | 5,945 | 完整介紹，保留換行 |
| Images | 5,945 | 主圖、完整相簿、名稱、說明與關鍵字；照片可開原圖 |
| PostalAddress | 5,945 | 縣市、鄉鎮、街道地址、郵遞區號 |
| PositionLat / PositionLon | 5,945 | 地圖導航與座標 |
| Telephones | 5,945 | 全部電話及撥號連結 |
| IsPublicAccess | 5,945 | 是否對外開放，保留 0 值 |
| ServiceTimeInfo | 1,596 | 文字版開放時間 |
| IsAccessibleForFree | 858 | 免費或非免費入場；未提供時不推斷 |
| Organizations | 747 | 管理／資料單位、網站、電話及 email |
| TrafficInfo | 724 | 完整交通資訊 |
| WebsiteURL | 434 | 官方網站 |
| FeeInfo | 382 | 文字票價資訊 |
| AlternateNames | 232 | 別名 |
| MapURLs | 188 | 園區導覽圖連結 |
| VisitDuration | 169 | 建議停留分鐘；0 視為未提供，不顯示 |
| ReservationURLs | 154 | 原始預約／購票連結 |
| Remarks | 121 | 注意事項 |
| ParkingInfo | 71 | 停車資訊 |
| SocialMediaURLs | 45 | 社群與影音連結 |
| Tags | 42 | 主題標籤 |
| LocatedCities | 15 | 跨縣市涵蓋範圍 |
| SameAsURLs | 1 | 延伸資訊 |
| PaymentMethods | 1 | 現金、信用卡、行動支付、電子票證等 |
| UpdateTime | 5,945 | 景點資料更新日期 |

另有兩份以 `AttractionID` 對應的資料：

- `AttractionFeeList.json`：127 筆，顯示 Fees 的票種、Price、Description、URL。價格 0 正常顯示為 NT$ 0。
- `AttractionServiceTimeList.json`：167 筆，顯示 ServiceTimes 的名稱、適用星期、開始／結束時間、說明、EffectiveDate 與 ExpireDate。

票價及時段各自保留更新日期，不將過往適用期間隱藏；訪客可以看見適用日期。補充檔案載入失敗不阻擋主資料，會顯示提示及重試按鈕。多語補充資料缺少該 ID 或請求失敗時，嘗試中文資料。

## 欄位取捨

- `AttractionClasses`、`Facilities`、`AssetsClass`、`ServiceStatus` 為數字代碼，現有來源未附代碼對照表，尚未轉為旅客標籤，避免將代碼誤解為設施或營業狀態。未來取得同版本官方定義後可補上。
- `CityCode`、`TownCode`、`ProviderID`、`AgencyCode`、`TaxCode`、`Geometry` 等行政或識別欄位不直接放入旅遊內容；其中 Geometry 目前全為 null。
- 圖片 Width、Height 目前皆為 null；不顯示空值。圖片說明保留來源提供的攝影署名。
- 根層 UpdateTime / UpdateInterval 是整份資料集的更新資訊，頁面採各景點、票價及時段紀錄的 UpdateTime。
- 內建舊版備援資料的 `rate`、`duration`、`img`、`desc` 亦能顯示。僅在來源有評分時顯示，不自行產生評分。
- 不將 JSON 欄位中的 HTML 當作可執行內容；外部連結只接受 HTTP/HTTPS，圖片失效時顯示本地替代圖。
- 內容沿用全站多語載入；新增介面提供繁中、英文、日文，其餘語言的新增介面文字暫採英文，景點內容仍依所選語言載入。

驗證：`node --test scripts/test_spot_info.cjs scripts/test_spots.cjs scripts/test_home_community.cjs`。
