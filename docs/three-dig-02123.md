# 三區連查 · 0.2.123

營運 → 圖鑑與研究 → 設置研究站 → 史前 → 阿氏海蜥圖鑑 → 化石探索地圖。點地圖決定第一站，再按「經赤杉谷到風帆嶺」等路線出發。三區有六種順序，每站從「回覆調查隊」選裝備、繞行或試掘。若經費或耗材不足可改繞行。停電期間先恢復供應再回覆。終點領取一筆結果，從「調查手記」回看每站選擇，成功可考證，失敗可再派隊。

## 遊戲內成本與回報

|方案|一般出發費|基本工時|入藏判定|
|---|---:|---:|---|
|單區|$80|12 秒|現場分數|
|雙區|$115|24 秒|平均取整後加 7，最高 99%|
|三區|$150|36 秒|平均取整後加 11，最高 99%|

三區為本輪暫定平衡。原委託加兩次跨區費，仍只用一份出發耗材。基準未含政策、加速、等待回覆及停電。裝備另用一份耗材，繞行多四秒，試掘每次另收 $35 並多兩秒。前兩站只報本站分數，第三站才顯示合併機率。三站從原始分數計算，未疊加雙區獎勵。沿用原種子及委託序號，重載不重抽。

## 觸控與存檔

Chromium SwiftShader 390×844，手記切換 844×390。從空地設站，按介面依序選擇潮痕灣裝備 93 分、赤杉谷試掘交錯砂層 87 分、風帆嶺繞行 75 分，合併 96%。第二、第三站分別存入甲、另開空地及載入甲，兩次世界狀態一致。第 420 tick 入藏，只有一筆委託。暫停畫面由測試推進遊戲 tick，未量測即時幀率。

<img src="three-bay-02123.jpg" width="235" alt="海灣裝備"> <img src="three-valley-02123.jpg" width="235" alt="河谷岩層"> <img src="three-ridge-02123.jpg" width="235" alt="山嶺合併成功率">

![橫向手記末段](three-record-02123.jpg)

## 批次及相容性

- [三區](three-dig-02123.json)與[雙區](cross-dig-02123.json)各 46 種 × 6 條路線。每條由同一末站存檔分支試掘錯層及吻合，驗證結算、手記與重派或考證入口。三區 12 對、雙區 20 對由失敗轉成功，未發現反向變化。單區另驗 138 組各四種選擇。這是固定種子比較，長期策略平衡待驗。
- 三區進行中新增可選 route 與第二站完成後的 second，沿用舊單雙區格式。驗證進度、站序、試掘層及結算結果。研究站 27/27，相依測試 12/12 檔含研究站，無跳過。使用合成存檔，未取得玩家實機舊檔。
- 建置與[靜態核對](static-02123.json)通過。未執行完整發布回歸、長時效能或 iPhone 實機驗收。未部署。

```sh
npm run build
node tools/verify-static.mjs
node --test --test-isolation=none test/institute.ts
node --test --test-concurrency=2 test/{alliance,clinic,institute,monitor,mosasaurs,parks,research,utilities,finance,shifts,pondAdmission,diving}.ts
node tools/strata-batch.mjs
node tools/cross-dig-batch.mjs
node tools/cross-dig-batch.mjs --three
# 另開終端執行 node_modules/.bin/vite preview --port 4841
URL=http://127.0.0.1:4841 OUT=/tmp/three223touch node tools/cross-dig-touch.mjs --three
```
