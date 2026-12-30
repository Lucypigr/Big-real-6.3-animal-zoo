# 小鎖龍與始蛇頸龍 · 0.2.76

從「存檔」選小鎖龍池或始蛇頸龍池，再點「追蹤」。自建園區可從「營運 → 圖鑑與研究」發掘、重建、培育、檢疫後安置。請保留五格直線水道和同高池岸食臺。小鎖龍一般池須先從繁育與家譜試算擴池一格，預留第四隻成年空間。始蛇頸龍一般池可直接配對。

![上排小鎖龍，下排始蛇頸龍，依序為三個游動時點、岸邊攝食與浮升換氣](paddles-0276.jpg)

## 共用母版與差異

沿用六節頸鏈、雙側前後鰭與下顎控制共 25 骨。Blender 4.3.2 僅匯出兩種六檔，近、中、遠分別 37428、14784、6012 三角面。回匯核對頸鏈、左右划水、前後相位、開顎與週期。未使用選配的 Draco 壓縮。再次規劃 90 種均命中快取。配色、軟組織及始蛇頸龍頭骨為推測，比例和管理數值用於遊戲。

|項目|小鎖龍|始蛇頸龍|
|---|---|---|
|頭長、肩位占體長|0.073、0.527|0.088、0.516|
|前鰭、後鰭、弦長參數|0.224、0.198、0.077|0.170、0.179、0.097|
|拍動相位差|1.12|1.58|
|換氣間隔參數（tick）|251|187|
|一般園子代出生 tick|693|618|
|出生後 900 tick 進食次數|2|3|

## 驗證

- 小鎖龍最初設價 $795，示範園只買得起兩隻，第三隻未入園。新物種定價改為 $750，沿用原始 $6000 預算。兩種均從空地完成復育。始蛇頸龍批次曾線索中斷與培育中止，重試安置成功。安置後 600 tick 分別到過 3、11 格，健康皆為 100。[史前 42 種](hatch-0276.json)
- node tools/batch-park.mjs、breeding-batch.mjs、migration-batch.mjs 和 coverage.mjs 均在 tools 目錄。逐種核對兩種開局的完整動物數、飼育員、餘額，另以一般園跑 1800 tick 並在中途存讀。[90 種園區](park-batch-0276.json)、[繁育](breeding-0276.json)、[遷園](migration-0276.json)、[實景對照](COVERAGE.md)。
- npm run build 與 [靜態檢查](static-0276.json) 通過。Vite preview 下設定 URL、PADDLE=1 與 FISH 為各中文名稱，執行 node tools/reef.mjs。Chromium 832×496 觸控模擬、SwiftShader，經存檔及追蹤進入，實驗介面固定步進，驗證前鰭位移、材質和換氣。已查看上排第 4、10、18、44、269 tick，下排第 5、11、19、47、215 tick。始蛇頸龍體色與池底對比較低，岸邊草葉可能遮鰭。連續轉向、幼體接觸與 iPhone 效能尚待驗收。
- Node 24.22.3 執行 node --test --test-concurrency=2 test/{sim,plesiosaurs,ichthyosaurs,mosasaurs,cetaceans,research,diving,lineage,rearing,traits,paired,access-plan,sluice}.ts，13 檔通過，失敗及跳過各 0。單跑 node test/plesiosaurs.ts 的 16 項均通過。未跑全庫發布回歸。
