# 霧溪谷開發日誌
## 2026-12-28（台灣）0.1.0，Goal 1 開發候選
- 以 b10aa22 的 README 為基準，附件逐位元保存至 GDD.md。Notion 索引與 ECS、NavMesh、VAT、GOAP/BT、Infinigen、Blender 摘要已讀。採固定步進、格網導航、需求排序、Blender 背景匯出。精細導航網格、VAT 及 Infinigen 尚未驗證。
- src/world.ts 權威模擬。src/view.ts Babylon.js。src/main.ts 建園、營運、追蹤與存檔入口。tools/river.py 灣鱷試作。免費素材條款見 ASSET_CREDITS。
- 早期建置整包 Babylon 轉換逾兩分鐘，已改 Vite 建置時用 esbuild 預先打包。GLB 首次吻端浮點越界已修。WebGL2 初版點擊逾時，後續調整樹冠、靜態合併、平衡畫質與動物避讓。未達真機與正式美術驗收。

## 2026-12-29（台灣）
- 觸控空地到消費與讀檔比對通過。增加版本與輸入驗證、匯出匯入及自動檔接續、程序風聲與操作聲。錄影、畫面及缺口見 QUALITY。未合併、未部署。

## 2026-12-29（台灣）霧溪谷 Goal 1 第二輪
- 候選分支 [goal1](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/tree/goal1)。基準 f9d9f5e。新增二疊紀園、異齒龍岸邊飲水及物種分區。灣鱷與異齒龍均為試作，0/8 正式通過。
- tools/river.py 新增兩段 IK 與分級曲面輸出。src/view.ts 合併地塊並修正水面取樣，陣雨、跟拍淡化和視距切換。src/world.ts 新增分區路徑、遮擋、排隊與混養保護。
- npm test 8 項通過，型別與建置成功。資產清單與實景影片入庫。已提供靜態 ZIP 及雲端私人預覽。無 iPhone、實體 GPU 或美術核准，未合併與發布。其餘缺口詳見 QUALITY。

### 驗收回填
[遊戲與建置 1e070b0](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/1e070b01eb701938bd9936ba08a823bfa0a0923b) 已推送及回讀，main 仍為 b10aa22。Chromium 156.0.8078.79，844×390 觸控模擬。最終空地建園回歸在 tick 356 存入，7 次觀賞、茶飲收入 72、現金 5163，重載等值。靜態建置 10 檔符合 dist。未有 iPhone 實機、WebGPU、正式美術或公開部署驗收。待補足其餘物種與不同骨架、改善近景材質及效能。
最終 60 秒軟體渲染 1.90 FPS、P95 742.5 ms，未達目標。完整環境與記憶體見 QUALITY。

## 2026-12-29（台灣）霧溪谷 Goal 1 · 0.1.1
由 [goal1](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/tree/goal1) f86eb0e 接續。新增「營運 → 建園指引」，修正雙指手勢、營運報表按鈕位移、低幀補時、食臺庫存顯示及跟拍穿入茶屋。新增山谷地形、原創遊客、茶屋和地表細節。兩種試作動物改為 17 骨，逐格烘焙陸行，近景有原創法線與粗糙度。平地腳踝量測、限制和影像見 QUALITY。

npm test 11 項通過，無跳過。型別、靜態建置及 GLB 結構檢查通過。Chromium WebGL2 844×390 觸控模擬自空地完成封閉圍欄、補料、補給員、引進灣鱷、開園及重載。tick 168，2 次觀賞、茶飲 12、餘額 4020。重載後完整狀態一致。私人預覽與 ZIP 10 檔相符。未合併 main、未公開部署。未取得 iPhone、WebGPU 或商業級美術驗收，正式物種 0/8。未識別可寫入的專案 Notion 頁，本段可作該頁增量。

