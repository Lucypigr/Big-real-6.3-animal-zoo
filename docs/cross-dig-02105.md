# 雙區化石調查 · 0.2.105

營運 → 圖鑑與研究 → 設置研究站 → 史前 → 阿氏海蜥圖鑑 → 化石探索地圖。可照舊單區調查，或從潮痕灣續查赤杉谷。兩次「回覆調查隊」都能選裝備、繞行或試掘。第二站可先存檔再回來選。抵達終點後查「調查手記」，入藏可接續考證，失敗可重派。

本版暫定跨區多收 $35，出發共 $115（另有加價政策時依畫面），兩站共用一次委託。每次試掘另付 $35。首站分數和末站分數取平均後無條件捨去，加 7，最高 99%。首站不單獨入藏。沿用原有亂數種子與次數，讀檔不重抽。三區以上連續調查、長期成本和成功率平衡留待後續。

## 2026-12-30 驗證

- [批次資料](cross-dig-02105.json) 涵蓋 44 種 × 6 條有向路線。首站選對，第二站從同一存檔分別選錯與選對，528 個結局中每次只留一筆。264 對之中 18 對由失敗變成功，無反向變化。驗證失敗可重派，成功可考證。此為固定種子功能比較，不能推估玩家成功率。原單區 132 組各 4 種選擇也通過。
- Node 24.22.3 研究站 24/24，相依回歸 12/12 檔（含研究站），無跳過。涵蓋經費不足、斷電恢復、重複回覆、非法路線與紀錄損壞。建置及[靜態檔案](static-02105.json)核對通過。
- Chromium SwiftShader 390×844 觸控模擬，暫停下由測試程式推進遊戲 tick，按鈕與存讀使用實際介面。首站裝備 93 分，第二站存甲、另開空地、讀甲狀態一致。試掘吻合後顯示 97%，第 260 tick 入藏。橫向 844×390 檢查手記。未驗 iPhone、長時間 FPS 或公開站新版。

<img src="dig-bay-02105.jpg" width="310" alt="潮痕灣首站選項"> <img src="dig-valley-02105.jpg" width="310" alt="赤杉谷試掘">

![橫向手記](dig-record-02105.jpg)

## 重跑

```sh
npm run build
node tools/verify-static.mjs
node --test test/institute.ts
node --test --test-concurrency=2 test/{alliance,clinic,institute,monitor,mosasaurs,parks,research,utilities,finance,shifts,pondAdmission,diving}.ts
node tools/strata-batch.mjs
node tools/cross-dig-batch.mjs
# 另開終端執行 node_modules/.bin/vite preview --port 4381
URL=http://127.0.0.1:4381 node tools/cross-dig-touch.mjs
```
