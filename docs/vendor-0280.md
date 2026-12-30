# 果攤員與自助取餐 · 0.2.80

示範園 → 營運 → 餐飲與衛生站 → 開放分組入園 → 選址建鮮果攤 → G3 → 確認 → 鮮果攤 G3 → 聘果攤員 $40 → 查看現場。解除暫停即可觀察員工從入口走到櫃台。橫向鏡頭已降低，方便從招牌下方看攤內。直向面板可查看派駐地、班表狀態、協助總人次與單筆時間。

![櫃檯後方的果攤員與第一名取餐遊客](vendor-0280.jpg)
![排休時恢復自助](vendor-panel-0280.jpg)

每園可選聘一人。營運 → 員工班表可排早晚班、休息、啟用士氣。每滿 10 秒出勤發 $4，包含路程。可從另一座鮮果攤點「派駐此攤」，走完當前路段再轉向。休班或召回改自助，停業、警報時返程。還原驛站前先召回並等人離開。舊園不自動聘人。

## 是否值得聘人

同一示範園，分組入園並啟用清潔，各跑 3600 tick，每 600 tick 存讀。對照 [自助](vendor-base-0280.json) 與 [聘用](vendor-0280.json)。單價 $0、$2、$4 各測預訂上限 2 或 4 人。

- 首單自助 2 秒，派人後於第 51 tick 到場，服務 1.4 秒，首筆成交由第 264 提前至第 258 tick。
- 各組取餐仍為 28 人次，其中有人值班的園有 19 人次獲協助。峰值預訂只達 2。這個客流下自助較省錢。
- 單價 $4 時兩邊收入均 $112。期末現金 $818 → $634，工資科目差額 $164 包含招募 $40 與工時 $124。維護費另多 $20。高客流、多站收益仍待驗，未調整定價或需求。

## 驗證

- node test/amenities.ts 12 項、node test/shifts.ts 13 項通過。涵蓋中途改派、停班、停業、警報、重新出勤、召回、資金不足、偽造存檔、八職跨日與財務預測。
- node --test --test-concurrency=2 test/{amenities,shifts,staff-road,cleaning,entrance,finance,gift,inn,marketing,outing,plots,profits,safety,supplyStudy,utilities,visitor-detail,workshop,personnel}.ts 共 18 檔通過，無失敗或跳過。另補跑停業及警報案例。
- LEDGER=1 node tools/fruit-study.mjs，搭配 VENDOR=1 再跑一次。
- npm run build，node tools/verify-static.mjs 通過。[本機產物](static-0280.json)
- Vite preview 搭配 URL=http://127.0.0.1:4326 FRUIT=1 VENDOR=1 node tools/amenities-touch.mjs。Chromium SwiftShader 844×390 觸控建攤、招募、選取現場，使用相同模擬在渲染外推進至取餐前 1 tick。存入甲、空地新園、載入甲比對一致，結帳一次扣一份、收 $4。第 404 tick 共服務 3 人、收入 $12、清運一次，390×844 核對面板。未測連續行走畫面、iPhone 幀率或長時間負載。
