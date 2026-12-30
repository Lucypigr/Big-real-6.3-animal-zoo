# 高齡加餐 · 0.2.106

在「營運 → 繁育與家譜 → 生命紀念簿」購買。每批暫定 $40 共 5 份，列入照護費。可暫停、恢復，用完不自動續購。庫存留在園區。無需開啟自然壽命，也不改變壽命或取代治療。

已知年齡且進入老年的動物，在正常取食時若體力 ≤ 80，另用一份並補 20 體力。查看個體足跡可核對進食、加餐時間。獸醫巡檢仍獨立降低移動耗能。數值皆為遊戲設定。

## 2026-12-30 驗證

- [對照資料](supplement-02106.json) 涵蓋 92 種候選、29 組母版。將繁育園時鐘移至高齡起點，補齊既有帳本日界，飢餓 60、體力 52。複製購買後存檔，只在對照組暫停加餐。兩組跑到啟用組首次加餐，同刻合計 125 隻各多 20 體力，消耗份數吻合。蛇頸龍與長吻伸展龍兩園先因餘額不足失敗，再借款購買。僅測實際取食與照護判定，未模擬完整老化歷程或驗收模型。
- Node 24.22.3 巡檢 16/16，含巡檢並用、存讀、用完再購與不合法庫存。含巡檢在內共 14 檔回歸通過，未跳過。[靜態建置核對](static-02106.json) 為 276 GLB。
- Chromium SwiftShader 用高齡赤狐存檔進入，觸控購買、暫停、存甲、另開空地、讀甲、恢復。以 Node 推進正常 tick 至第 60 刻，介面剩 4 份，橫置後暫停。未驗 iPhone、15 分鐘負載或長期價格平衡。

<img src="supplement-fed-02106.jpg" width="295" alt="直向進食後庫存">

![橫向暫停](supplement-paused-02106.jpg)

## 重跑

```sh
npm run build
node tools/verify-static.mjs
node tools/supplement-batch.mjs
node --test --test-concurrency=2 test/{intakeStudy,lifetime,lineage,parks,rounds,senior,traits,vet,finance,clinic,monitor,shifts,diving,mosasaurs}.ts
# 另開終端執行 node_modules/.bin/vite preview --host 127.0.0.1 --port 4698
URL=http://127.0.0.1:4698 node tools/supplement-touch.mjs
```
