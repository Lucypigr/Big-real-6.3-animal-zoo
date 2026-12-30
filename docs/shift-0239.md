# 0.2.39 · 復育專員的出發時間

先設研究站，在獸醫巡診的園區診療站加裝培育室。營運 → 員工班表 → 排班 · 復育專員，可選全天、早班、晚班、停班。未改班的既有存檔沿用全天。排班隨培育室保存，拆除後一併移除。

早、晚各 30 秒。接受園內培育時先支付委託費與耗材，包含專員工資，不再另扣時薪。未到班留在入口，培育室計時器不走，其他園務照常。出發後改班，專員會完成該趟再返站。停班時可改班，或從圖鑑與研究轉回入口培育，保留剩餘時間，成功率從 85% 改回 70%。每次在培育室完成才扣診療站一份補給。

![停班、改班與到站](shift-0239.jpg)

## 重現

```sh
node --test --test-concurrency=3 test/{institute,clinic,shifts,personnel,utilities,finance,parks,vet,workzones,research,training-staff,course,letters,exchange,custom}.ts
node --test test/{ichthyosaurs,mosasaurs,plesiosaurs,cetaceans,diving,reef}.ts
npm run build
node tools/verify-static.mjs
node_modules/.bin/vite preview --port 4240
```

另一終端執行，復育樣本也可沿用 0.2.38 的同種子入園結果。

```sh
export URL=http://localhost:4240
SHIFT=1 OUT=/tmp/shift239 node tools/hatch-touch.mjs
mkdir -p /tmp/birth238
MAP=1 BIRTH=/tmp/birth238 node tools/hatch-batch.mjs
AIR=1 BIRTH=/tmp/birth238 OUT=/tmp/air239 node tools/dig-film.mjs
```

相關 15 個經營與 6 個水生測試檔通過，無跳過。研究站 14 案含停班跨日、晚班邊界、在途停班、錯誤班次拒載與轉入口。TypeScript、Vite 與[靜態檢查](static-0239.json)通過。非全量回歸。

Chromium 軟體渲染觸控模擬，390×844 由基龍園開站、建診療站與培育室，發掘考證後停班派件，存甲、切換空地再讀甲。30 tick 期間未扣培育工時。改晚班後等 7 秒，抵達後工作 35 tick 再存讀。檢疫後轉 844×390，點 95 格，tick 537 確認新增一隻幼體並載入近景模型。測試以正常模擬步驟加速等待。該路徑驗於最後加入換氣特效前的同版建置。

![基龍入園](intake-0239.jpg)

## 普通魚龍浮升

![浮升前、中、後](air-0239.jpg)

復用飲水水紋，沿各物種鼻孔相對位置、朝向與幼體比例取樣，貼合局部水面和岸邊餘量。只在近景浮升中段產生一圈，不改換氣時間、需求或路徑。沿用上一版普通魚龍入園樣本和相同視角，依次為第 34、39、42、45、48、54 格。640×360 離線每秒 10 格，並非即時效能測量。其他物種及真機待驗。

第一輪只按網格名稱統計，全池成年魚龍的水紋仍在，導致第 48 至 50 格斷言失敗。改為只追蹤幼體周圍一個世界單位內的水紋，保留出現時段及直徑擴張斷言。
重測通過。第 34–50 格內，幼體附近只在第 37–47 格有水紋，直徑由 0.138 增至 0.329 世界單位，渲染後園區狀態與純模擬一致。