[0.1.1 程式 61b29a6](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/61b29a6d68bd8bd51f7bba7f5b9d5f3f36557cc1) 已回讀遠端。800×500 平衡 SwiftShader，15 分鐘全園平均 42.43 FPS、P95 44.2 ms，30 秒跟拍 5.18 FPS、P95 345.6 ms。兩項 P95 未達理想值。主要缺口為跟拍效能、不同骨架與移動域、近景動作接觸和真機驗證。詳見 QUALITY.md 及 docs/benchmark-0.1.1.json。

## 2026-12-29（台灣）0.1.2 · goal1
存檔加入錦鯉池。照護可引進錦鯉，需同高水道與岸邊食臺。四足動物加入顎骨，三種動物按鏡頭距離切換模型。修復回全園鏡頭。17 項測試通過，空地建園兩路與存取、觀看和消費通過。單食臺長測出現飢餓，需再驗排隊。三種試作，正式驗收 0/8。無 iPhone 與 WebGPU 實測，未公開發布。

## 2026-12-29（台灣）0.1.3 · goal1
修正三尾錦鯉搶單一岸邊食臺，依飢餓和可達距離排隊，先讓已吃完的魚離開。原本健康最低 0 的案例在雙側各三個種子下逐刻維持 100。18 項測試通過。844×390 觸控模擬實際拆臺後以四倍速營運，三尾進食，庫存 10 → 7，遊客消費 60。另驗雙岸示範園存取與全園鏡頭。未驗證任意高密度水道及 iPhone 實機。無新增費用、未合併 main 或公開發布。

[0.1.3 程式 c95901c](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/c95901c22a570424be6737364f1b7b498bfb76a7)。18 次瀏覽器工作正常結束，WebGL2 SwiftShader 800×500 平衡，15 分鐘固定全園 52.69 FPS，P95 29.6 ms。跟拍 9.33 FPS，P95 265.2 ms。三個試作、正式 0/8。下一步為近景效能與動作、材質審查。[數據](benchmark-0.1.3.json) · [錦鯉](koi.webm) · [全園與氣候](river.webm)。

## 2026-12-29（台灣）0.1.4 · goal1
修復園外草地蓋住深池的問題。相鄰地塊只建立露出的高低差，遠山按鏡頭裁切。食臺用木盤陳列小魚或顆粒，庫存歸零清空。20 項自動化測試通過，觸控三階深池與拆除中間一格正常。SwiftShader WebGL2 800×500 平衡畫質，30 秒跟拍 11.18 FPS，P95 151.9 ms。仍需改善近景、正式物種與真機效能。未合併 main 或公開發布，無新增費用。

[程式 754da1f](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/754da1f207719f183b3370ba280c50b6885b0a8f)。21 次瀏覽器工作正常結束。全園 15 分鐘 46.11 FPS，末分鐘曾降至 28.37 FPS。取相同後段快照在新舊版合計重播四次約 47–49 FPS，波動原因待確認。無 WebGPU 或 iPhone 實測。正式驗收仍為 0/8。[原始量測](benchmark-0.1.4.json)。

## 2026-12-29（台灣）0.1.5 · goal1
改善灣鱷、異齒龍轉身滑腳，加入動作過渡和尾巴慣性，修正灣鱷入水前在岸上提前下沉。錦鯉覓食轉向改為漸進。未改移動速度、消耗與抵達判定。22 項自動化測試通過，三種動物近中景切換取樣位置一致。灣鱷平地轉彎近地踝關節的最大相鄰取樣位移由 435.39 降至 1.003 mm。尚未驗證完整足趾與坡面動作，正式物種 0/8。[對照影片](stride-015.mp4) · [骨架量測](contact-015.json)。

[0.1.5 程式 7866c34](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/7866c34742d268f284d1094e7a1ec89aaed24df9)。SwiftShader WebGL2 全園 15 分鐘 44.52 FPS、P95 39.7 ms，末次 JS heap 偏高。首次跟拍 9.51 FPS，固定快照兩輪 10.77、10.66 FPS，仍不流暢。WebGPU、iPhone 實機未驗證。未合併 main，無新增費用。[實測紀錄](benchmark-0.1.5.json)。
