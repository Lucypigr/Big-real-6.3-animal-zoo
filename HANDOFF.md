# Goal 2 · 霧溪谷 0.2.168
新版 Goal 優先於舊交接及 GDD 第 04、28、30 章中的新建、數量門檻、工序和驗收時機策略。其餘規格與 GDD 原文保留。量產規劃約 20–30 個家族，先以跨家族約十種新增候選驗證產能，最終約 120 種獨立正式物種。按家族與實景證據分批，交錯推進其他系統。高品質代表實景、可重現新增流程、核心操作與擴展契約合格即階段交接，個別非阻斷項目另列。見 AGENTS.md 與 docs/QUALITY_GAPS.md。
基準 Lucypigr/Big-real-6.3-animal-zoo main b10aa22d6aed02239f0c2c93429c4a9448cb0daf，候選 goal2，取 git rev-parse HEAD 確認現行版本。附件 SHA256 bd1cddd5994596357ca601181f646f3237f6514670407c50c7251e446edf397d。請讀 AGENTS、GDD、QUALITY 和 ASSET_CREDITS。不可覆寫 main、跨專案或花費。正式站已發布 0.2.166，詳見 docs/release-02166/README.md。

Node 24.22.3，npm ci，npm test，npm run build，npm exec vite preview。自動化使用 /usr/bin/chromium，localhost:4173。node tools/play.mjs 以觸控建園，node tools/measure.mjs 量 60 秒，node tools/bench.mjs 量合成負載。node tools/record.mjs 另需 Playwright ffmpeg。不要把軟體渲染數字視為真機。

首頁示範園，單指轉向、雙指縮放平移、追蹤切換個體。更多 → 示範園區 → 空地新園，入口正前連步道與觀景臺，旁接茶屋，臺前三格內設食臺、水和灣鱷，圍欄限制活動，營運 → 開園。暖色按鏡頭 → 暮色。觀景臺按格距和格網視線判斷，未精算模型遮擋。補給員由入口步行到設施旁卸貨。

目前接續位置見末尾，優先推進新家族、遊戲接入與批次驗收。手持裝置與主觀審查未取得。GDD 其餘缺口詳見 QUALITY。本輪接續 Goal 2，詳見末尾。

## 第二輪 2026-12-29
前一候選 f9d9f5ebad7c6646d8527c19c2a1c7f00ea03a08。新候選產物 docs/field-0.1.0.zip，解壓以 HTTP 服務執行。主程式 era.js 的 SHA256 為 7ad9d871986fe22b52e0d6f06bf77d78a7310a8851a4802b179cea633cfd6679。私有雲端預覽僅服務 dist。未合併 main，未啟用 Pages、CI。未識別可寫入的專案 Notion 日誌，請保留 docs/DEVLOG.md 增量。

存檔 → 二疊紀園可觀察推測復原的異齒龍。營運 → 陣雨與畫質、環境音。npm run lint:assets 驗證四個 GLB，node tools/permian.mjs 試玩史前園，node tools/gpu.mjs 驗證圖形 API。影像和測試證據見 QUALITY。8 個物種尚未驗收，2 個已接線。角色近景缺 PBR 紋理、年齡變化、足底滑步校正及獨立解剖查核。硬體與內容品質皆需改善。

程式、素材、ZIP、動態紀錄基準為 [1e070b0](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/1e070b01eb701938bd9936ba08a823bfa0a0923b)，已回讀遠端 goal1。後續純文件提交不影響此建置。ZIP 解開後 10 個檔案逐位元符合 dist。最終手機觸控模擬案例及效能記錄見 QUALITY。GitHub main 未動。Notion 以「萬物紀元」及「BIOSPHERE ERA」均未找到同名專案日誌。不得把本案寫入《池畔手記》。

## 第三輪 0.1.1，2026-12-29
由 goal1 f86eb0e 繼續。入口「營運 → 建園指引」會依園區狀態更新，也可關閉。「存檔 → 空地新園」從南側入口開始。此版支援指尖旋轉、縮放與平移，跟拍前景避障，使用者存檔仍為 v1。動物達成實作試作 2 種，商業美術 0/8，禁止提前量產及變更 main。

- 資產重建和 GLB 直行回歸看 ASSET_CREDITS。JS 與 Blender 步幅要一併修改。src/visitor.ts 以服裝及 LOD 共享形體，src/finishes.ts 與 valley.ts 僅影響美術，src/scenery.ts 僅軟體 WebGL2 平衡模式快取。
- 執行 npm test、npm run build，npm exec vite preview。Chromium 位於 /usr/bin/chromium。逐一執行 node tools/名稱.mjs，依序為 play、gestures、portable、scenery、cutaway、visitors、close、gpu、permian、record。可用 URL 覆寫 localhost:4173。錄影需 ffmpeg。快取比對請用 SwiftShader；硬體 WebGL2 預設保留 MSAA，勿把快取成績當硬體結果。
- node tools/bench.mjs 只測模擬，node tools/load.mjs 測合成負載，TRACK=1 DURATION=30000 node tools/measure.mjs 測移動近觀，DURATION=900000 node tools/measure.mjs 測固定全園，每分鐘記一次。無法進行實體 GPU 或 iPhone 測試。
- 建置 docs/field-0.1.1.zip，era.js SHA256 d65f6cc5d9b53b7aeaf4a4140e993c047bb88185d0a4240e65a49b2b73f6596f。只更新私人預覽，無公開部署。尚缺專案專屬 Notion 日誌，增量保留 docs/DEVLOG.md。
- 下一輪優先以動物近距離為準調整嘴部接觸、四足轉向、游動與水線，改善移動鏡頭重繪，另建不同解剖骨架的切片。以同機位重拍、真實裝置與人工審查驗收。功能缺口與前次測試保留於 QUALITY。

[0.1.1 遊戲與建置 61b29a6](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/61b29a6d68bd8bd51f7bba7f5b9d5f3f36557cc1) 已推送並核對 goal1。後續為證據文件。最終 15 分鐘 SwiftShader 固定全園 42.43 FPS、P95 44.2 ms，跟拍 5.18 FPS、345.6 ms。詳見 docs/benchmark-0.1.1.json。兩項 P95 均未達理想值。不得將此版當作完整 Goal 1。

## 2026-12-29 第四輪
- 前一基準 602eff7。存檔 → 錦鯉池 → 追蹤，觀察三尾錦鯉和岸邊補給，按全園回正。空地引進錦鯉需至少兩格連通同高水面。舊檔沿用 v1。水路、抵達來源與取食關係經驗證後才載入。
- 測試 HTTP 使用 URL 指定。node tools/pond.mjs，FILM=1 留錄影。KOI=1 node tools/play.mjs 從空地建池。node tools/stream.mjs 中斷中景下載，檢查遠景保留與近景載入。tools/measure.mjs 設 TRACK=1 量跟拍，DURATION=900000 量 15 分鐘。
- 三尾共用一處角落食臺的單岸壓測有飢餓風險。先驗證餵食優先順序與離場水道，再推進幼體、自然轉身與接地、精細素材和真機量測。不得以三個試作替代八個正式物種。

## 2026-12-29 第五輪
- 0.1.3 以 79f4b16 的遊戲及 17f218b 的量測為基準。單角落食臺問題已在 3×3、三尾魚、兩側各三個種子下修復。其他池形、窄水道與超量飼養尚無相同保證。
- node tools/single-bank.mjs 用正常觸控從錦鯉池拆掉一座食臺，切至四倍速，檢查三尾健康、飢餓、庫存與交易。詳見 QUALITY.md。
- 目前優先改善近景繪製與跟拍遮擋，檢查動態轉向、魚鰭和四足接地，真機測試後才能評估正式通過。保留原本的健康、補給、速度與支出數值。
- 0.1.3 程式 c95901c，QA 結果與限制見 QUALITY 末段及 docs/benchmark-0.1.3.json。全園與跟拍分別 52.69、9.33 FPS。先以 tools/profile.mjs 分離近景蒙皮、陰影與水面成本。尚無專案 Notion 頁面對應，增量見 docs/DEVLOG.md。

## 2026-12-29 第六輪
- 0.1.4 前一基準 518cb80。src/terrain.ts 以高度差產生露出面，選格 metadata 每兩個三角形一筆。園外草皮不得延伸至最低池底。src/valley.ts 共用法線並切成八個方向。src/provisions.ts 用可見索引數對應庫存，消耗只由 world.ts 決定。
- URL 指向 HTTP 建置，node tools/deep.mjs 驗證觸控深池與選格，node tools/rations.mjs 驗庫存畫面，node tools/pass-cost.mjs 隔離繪製成本。跟拍仍慢，若進一步改善應先比較樹冠的透明區域繪製成本及近景材質，再驗收完整轉向、腳掌與地表接觸。動物、人物、設施契約維持原樣。
- 程式 754da1f，QA 見 docs/benchmark-0.1.4.json。固定全園末分鐘下降，tools/late.mjs 單獨重播未復現。下輪宜在長測同步取幀時間、主機負載和資源生命週期。尚未定位專案 Notion，增量可貼用 docs/DEVLOG.md 的 0.1.4 小節。

## 2026-12-29 第七輪
- 0.1.5 基準 36ec411。src/motion.ts 控制轉向、尾部延遲和入水時間。src/plant.ts 在近中景使用世界座標固定踝部，以兩節肢段反解膝關節，跨動作及距離層級保留姿勢。src/view.ts 只作視覺調整。未改 world、archive、經濟、速度或食物判定。
- 將 0.1.4 和 0.1.5 的 ZIP 分別透過 HTTP 提供。在目前原始碼根目錄執行下列重播。輸出目錄只存測試資料。tools/rig-swap.mjs 另以 URL 指向 0.1.5 執行。
```sh
URL="$OLD" SUBSTEPS=3 FILM=1 OUT=/tmp/before node tools/stride.mjs
URL="$NEW" SUBSTEPS=3 FILM=1 OUT=/tmp/after node tools/stride.mjs
URL="$NEW" SUBSTEPS=2 SAIL=1 OUT=/tmp/sail node tools/stride.mjs
node tools/contact-report.mjs /tmp/before /tmp/after /tmp/sail
sh tools/stride-film.sh /tmp/before /tmp/after /tmp/turn.mp4
URL="$NEW" node tools/rig-swap.mjs
TRACK=1 OLD="$OLD" NEW="$NEW" node tools/late.mjs
```
- 接地證據限手動準備的平地轉角。後續檢查斜坡和階差、趾尖、動物回頭時的碰撞、近景材質及手機效能。未達商業級，正式物種 0/8。
- 程式 7866c34，完整數據在 docs/benchmark-0.1.5.json。15 分鐘末 JS heap 由第 14 分鐘約 45.7 MB 升到 66.5 MB，結算 73.0 MB。下輪用同種子量 GC 前後保留量、場景物件數與資源釋放，勿直接判為洩漏。Notion 尚未定位專案頁，增量見 docs/DEVLOG.md。

## 0.1.6 · 後勤、存檔與動物通行 · 2026-12-29
- 前版 d70783d。src/world.ts 管理單一員工、草地／入口／步道／工作門通行、在途保留、10 tick 卸貨與撤單。動物避讓會重查空路。入口在營運 → 指定補貨 → 點設施，再選營運 → 跟拍補給員。自建園請將一格圍欄改成工作門並留出兩側通道。舊園不改圖。
- npm test、node tools/deliveries.mjs、npm run build。啟動 Vite preview 後以 URL=http://localhost:4173 執行 node tools/keeper.mjs 和 node tools/retained.mjs。FILM=1 可錄製觸控補貨，需 Playwright ffmpeg。RETAIN=/tmp/post.json DURATION=900000 node tools/measure.mjs 在最後一幀資料結算後另測 GC。不要拿不同模擬版本執行要求世界完全相同的 late.mjs。
- 0.1.6 已改善食臺互讓，仍須測工作區與多站壓力、長距離預判、身體穿越與卸貨對位。工作門只供員工通行。未做真實倉儲、班表、多員工、工種技能。保留手動補料與原費率。階段未驗收，維持 3 種試作、正式 0/8，繼續近景模型、步態與手機效能。
- 程式 ae35d8063e74d3ec2b126811dda536db5433adda，docs/field-0.1.6.zip。實際 QA 結果與重測原因見 QUALITY.md。docs/memory-016.json 為 GC 取樣，docs/benchmark-0.1.6.json 為軟體渲染數據。下一步聚焦跟拍近景 7.93 FPS，分離相機跟隨每幀失效的地景快取、遮擋、人物及骨架成本。未拿到實機證據前維持候選。

## 0.1.7 · 地景與岸線 · 2026-12-29
- 前版 a0daabf。地景選池塘或林木，靠近看岸坡和遮蔽。遠樹層級與近景共享種子。水面和地塊仍是點選的唯一來源。src/bank.ts、understory.ts、view.ts。29 項測試與建置通過，docs/forest-017.json 的實際跟拍速度仍有大幅波動。高幀間隔需再診斷。
- 舊／新版本分別啟動本機 HTTP，URL 和 OUT 指定網址和影像輸出前綴，node tools/forest.mjs 取樣。OLD、NEW 指向兩站，TRACK=1 node tools/late.mjs 交錯量測。兩版模擬必須一致。
- 影片重製時啟動建置版，指定 URL、OUT 到空資料夾，node tools/field-film.mjs 產出 300 幀 JPEG，再以 ffmpeg -framerate 20 -i "$OUT/f%04d.jpg" -an -c:v libx264 -pix_fmt yuv420p -crf 17 -movflags +faststart wildlife.mp4 編碼。SHOT 可個別重拍。勿與效能測試同時執行。
- 程式 240fdae35d2a670702a7404d60b557834b97b592，29 個瀏覽器工作及後期交錯重播通過。詳見 QUALITY、docs/benchmark-0.1.7.json、memory-017.json。預覽與 ZIP 逐檔核對。未發布。正式物種仍為 0/8。後續優先處理岸坡水下明暗交界、岸邊飲水與取食對位、食臺擁塞時的待機姿態、動物皮膚與生物比例，量測實機 GPU。未證實整體跟拍提升，保留較慢的原始數據。

## 0.1.8 · 2026-12-29
- 程式起點 9d22c4e。灣鱷與異齒龍的食臺庫存由 tick 扣除一次，mealPortion 指向該份魚的原始位置。舊 v1 檔缺欄位時依目前庫存推算位置。盤上補貨不能改變動物口中的份量。觀察時可追蹤至食臺，轉到側面看低頭、咬合、抬頭與吞嚥。
- 四足進食及飲水分別為 35、30 tick。異齒龍前後各 8 tick 踏步，中央 14 tick 取樣飲水。河岸高差透過水平移動與頭骨俯仰補償。保持渲染與存檔分離，換骨架、改吻部或改 GLB 時重測綁定座標。
- 重測使用 npm test、npm run build、npm exec vite preview，另開終端機執行 URL=http://localhost:4173 OUT=/tmp/bites node tools/bite.mjs。用 sh tools/bite-film.sh /tmp/bites /tmp/bites.mp4 組成 19 秒無聲動作檢查影片。示範園加減一階以測試場景設置，不改玩家存檔。
- [程式 b85e106](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/b85e1066ddff2c299ce81f70b076b3b46f11ce31)，產物 docs/field-0.1.8.zip，SHA256 與測試數據在 docs/benchmark-0.1.8.json。27 個瀏覽器工作完成，詳細數據和已知缺口見 QUALITY.md。僅私人預覽，未發布。Notion 專案日誌未定位，保留 docs/DEVLOG.md。
- 優先重現高岸下顎穿坡與低岸頸部折線、盤位到口部滑移，再檢查不同進場方向及地形。跟拍 12.51 FPS 需拆解繪製負載。三種皆屬試作，應先修正代表物種並複驗，再擴充至八種。不可覆寫 main。

## 0.1.9 · 2026-12-29
起點 d0d9297。異齒龍接近高池時向前移動 0.51 m，碎石與水面依周邊高度收邊。src/bank.ts 與 src/view.ts 共用 terrace。tools/river.py 更新異齒龍皮膚與頸部，SPECIES=sail 搭配 RIVER_LOD=near、mid、far 各執行一次 Blender 4.3.2。不要覆寫生成用原始貼圖。
- npm test、npm run build、npm exec vite preview。另一個終端機使用 URL=http://localhost:4173 OUT=/tmp/shore node tools/shore-contact.mjs。開啟 ONE=1 只跑 +Z 三種高度，可在 0.1.8 靜態包重現舊版失敗。移除 ONE 跑完整 12 組。另按 0.1.8 的 tools/bite.mjs 流程確認其他動作未退化。
- 新測試涵蓋單一池塘、四向正對水面、近景骨架，未驗證任意轉向、進食後從盤邊移動飲水或多池角落。同高位置部分有前景草葉，低岸仍有直立土壁。後續要檢查斜向接近、側面遮蔽、食物滑移與跟拍效能。繼續遵守 0/8 正式物種、實機及美術驗收限制。
- [程式 083e98a](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/083e98a446fb476618686ed979f544130b0d4cb3)，建置 docs/field-0.1.9.zip，SHA256、長測在 docs/benchmark-0.1.9.json。28 個瀏覽器工作結束碼 0。跟拍 12.15 FPS，不代表 iPhone。只有私人預覽，未合併或公開部署。Notion 專案頁未定位，docs/DEVLOG.md 已備妥。

## 0.1.10 · 2026-12-29
起點 15998c7。啟動畫面由 index.html 的 dialog 先顯示，Vite 外層模組、era.js 或必要骨架失敗時可重試。src/main.ts 收到可繪製的場景後移除。src/quality.ts 保留平衡、高畫質、極致原先索引 0–2，輕量為 3。獨立瀏覽器偏好 biosphere.display.quality 儲存名稱，未知名稱或無法讀取時，依視窗初始寬度回到預設。渲染設定不可改寫園區資料。
- npm test、npm run build、npm exec vite preview。URL=http://localhost:4173 OUT=/tmp/display-test node tools/display.mjs 模擬必要 GLB 404、主程式中斷、觸控調畫質、重新開啟與讀檔。OUT 必須是資料夾，終端輸出需用其他檔名。TRACK=1 OLD=舊版網址 NEW=新版網址 LIGHT=新版網址 node tools/late.mjs 交錯六次。tools/filter-cost.mjs 和 tools/visibility.mjs 僅隔離成本。
- 尚待驗證手機真機、WebGPU、不同網路及失效圖形環境。輕量犧牲 3D 細節，未達穩定 30 FPS。保留近景、遮蔽、動物骨架及八種正式物種待辦。
- [程式 656a12c](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/656a12c2faddfe0048f9de6460a1867d3d9f2795)，docs/field-0.1.10.zip 與 docs/benchmark-0.1.10.json。31 個瀏覽器工作含 display 重跑均通過。平衡全園單次長測低於前版，應交錯重測判斷。私人預覽已核對，未合併 main 或公開部署，未定位專案 Notion 日誌。下一輪保留畫質選擇及啟動回復，回到代表動物的近景解剖、關節及生態行為驗收。

## 0.1.11 · 2026-12-29
動物清單查體力和最近互動。src/encounters.ts 每 tick 移動後配對，臨時 contact 與累計 memory 都由 src/archive.ts 驗證。舊版休息已回滿體力時維持原值。tools/memory.mjs 要設定 OUT 為檔案前綴，tools/rest.mjs 的 OUT 是影格資料夾，兩者用 URL 指向建置。仍缺長期關係與近距離身體避讓，不能視為完整動物社會系統。原創三種試製保留，未量產。
接地修正已涵蓋站立回應，tools/rest.mjs 有對應檢查。保留草地休息與互動的最低點回歸。
- 0.1.11 最終程式 09a361333240acb06db41d2d0f3b925b62a782ea，ZIP、私人預覽核對一致。30 個瀏覽器工作及獨立動作測試正常結束，詳見 QUALITY 最後一節。未公開部署。優先改善三種試製動物近距離解剖、皮膚、體型與年齡比例、雙方互動同框及跟拍幀時間，待驗收再擴大物種。iPhone 和 WebGPU 尚待硬體。

## 0.1.12 · 2026-12-29
基準 2b8076b。從「存檔」選示範園或二疊紀園，再點「追蹤」縮放。六份四足模型已改成跨越肘膝的混合權重，灣鱷游泳改局部收肢。Blender 4.3.2 依 ASSET_CREDITS 重建後，另跑 OUT=/tmp/strain.json blender -b -t 2 --python-exit-code 1 -P tools/strain.py。檢查 docs/strain-0112.json，勿回到水中固定腳掌的舊做法。URL 指向建置，OUT 指向新資料夾，node tools/limbs.mjs 取樣，sh tools/limbs-film.sh 資料夾 輸出.mp4。正式驗收 0/8。肩髖接合、眼球光澤、足掌和不同年齡解剖比例仍須細作。不可將成體等比縮小計入幼體。
- e61e544 之後另修足墊。接地需同時驗證四腳後墊與外伸爪尖，不能只取整體最低點。記錄見 docs/rest-0112.json。使用同一 52 mm 踝高，保留各 LOD 的承重平面。
- 0.1.12 程式 3741f43f29990bbc8a883db1e7b4d84e2f2e5c07，32 個瀏覽器工作正常結束。docs/benchmark-0.1.12.json 同時保留較差的單輪長測與跨版本交錯測試。後續不可將短測視為長時間流暢證據。下一步優先檢查肩髖輪廓、體型差異與近景效能。未部署 Pages，保留 main。

## 0.1.13 · 2026-12-29
0.1.12 基準 895aff7。營運 → 動物清單 → 選個體 → 雙隻同框。src/observe.ts 僅管理鏡頭，保留原本的接觸判定與固定 tick。src/visibility.ts 只處理靜態、無法點選的草叢與岸邊批次，勿直接加入會淡出的圍欄。另在視線必定落地時略過遠景。開啟即時陰影須先恢復完整索引。
URL 指建置，OUT 指資料夾，node tools/pair.mjs 測三物種橫直切換。FILM=1 另取連續畫面。OLD、NEW 指兩份建置，OUT 指新資料夾，node tools/frustum.mjs 比對 15 個鏡頭。保留 npm test、型別及既有回歸。勿推論所有鏡頭都無遮蔽或自動構圖可以涵蓋任意大距離。

## 0.1.14 · 2026-12-29
程式基準 3492a62。依更新指示改以骨架家族批次製作。存檔 → 虹鱒池或北極紅點鮭池 → 追蹤。重建見 docs/FACTORY.md，驗收見 QUALITY。鳥類執行 node tools/flight.mjs 後用 Blender 跑 tools/flight.py，使用生成的 Avian 骨架套原創羽翼。下一批處理飛行物種、棲地邊界、起降與照護，不重跑舊版長測。保持 goal1，未發布。

## 0.1.15 · 2026-12-29
基準 b9474bb。黑鳶、白腹海鵰、哈斯特鷹從存檔選示範園或照護引進。草地短飛，食臺步行，飲水需同高岸。src/flight.ts、src/view.ts 與 tools/raptor.py 共用 0–172 幀窗口。鳥類 GLB 須同時控制 Avian 和形狀動畫。指令見 docs/FACTORY.md。依使用者新策略使用 sh tools/export.sh --plan，先確認製作範圍，勿為小修改重拍所有影片。
驗收見 QUALITY。下一步針對玩家可見的起降、飛行棲地、整體角色比例和年齡、園區營運及效能。五種先前試作和三種猛禽均未宣告達商業級。保留 GDD、main、原存檔，勿進入 Goal 2。

## 0.1.16 · 2026-12-29
基準 e2d9e61。照護 → 引進幼體，或存檔 → 示範園含幼體。rearedSince 可省略，舊檔維持成年。跨期讀檔及八種三層級批次檢查見 QUALITY、docs/FACTORY.md。尚未做繁殖、親代照護或老化。下一步改善猛禽連續飛行與整體園區，限 goal1，正式驗收仍 0/8。

## 0.1.17 · 2026-12-29
基準 0a28b6b。存檔 → 任一猛禽園 → 追蹤。首隻先喝水，沿岸飛過三格，再走向食臺。src/flight.ts 統一跨格進度、速度和預約範圍。舊檔無 passage 時仍按原單段落地，下一次規劃才合併。保留直線、最多四格、同高草地和落地轉向。編輯航線以外的後續路段也必須保留預約至落地。驗證 npm test、npm run build、URL=http://localhost:4173 node tools/wings.mjs。下一步集中改善整體棲地景觀、可營運多展區與八種正式美術。仍在 Goal 1。

## 0.1.18 · 2026-12-29
基準 24a625d。存檔 → 三棲谷地，營運 → 展區客流。src/reserve.ts 走正式建造與引進，src/world.ts 管遊客兩站決策、排隊與觀賞。interest、firstDeck、seen、sightings 均為可省略欄位。跨站讀檔與閉園測試見 test/sim.ts，手機操作見 tools/valley.mjs。56 測試、建置及私人預覽檔案一致性通過，詳 QUALITY。下一步優先改善三區景觀、方形池岸與環境資產批次品質，保留選格、喝水、視線及補給。八種正式仍 0/8，未驗真機。限 goal1。

## 0.1.19 · 2026-12-29
基準 b41f867。地景 → 池塘，或存檔 → 三棲谷地。src/coast.ts 用同一個位移函式處理池床、草地、坡壁、植栽和水面，跨高差和格心保持不動。src/bank.ts 保留食臺前通道。src/marsh.ts 輸出索引分組供 src/visibility.ts 追蹤時避開遮擋。新增驗收見 QUALITY。59 測試、建置、觸控、飲水與局部遮擋通過，仍有陡直水下坡面。下一步回到八種代表動物的批次近景品質與園區整體美術，避免單一細節反覆調整。Goal 1，無公開部署，保留原 GDD、main 和舊存檔。

## 0.1.20 · 2026-12-29
基準 911f8ef，限 goal1。八種批次烘焙與靜態環境光已接入。存檔 → 白腹海鵰園 → 追蹤。工具步驟見 docs/FACTORY.md，對照圖與測試見 QUALITY.md。未改模擬或存檔。59 項測試及建置通過，私人預覽已核對。下一批優先補全園地表、設施與遊客的近景品質，並按家族改善動物形態和承重姿態。保留八種成果，正式驗收仍 0/8。未驗 iPhone、WebGPU 和本版長時間效能，勿提前進入 Goal 2 或合併 main。

## 0.1.21 · 2026-12-29
基準 bea439a，限 goal1。存檔 → 三棲谷地 → 營運 → 展區客流。src/pavilion.ts、groundCover.ts、visitor.ts 與 view.ts 已整合，步道改建沿用 links 與 publicWay，不改存檔。npm test 60/60、npm run build、tools/valley.mjs、walkway.mjs 及畫質切換見 QUALITY。未改動物模型，無待重建。下一批處理遊客交會重疊，保留到站、排隊、觀看、消費、存讀及畫面效能，再按家族強化四足和猛禽動作形態。八種正式仍 0/8，未驗真機、無公開部署，保護 main 及完整 GDD。

## 0.1.22 · 2026-12-29
基準 45948f7，限 goal1。存檔 → 示範園含幼體 → 三棲谷地。src/crowd.ts 在固定 tick 結尾更新可選 walk，src/view.ts 依實際移動距離播放步態。不可用渲染位置判定觀看和收費。舊檔缺 walk 可讀。npm test 62/62，建置、tools/crowd.mjs、crossing.mjs 與 valley.mjs 通過。近距接觸與員工避讓仍有限制。下一批回到動物家族製程，處理四足動物軀幹及猛禽承重動作，不重錄無關項目。八種正式仍 0/8，未驗 iPhone、WebGPU 或公開發布，保護 main。

## 0.1.23 · 2026-12-29
限 goal1，基準 780ba25。存檔 → 各示範園 → 追蹤。tools/perch.py 重算站立與步行，tools/river.py 分化兩種軀幹，src/view.ts 與 motion.ts 修正食臺接近。保留 18／55 骨架、動畫時間窗和存檔。驗證入口見 docs/FACTORY.md，63 項、建置、15 份 GLB 回讀和渲染抽樣見 QUALITY。下一批優先從玩家視角盤點八種及空地到營運的驗收缺口，集中處理影響多種動物與園區的問題。避免再微調單腳漂移。八種正式仍 0/8，未驗 iPhone、WebGPU 或正式發布。保護 main 和原 GDD。

## 2026-12-29 · 0.1.24
goal1 基準 94f1d9c。八景園可直接接手，四期固定配置可從空地營運取得。測試與操作見 README 和 QUALITY 末段。npm test、npm run build、node tools/estate.mjs、URL=http://127.0.0.1:3000 node tools/estate-play.mjs 通過。docs/field-0.1.24.zip 已核對私人預覽。示範園是當時版本遊玩存檔，變更 AI、收費或成本後先分析重播差異，不可盲目覆寫。八區同園暴露重複配置、地景空曠與遠端客流偏少，接續處理共用棲地細節及多物種近景批次驗收。保留八種模型與原始 GDD，正式 0/8，iPhone、WebGPU、完整擴張及發布驗收未完成。未找到 Notion 專案頁，日誌見 docs/DEVLOG.md。

## 2026-12-29 · 0.1.25
基準 0d4cce6，goal1。存檔 → 八景園 → 追蹤。八區造景、遠近分級、格心避樹及側前方起始視角，已通過 69 項測試、建置與 8 種觸控追蹤，指令見 docs/FACTORY.md。檢視 docs/roster-0125.jpg，下一批優先處理水下直角岸壁、入水接觸和共用材質表現。保留曲岸選取與取食路徑、舊存檔、鏡頭自由控制。八種正式美術、iPhone、WebGPU 及最終負載回歸未完成。未公開發布。專案 Notion 未定位，增量日誌在 docs/DEVLOG.md。

## 2026-12-29 · 0.1.26
基準 612fd61，goal1。存檔 → 八景園 → 追蹤或營運 → 動物清單選魚與灣鱷。水下坡面、卵石及沉水植栽、游動波紋及食臺上岸過渡接通。npm test 72 通過，npm run build 成功。設定 URL 為本機預覽、OUT 為各自輸出目錄，node tools/wade.mjs 檢查實際四期園入水至進食，node tools/roster.mjs 查八種觸控追蹤。詳見 QUALITY。下一批回到動物工廠，依 docs/roster-0125.jpg 與 docs/water-0126.jpg 找出骨架家族共通的外觀及動作缺口。避免重複錄影，未完成八種正式驗收和 iPhone、WebGPU、擴張負載。仍在 Goal 1。未部署至公開站，Notion 專案頁未定位。

## 2026-12-29 · 0.1.27
基準 f276175，goal1。三種猛禽批次羽翼、分層回讀及跳幀降落修正。存檔 → 白腹海鵰園 → 追蹤。重現與批次指令見 QUALITY.md 及 docs/FACTORY.md。npm test 72 通過，建置 docs/field-0.1.27.zip。保留同步骨架與 Mantle 取樣。接續優先處理全園可見的地景、遊客及動物共用視覺問題，按骨架家族驗收，避免單一物種無限精修。八種仍待正式驗收，iPhone、WebGPU、重大版負載回歸未完成。未發布。Notion 專案頁未定位，日誌增量見 docs/DEVLOG.md。限 Goal 1。

## 2026-12-29 · 0.1.28
基準 9b6da71，goal1。八種棲地草叢、全園減霧、客流號牌和點臺追蹤。存檔 → 八景園 → 全園。保留編輯工具只選地面、視線判定共用、既有樹位與舊存檔。npm test 73 通過，npm run build 通過。以 URL 指定預覽，OUT 指定各自輸出目錄，執行 node tools/lookouts.mjs 和 node tools/habitat.mjs，另用 node tools/play.mjs 重現空地建園。詳見 QUALITY.md。下一批應回到八種動物正式品質，依骨架家族核對近景、移動、幼體和分級缺口，集中修正，避免反覆拍攝相同畫面。遊客近景尚有重複造型，野外背景與岸線仍有直角。未公開部署，Notion 專案頁未定位，增量在 docs/DEVLOG.md。保留 Goal 1。

## 2026-12-29 · 0.1.29
基準 59931ed，goal1。營運 → 動物清單 → 選個體 → 照護檢查。三種魚新貼圖、胸鰭、顎部、取食及近岸鏡頭。保持 src/world.ts 的 accessRules 與模擬共用，浮料依 recipient 辨識。npm test 75 通過，建置 docs/field-0.1.29.zip，驗收指令在 docs/FACTORY.md。下一批應處理灣鱷及異齒龍共用四足外觀和全園動態，保留魚類本輪分項證據，不重錄不相關素材。正式數量、真機及完整回歸仍待驗。限 Goal 1。未公開發布，Notion 專案頁未定位，增量在 docs/DEVLOG.md。

## 2026-12-29 · 0.1.30
基準 7b98121，goal1。四足兩種三段已重製，保留骨架，回讀檢查見 docs/FACTORY.md。八景園八種追蹤皆可操作，見 QUALITY.md。75 項通過，docs/field-0.1.30.zip。接續 GDD 個體行為歷史、長期照護與生命週期，保留三組動物分項證據，集中修正玩家可察覺的接合與動作問題。未正式驗收或發布，Notion 專案頁未定位，增量在 docs/DEVLOG.md。限 Goal 1。

## 2026-12-29 · 0.1.31
基準 1a7403e，goal1。src/journal.ts 收錄完成事件，src/world.ts、encounters.ts 負責寫入，archive.ts 驗證。存檔 → 八景園 → 營運 → 動物清單 → 選個體 → 活動紀錄。可選陣列與休息起始值，保留 v1 舊存檔。限 12 筆，新紀錄從實際事件開始。npm test 77 通過，node tools/estate.mjs 重建與 30 分鐘營運一致。URL=http://localhost:4173 OUT=/tmp/care node tools/care.mjs。建置 docs/field-0.1.31.zip。下一批優先解決直向追蹤時面板遮擋、全園視覺及手機幀時間瓶頸，仍需動物正式驗收、實機與重大版本回歸。限 Goal 1，未公開發布。Notion 專案頁未定位，增量在 docs/DEVLOG.md。

## 2026-12-29 · 0.1.32
基準 ba517f5，goal1。已處理活動紀錄直向遮擋，可上下捲動，按收起保留追蹤。tools/care.mjs、npm run build、python3 tools/package.py --preview 通過。見 QUALITY.md 及 docs/field-0.1.32.zip。下一步集中核對全園視覺與行動端主要幀時間瓶頸，動物近景接合與正式驗收持續，真機及 WebGPU 待驗。未發布，Notion 專案頁未定位，增量在 docs/DEVLOG.md。僅 Goal 1。

## 2026-12-29 · 0.1.33
基準 1e632db，goal1。全園林地與設施分批，鏡頭外植栽剔除，保留全品質陰影及八臺編號。npm test 78 通過，tools/lookouts.mjs、tools/scenery.mjs、tools/pass-pair.mjs 與建置通過。docs/field-0.1.33.zip。軟體渲染完整繪製時間未全面改善，不再反覆跑同一輪；保留 docs/paired-0133.json。下一批回到八種動物可見品質，集中處理近景肩胯接合、眼周及足趾，保留既有步態與歷史。真機、WebGPU、最終美術與發布回歸待驗。僅 Goal 1，未發布，Notion 專案頁未定位，增量在 docs/DEVLOG.md。

## 2026-12-29 · 0.1.34
基準 c5f48aa，goal1。tools/girdle.py、river.py、test/tetrapod.py 四足共用連通管線。存檔 → 八景園 → 營運 → 動物清單，追蹤灣鱷或異齒龍。重製與驗收指令見 docs/FACTORY.md，78 項通過，docs/field-0.1.34.zip。下一批集中處理 GDD 04、05 及福利照護資料，沿用 src/care.ts、growth.ts、journal.ts、world.ts，區分科學資料、推定及遊戲值，別重複本輪局部錄影。八種尚待正式、真機及重大版完整驗收。限 Goal 1，未發布，Notion 專案頁未定位，增量在 docs/DEVLOG.md。

## 0.1.35 · 2026-12-29 · 基準 043b5ed
營運 → 福利巡查 → 個體 → 建議選址。src/welfare.ts、src/inspection.ts 使用既有照護與補給導航，確認才透過 edit 扣款。存檔格式未變。npm test 82 通過、npm run build、tools/patrol.mjs 直橫向觸控與讀檔、封包比對通過。詳見 QUALITY.md。留在 Goal 1，下一批接續環境與動物動作聲景、生命週期及正式視覺驗收。仍缺真機和 WebGPU 證據，未發布。

## 0.1.36 · 2026-12-29 · 基準 e518063
營運 → 環境音 → 陣雨或追蹤。src/soundscape.ts 只觀察已提交 tick，src/foley.ts 原創合成，src/sound.ts 混音，無存檔修改。npm test 85、npm run build、node tools/sound.mjs、封包預覽核對通過。錄音見 docs/sound-0136.m4a。續留 Goal 1，優先批次檢查八物種視覺與生命週期，仍缺正式美術、真機、Safari 音訊及 WebGPU 證據。未發布。

## 0.1.37 · 2026-12-29 · 基準 6a345a5
八景園 → 追蹤 → 特寫／全身。src/portrait.ts 共用定位，tools/koi.py 和 salmon_skin.py 修正三魚鰓蓋與鮭科側唇。npm test 87 項通過、24 檔頭骨檢查、增量製作、觸控及取食取樣見 QUALITY.md 和 docs/FACTORY.md。尚未發布。Goal 1 後續應沿用取景驗證，優先推進跨物種生命週期及完整經營驗收。待正式美術、實機與 WebGPU 證據。

## 0.1.38 · 2026-12-29 · 基準 32f15e5
營運 → 繁育與家譜，指定配對，孵化後可親子同框。src/family.ts、familyPanel.ts、world.ts 與 archive.ts。保留 v1 舊檔，無計畫不自動生育。npm test 91、tools/estate.mjs、tools/family.mjs、建置和封包比對通過，範圍見 QUALITY.md。已修正擴池後單岸魚群卡死。白腹海鵰育成至成年健康 83.4，後續查群居下需求延誤。仍缺完整生命週期、正式美術和實機驗收，無發布，保持 Goal 1。

## 0.1.39 · 2026-12-29
基準 b2a094c，goal1。二疊紀園 → 營運 → 繁育與家譜 → 異齒龍 1 → 與雄 2 配對 → 棲地評估 → 分流選址。新增 src/nurserySite.ts、src/forage.ts，共用出生點與需求路徑邏輯。npm test 93 通過、build、tools/estate.mjs、tools/distribute.mjs、tools/cohorts.mjs 與包檔核對通過。40 組數據及四組退步見 QUALITY.md。後續回到八種共用美術管線，保留多種子案例供路徑調整後比較。額外 NT$0，未發布。仍需近景與動態品質驗收及實機測試。

## 0.1.40 · 2026-12-29
基準 2f33b52，goal1。二疊紀園 → 營運 → 繁育與家譜 → 異齒龍 2 可見赭紅帆，點追蹤個體。src/pigment.ts、markings.ts、familyPanel.ts、view.ts 共用體色判讀，保留既有 ID 與出生 tick。96 項測試與建置通過。重現指令見 docs/FACTORY.md，證據與限制見 QUALITY.md。下一步優先降低新增色型的幾何記憶體成本，批次檢查動物與周邊植被接觸及視線。四組繁育退步仍留在 0.1.39 紀錄。未發布，未取得 iPhone 真機證據，仍在 Goal 1。

## 0.1.41 · 2026-12-29
基準 fea37ee，goal1。體色共用緩衝已接入，操作入口與 0.1.40 相同。node tools/coat-budget.mjs 核對 192 組，npm test 97 通過、建置與 36 檔比對通過。共用原模型緩衝的所有權限制見 docs/FACTORY.md。五種三齡切換及手機模擬通過，僅能確認資料量及軟體渲染結果。後續集中處理八種動物與植被、足部及水岸接觸畫面，保留正式美術和 iPhone 驗收。未部署。

## 0.1.42 · 2026-12-29
基準 bfe5e20，goal1。存檔 → 哈斯特鷹園 → 追蹤 → 放大。src/meadow.ts、tread.ts 與 view.ts 處理草葉彎曲、局部更新與近距離飛行鏡頭。99 項測試與建置通過，抽樣和操作證據見 QUALITY.md。tools/tread.mjs、tread-touch.mjs、habitat.mjs 可重現。未發布。後續建議檢查八景園遊客視角、岸線與棲地美術層次。近景翼尖裁切及硬體、正式美術驗收仍待處理。

## 2026-12-29 · 0.1.43
基準 686d654，八景園 → 營運 → 展區客流 → 遊客視角。src/deckScope.ts 管理取景，src/view.ts 更新焦點與遮擋，src/main.ts 處理換臺及回全園。無存檔異動。npm test 101 通過，npm run build、node tools/scope.mjs、node tools/lookouts.mjs、python3 tools/package.py --preview 通過。未上線。下一批優先處理八景園多處魚池的陡壁與水岸銜接，保留原導航與可編輯地形。八物種商業級近景、最終回歸和 iPhone 實測仍待驗收。

## 2026-12-29 · 0.1.44
基準 f073804，src/bank.ts、shallows.ts、pond.ts 完成水岸沉積與池床共享貼圖。重製材質見 ASSET_CREDITS。npm test 103 通過，建置、SHORE=1 node tools/scope.mjs、FISH=虹鱒 node tools/play.mjs、封包預覽比對通過，瀏覽器 URL 見 QUALITY。未部署。下一批回到八物種共同近景與動作的批次驗收，優先處理多物種可見缺陷，保留現有骨架及版本化量產入口。商業級近景 0/8，真機及重大版回歸待驗收。

## 2026-12-29 · 0.1.45
基準 1bc3979。src/repose.ts 新增近景眼瞼與猛禽休息姿勢。沿用原模擬、GLB 和存檔格式。從哈斯特鷹園追蹤、特寫，1× 約 64 秒第一次休息。npm test 104 通過，建置、預覽核對、八種休息及哈斯特鷹園存讀通過，指令見 docs/FACTORY.md。未部署。下一批優先比對移動與進食時身體和場景的接觸，避免重錄同組證據。八種商業級美術及最終回歸、真機待驗收。

## 2026-12-29 · 0.1.46
基準 7a2b8bb。黑鳶園 → 追蹤 → 特寫，1× 約 19 秒可觀察啄魚。側面視角較清楚。src/peck.ts、src/view.ts 共用猛禽進食及木板。npm test 106 項、建置、預覽比對及 tools/talon.mjs 六組接觸通過。觸控讀檔與限制見 QUALITY。未部署。下一批優先檢查八景園營運時的群體擁堵、玩家易發現的跨系統問題與分級壓測。仍在 Goal 1，未驗證真機或整體商業級美術。

## 2026-12-29 · 0.1.47
基準 2f313bf。存檔 → 八景園 → 營運 → 茶屋調度。src/tea.ts 估算到達與等待，src/world.ts 保留 FIFO 並允許一次轉店，舊檔保留收入、分店杯數從升級後開始。npm test 109 通過、建置與觸控存讀通過。tools/tea.mjs、tools/tea-touch.mjs 和 QUALITY.md 記錄雙店改善及缺貨增加。下一步核對員工調度與動物照護競爭。Goal 1 未發布，八種正式近景、真機與最終回歸待驗。

## 2026-12-29 · 0.1.48
基準 b1b8ef0。src/world.ts 在開園時依在途加排隊需求提前補貨。八景園增建第二家茶屋後繼續，第一家會自動補貨。npm test 111 通過、建置、觸控與存讀通過。tools/tea.mjs 及 AUTO=1 node tools/tea-touch.mjs 見 QUALITY。下一批回到八種共用的近景動作、視覺品質及真實場景分級負載驗收，保留 Goal 1。未發布、無真機證據。

## 2026-12-29 · 0.1.49
基準 392a6ed，保留 Goal 1。黑鳶園追蹤兩次 → 特寫，1× 約 26 秒觀察第二隻黑鳶。src/attention.ts 共用八種視線反應，src/overview.ts 多臺園全園取景。npm test 115 項、建置、八種骨架比較、觸控重載、四期經營及旋轉通過，見 QUALITY 與 docs/FACTORY.md。未部署。下一批優先處理八物種近景整體材質、環境光及場景層次，檢查四期 JS heap 與實際快取成本。正式美術 0/8，真機、WebGPU、完整回歸待驗。

## 2026-12-29 · 0.1.50
基準 f9bed8b。存檔 → 白腹海鵰園 → 追蹤 → 特寫，景深可選，拍照輸出 JPEG。src/lens.ts、meadow.ts、detail.ts 和 view.ts 共用材質、草叢和角色資源釋放。npm test 119 通過、建置、預覽核對、八種固定機位、照片與四次清園測試見 QUALITY 及 docs/FACTORY.md。未發布。下一批確認手機真實圖形 API 與正式素材缺口，特別是近景羽翼與地景交界、拍攝尖峰及長期記憶體。保留 Goal 1，正式美術仍 0/8。Notion 搜尋未找到對應專案頁，增量在 docs/DEVLOG.md。

## 2026-12-29 · 0.1.51
基準 51cd323。存檔 → 三種猛禽園之一 → 追蹤，俯視滑翔。三物種九檔已更新，其他五種未重建。生產和驗證見 docs/FACTORY.md、QUALITY.md。119 項通過，已建置，未部署。下一批回到八物種同場棲地和近景整體驗收，避免重錄局部。正式美術 0/8，手機真機和 WebGPU 待驗。Notion 專案頁未定位，增量在 docs/DEVLOG.md。

## 2026-12-29 · 0.1.52
基準 3e4db58。八景園 → 營運 → 福利巡查 → 灣鱷 → 擴地選址。src/perimeter.ts 試算、確認後重驗並執行原有 edit，藍圖認得外移圍欄，未修改預存園或存檔格式。npm test 122 通過，已建置、兩份快照各 2400 步營運及觸控存讀驗證見 QUALITY。未部署。後續回到整園觀察畫面，檢查樹冠遮擋、遠景背景與動物近觀切換，保留原有模擬和批次資產。Goal 1 正式美術 0/8，iPhone、WebGPU 與發布前回歸待驗。Notion 專案頁未定位。

## 2026-12-29 · 0.1.53
基準 30cb9ef。八景園追蹤與特寫可見新版園界林地。src/canopy.ts、terrain.ts 及 view.ts 改動外圈地形、共用樹幹與枝條配置。無模擬或存檔變動。npm test 124 項通過，已建置及檢查 19 個實景機位，直橫向觸控與景深見 QUALITY。後續優先整園批次檢視岸線、濱水植栽及水陸交界，避免再逐樹調整。正式美術 0/8，WebGPU、iPhone 與完整發布驗收待驗，未部署。Notion 專案頁仍未定位。

## 2026-12-29 · 0.1.54
基準 c0d22de。八景園 → 營運 → 展區客流 → 遊客視角，第 1、4、5 臺。src/littoral.ts 併入原濕地批次，src/habitat.ts 折面葉，src/view.ts 使用原有山谷探針，未改存檔和模擬。126 項通過，建置與觸控、水陸過渡、天候檢查見 QUALITY。未發布。下一批應回到八種動物整體驗收和正式品質缺口，保留玩家通道與營運閉環，避免調整局部亮度耗時。正式美術 0/8，實機及 WebGPU 待驗。未定位 Notion 專案頁。

## 2026-12-29 · 0.1.55 · goal1
從 d142946 接續。存檔外層新增可選 motion，src/view.ts 及 src/motion.ts 還原個體轉向和步態，保留原 World v1。轉向回歸與 GLB 逐頂點批次檢查用法在 docs/FACTORY.md，結果見 QUALITY。八種轉向可續，正式美術仍 0/8。下一批先按家族核對近景可讀性、動作及相鄰個體遮擋，集中修正後再做重大候選回歸。沿用未變更素材，無須重錄本次轉彎。未發布。

## 2026-12-29 · 0.1.56 · goal1
由 adb59f8 接續。src/portrait.ts 與 src/view.ts 根據拍攝方向調整飛行全身追蹤距離，手動縮放沿用既有接管。批次檢查與投影取樣見 docs/FACTORY.md。黑鳶單園從空地至消費重載通過。仍為 0/8 正式美術，下一批優先處理共用模型可辨識度、自然生態與園區容量的主要缺口。保留既有八種與混齡園，避免重錄未變更動作。未發布。

## 2026-12-29 · 0.1.57 · goal1
由 9e7150b 接續。營運 → 補給排程，單站或批次加入、撤單，茶屋和個體照護共用排程。World v1 保留 keeper.requested 作首筆，後續站存入可選 backlog。src/world.ts、archive.ts、main.ts、supplyPanel.ts 及 style.css。npm test、npm run build、node tools/supply-touch.mjs 和預覽包通過。未出發的斷路站會保留，在途遇斷路仍可能召回。僅一位補給員。未發布。下一步回到跨物種模型與園區視覺品質，現有八種均可玩，正式美術仍 0/8，完整回歸及真機待驗。

## 2026-12-29 · 0.1.58 · goal1
從 9bf2bb7 接續。猛禽三種、三階 GLB 已由同一套頭頸胸曲面及覆羽參數生成，見 docs/FACTORY.md。存檔 → 黑鳶園／白腹海鵰園／哈斯特鷹園 → 追蹤 → 特寫。圖、驗證指令及限制見 QUALITY.md。正式美術仍 0/8。下一批優先補跨骨架視覺缺口，對照四足組的皮膚、體幹與關節在正常觀賞距離的可讀性，不重錄本次猛禽動作。未發布，不動 main。

0.1.59（2026-12-29）兩種四足共用展 UV 和鼻部結構已整合。REPORT=/tmp/uv.json blender -b -t 2 --python-exit-code 1 -P test/tetrapod.py 可複驗。六個 GLB 見 docs/hide-0159.json。八種可操作，商業寫實整體驗收仍待完成。後續轉向全園共用棲地與營運。未發布。

## 2026-12-29 · 0.1.60 · goal1
自 1c104c5 接續，八景園草地依區域及鄰水狀態著色。src/habitat.ts、understory.ts、view.ts。測試及圖見 QUALITY，候選包已核對，未發布。八種可玩，正式寫實驗收 0/8。下一批檢查營運中遊客、員工、設施服務狀態在手機畫面能否辨識，保留全園回歸與實機驗收。

## 2026-12-29 · 0.1.61 · goal1
由 9321afe 接續。營運 → 即時營運圖檢視設施、派工和看現場。src/serviceMap.ts 共用 world.ts 的隊伍、路徑及訂單，面板內不能改建，開啟時快取通路，操作時重新確認派單條件。npm test、npm run build、node tools/map-touch.mjs 和 37 檔預覽包通過，見 QUALITY。尚未發布。八種已可玩，商業級寫實驗收仍 0/8。下一批可從 docs/visit-0161.jpg 茶屋隊伍受屋簷遮擋與擁擠切入，檢查人群站位、服務動作和建物遮擋。保留原費用、佇列與存檔。真機、WebGPU 和重大版本回歸待驗證。

## 2026-12-29 · 0.1.62 · goal1
由 bdf9327 接續。營運 → 即時營運圖 → 茶屋或觀景臺 → 看現場，或茶屋調度點店名。src/view.ts 的 visitSite 暫時只畫建物下半部，縮遠、移開或切全園恢復。src/attention.ts、visitor.ts、crowd.ts 控制隊列朝向及伸手，未變更服務契約。測試和圖見 QUALITY。下一批回到全園與八物種整體驗收，保留取茶未實際持杯、人群仍可能局部穿插的限制。商業級寫實 0/8，WebGPU、真機與重大版本完整回歸待辦。未發布。

## 2026-12-29 · 0.1.63 · goal1
從 d21abf0 接續。存檔 → 八景園 → 追蹤 → 放大。src/view.ts 與 groundShadow.ts 套用近景骨架投影，指令及限制見 docs/FACTORY.md、QUALITY.md。八種可玩，商業級寫實正式驗收 0/8。後續宜按八景園玩家路徑整批評估各個體的畫面占比與棲地反差，特別是鳥起降與水陸交界。維持手動旋轉縮放，不為觀察改動模擬。尚未完成重大回歸、WebGPU、iPhone 實機。未發布。

## 2026-12-29 · 0.1.64 · goal1
基準 03dff4e。存檔 → 八景園 → 橫向追蹤。src/portrait.ts 與 view.ts 依視窗及俯角計算自動距離，追蹤兩棲動物時提高視角、調淡水面。tools/roster.mjs、flight-fit.mjs 支援變形網格構圖驗收，指令見 docs/FACTORY.md，結果見 QUALITY。八種可玩，正式寫實仍 0/8。下一輪優先回到完整核心閉環，核對空地起建、營運、舊檔重載及跨物種動作的實際缺口，保留手動鏡頭與現有存檔。未發布，實機、WebGPU 和重大回歸待驗。

## 2026-12-29 · 0.1.65 · goal1
從 f4eeffe 接續。空地新園 → 建造 → 八區藍圖，首期後聘補給員，門票設定試算 60 秒收支，開園後靠收入完成四期。實測第一期選 $35、第三期改 $45。tools/campaign.mjs 與 tools/forecast-touch.mjs 見 QUALITY。保留 src/estate.json 舊檔，重建比對改用 f4eeffe 獨立基準。下一步檢查自訂圍場的建園指引能否逐隻反映水源與食臺可達性，並以三類骨架批次驗收動物動作與棲地接觸。八種可玩，正式寫實 0/8。未發布，iPhone、WebGPU 和重大回歸待驗。

## 2026-12-29 · 0.1.66 · goal1
從 97cbd2a 接續。新增北極茴魚池與照護引進，生活史表見 src/school.ts，鰭膜與增量測試見 docs/FACTORY.md，驗證見 QUALITY。9 種可玩，0 種正式。舊八景園固定組合不變。下一批優先讓遠景骨架按園內需要載入，處理切園、失敗重試與釋放。依 docs/QUALITY_GAPS.md 交錯評估新家族、代表動作和環境。未發布。

## 2026-12-29 · 0.1.67 · goal1
基準 1089bb7。已按園區載入、切園回收與模型失敗重試。見 docs/FACTORY.md、QUALITY.md。可玩仍 9 種，正式 0 種。新增馬科 CC0 骨架與動作診斷，未放入遊戲。下一批可由 node tools/equid.mjs、blender -b -t 2 --python-exit-code 1 -P tools/equid.py 恢復，先選有可靠參考的馬科代表，檢查足底、步頻和身體比例，再製作原創表面與遊戲行為。現有量測不是動畫驗收。不覆蓋原九種，不以家族數判定過關。WebGPU、實機和重大回歸待驗。未發布。

## 0.1.68 · 2026-12-29 · 馬科首件
基準 fa7fd4e。存檔 → 草原試養園 → 追蹤。普氏野馬可從照護引進，接入食草、福利、妊娠繁育、親子家譜與成長。10 個獨立候選，正式 0。見 docs/FACTORY.md、docs/batch-0168.json、docs/QUALITY_GAPS.md 及 QUALITY.md。新版本仍在 goal1，無正式發布。
- npm test 149 + 6，npm run build，python3 test/factory.py，python3 tools/factory.py --force --check --family equid，node tools/batch-index.mjs，python3 tools/package.py --preview 已通過。重播 docs/takhi-0168.mp4，抽查飲水、轉向、走到食臺及低頭。低腹拉伸修正後通過三段檢查。馬匹在飲水時前肢張幅大，食臺邊緣及轉彎仍需查接觸。避免立即擴編同族。
- 後續仍在 Goal 1。先處理跨家族代表近景與步態接觸的品質落差，利用已存動態畫面分批判讀。並行考量園區的遠近景資源及植被負載，將高負載局部與空園分開測。既有空地起建四期營運和存讀證據保留。未驗 iPhone、WebGPU，未同步 Notion 專案日誌。

## 0.1.69 · 2026-12-29 · 同園巡覽
基準 6142d51。src/rigPool.ts 和 src/view.ts 按實例與預取需求保留模型，每種遠景常駐，閒置近中景分別保留最近兩個。重看較久未看的個體可能需要重新解碼。docs/FACTORY.md 記載 tools/rig-tour.mjs 操作，docs/tour-0169.json、QUALITY.md 記載實測。npm test 150 + 6 通過，npm run build、觸控換園、重訪與 44 檔預覽核對通過。未改動 GDD、存檔、動物檔案或品質設定。仍為 10 種候選、正式 0。近景圖見 docs/tour-0169.jpg，先用現成畫面批次改善鮭科辨識及猛禽羽片。真機、WebGPU 和正式發布待驗。未同步 Notion。

## 0.1.70 · 2026-12-29 · 兩個家族六種近景
基準 bb04467。src/salmonids.json 的 cranium 同時驅動模型、鰓蓋圖集和鏡頭。猛禽覆羽及羽枝保留翼展、羽根和原飛羽骨架。存檔 → 選魚池或猛禽園 → 追蹤 → 特寫／全身。10 種可玩候選，0 種通過全部正式標準。詳見 QUALITY.md、docs/FACTORY.md 與 docs/QUALITY_GAPS.md。
- npm test 150 + 7，全過。npm run build、44 檔預覽、增量工廠、魚池抽樣及雙向短飛通過。使用 KEYFRAMES=1、PORTRAIT=1、NO_SHOTS=1 參數按範圍驗收。保留存檔與原版 GDD。仍在 goal1，未部署，Notion 專案頁未確認。
- 下一批優先處理可見的空中收爪與水面進食接觸。沿用攝影證據，穿插園區視覺、動物行為及經營深度，不重跑相同長測。iPhone、WebGPU、連續動態及生命階段差異仍未正式驗收。

## 0.1.71 · 2026-12-29 · 七種動物共用動作
基準 f276849。存檔 → 魚池或猛禽園 → 追蹤。tools/perch.py 和 src/surfaceFeed.ts 處理收足與浮餌。docs/FACTORY.md 有批次命令，QUALITY.md 有茴魚舊測試誤判與重測結果。npm test 151 + 7 全過，建置包 44 檔核對。10 種可玩候選，0 種完成正式驗收。未部署，Notion 專案頁未確認。
下一批轉向同園多物種互動與照護，核對社交、幼體行為和遊客觀察到的回饋，沿用現有短飛與取食證據。保留實機、完整連續動態及重大回歸。

## 0.1.72 · 2026-12-29 · 親代回應及補給讓路
基準 33ab93c。營運 → 繁育與家譜 → 幼體 → 與母同框／與父同框。src/family.ts 決定照看，world.ts 沿用社交和補給預約，view.ts 使用頭骨回應。無存檔欄位變更。工具與證據見 QUALITY.md 和 docs/FACTORY.md。154 + 7 測試、建置及 44 檔核對成功。10 種可玩候選，正式驗收 0。未部署，Notion 專案頁未確認。
接續時以 docs/nursery-0172.json 核對三組健康下降，並推進遊客觀察回饋與同園環境品質。不要以單格共處當成動作合格。保留 GDD、既有來源及 iPhone 實測要求。

## 0.1.73 · 2026-12-29 · 目擊與補給
基準 0b35c41。營運 → 展區客流 → 目擊追蹤。src/observation.ts、world.ts、archive.ts 在原 v1 每座觀景臺保存選填 lastView。src/forage.ts、world.ts、family.ts 優化三隻以上同種非水生動物的補給和親子停留。15 組健康滿值，白腹海鵰 2917 尚無長接觸。詳見 QUALITY.md，npm test 156 + 7 全過，44 檔建置核對，尚未部署，Notion 專案頁未確認。
10 種候選，正式合格 0。接續優先針對代表動物近景和園區環境畫質，檢查全身與幼體的材質、動作、落足及自然光，不再重複錄製已驗證的操作。保留跨裝置與正式美術要求。

## 0.1.74 · 2026-12-29（台灣）
由 09555e3 接續，goal1 候選，未發布。存檔 → 草原試養園 → 追蹤。馬科三層與全園草地更新，10 種候選、0 種正式。npm test 164 項通過，建置與本機預覽 46 檔一致。詳見 QUALITY.md、docs/FACTORY.md 及 docs/QUALITY_GAPS.md。繼續以共用缺陷為優先，跨物種檢查地物遮擋、水岸和動作接觸，再處理馬科側面飲水與鬃毛。保留原 GDD。無 iPhone 結果。

## 0.1.75 · 2026-12-29（台灣）
接續 fa1c6e4，goal1 候選。存檔 → 黑鳶園 → 追蹤 → 特寫，水平手勢接管。三種猛禽成幼鳥共用水位適配與髖部過渡，未更改 GLB 或存檔。npm test 157 + 8、tools/sideview.mjs、tools/raptor-sip.mjs、tools/talon.mjs 及本地預覽比對見 QUALITY.md。10 種可玩候選、0 正式，尚未部署，未驗 iPhone，Notion 專案日誌未辨識。後續優先處理水岸硬線、共用植被及動物支撐，避免重錄同一拍攝角度。保留完整企劃與原版 main。

## 0.1.76 · 2026-12-29（台灣）
接續 36b4997，goal1 候選。營運 → 展區客流 → 遊客視角。修正天空過曝、天候還原、草岸暗線和枝葉。共用檢查工具及 MEASURE=1 用法見 docs/FACTORY.md。npm test 159 + 8 通過，建置與本機 HTTP 46 檔一致。原始 GDD、存檔、物種、光照探針保留，10 種可玩候選、0 正式。未發布，未確認 Notion 專案頁。接續以代表物種整體近景、動態與園區營運為優先，沿用已通過的接觸證據。軟體測試不代表 iPhone，詳見 QUALITY.md。

## 0.1.77 · 2026-12-29（台灣）
接續 goal1 2da351b3，存檔 → 虹鱒池 → 追蹤，特寫觀察餌粒。共用背鰭七支點、年齡差異和 Blender 匯出驗收接入四種魚三層。測試與圖片見 QUALITY.md，批次指令見 docs/FACTORY.md。167 項通過、建置與 46 檔 HTTP 核對通過。10 種可玩候選，0 正式。保留 GDD 及舊存檔，未發布或同步 Notion。後續優先跨物種共用的群體避讓、急轉接觸和園區經營，沿用本批暫停切換與成幼體對照。正式美術、實機和重大版回歸仍待驗。

## 0.1.78 · 2026-12-29（台灣）
接續 goal1 acef4ad。營運 → 福利巡查 → 選魚，按建議選址或分流選址。src/channel.ts 共用單列水道位置限制與分流，src/world.ts 沿用傳統占位及扣料。舊存檔無新增欄位。npm test 162 + 8、npm run build、tools/channel-batch.mjs、tools/channel.mjs、tools/single-bank.mjs 及本機 HTTP 46 檔比對見 QUALITY.md。七個有健康損失的單站案例已驗證可用增站解決。未調整經濟、GDD、既有素材與授權。10 可玩候選、0 正式。未發布、未辨識 Notion 專案日誌、iPhone 未實測。後續優先整體近景與動作、可重用動物或環境資產、園區流程，無須重錄單列選址。

## 0.1.79 · 2026-12-29（台灣）
候選 goal1 接續 388b431。存檔 → 八景園 → 營運 → 展區客流 → 遊客視角。src/conifer.ts 新增原創分枝，src/view.ts 與 src/understory.ts 接入兩階混合林和園界陰影。npm test 163 + 8、建置、八臺和天候通過，包內 46 檔與本機服務一致。短測僅 SwiftShader 固定鏡頭，詳見 QUALITY.md。存檔與 GDD 不變，10 種可玩候選、0 正式。未發布、未確認 Notion 專案日誌。後續優先處理主要動物可讀性、群體與棲地互動。避免重做已驗證的樹位比較。iPhone 及正式美術仍待驗。

## 0.1.80 · 2026-12-29 · 基準 501e553
營運 → 繁育與家譜 → 個體 → 近期親子互動可同框。family、world、attention、view、familyPanel 及活動紀錄已接通，未改存檔結構。174 項及種子 2917 觸控重載通過，重現見 docs/FACTORY.md。10 可玩、0 正式。下一批優先處理正常近景可見的共用形態與材質問題。未發布，真機待驗。

## 0.1.81 · 2026-12-29 · 基準 7fb0736
三種猛禽肩部和覆羽共用修正，9 檔增量更新。存檔 → 各猛禽園 → 追蹤。WING_PAIR=1 用法見 docs/FACTORY.md，六張和 46 檔建置驗證見 QUALITY.md。10 種可玩，0 種正式。接續跨家族生命階段差異及親代餵養，保留品質缺口、iPhone 待驗、未發布，維持 Goal 1。

## 0.1.82 · 2026-12-29 · 基準 cafd6f1
營運 → 繁育與家譜 → 選猛禽幼鳥或雙親，留食時看倒數，取食後看近期分食、即時同框。sharing、world、forage、archive、familyPanel、provisions 接通食臺留魚。36 秒內等距優先，缺糧可用最後一份，過期、補滿、進入亞成年或在其他食臺進食即解除。178 項、15 組及 Chromium 觸控存讀、建置包 46 檔通過，重現見 QUALITY.md。10 可玩、0 正式。接續跨家族生命階段造型，直接餵食動作及真機仍待驗。未發布。

## 0.1.83 · 2026-12-29 · 基準 f94c0bb
從存檔 → 示範園含幼體 → 二疊紀園 → 營運 → 動物清單可追蹤幼年異齒龍。allometry、view 接上普氏野馬、灣鱷與異齒龍的連續軀幹造型。main 與 style 補直橫向面板取景。179 項、三種九模型、觸控及建置包回讀通過。重現見 docs/FACTORY.md，短測及證據見 QUALITY.md。10 可玩候選、0 正式，真機待驗。接續水生幼魚體型及群游實景，確認幼體形變對水面和鰭根的影響。未發布。

## 0.1.84 · 2026-12-29 · 基準 2332776
src/allometry.ts 新增四種幼魚成長曲線，七種共 21 個模型支援連續軀幹變化。存檔 → 示範園含幼體 → 魚池 → 追蹤。181 項通過，四池觸控、攝食及 46 檔回讀見 QUALITY.md。10 可玩候選、0 正式，iPhone 未驗，未發布。接續優先改善共用觀察鏡頭與動物在繁複背景上的辨識度，避免每尾個別重錄。仍在 Goal 1。

## 0.1.85 · 2026-12-29 · 基準 2929e9d
營運 → 動物清單 → 選魚 → 魚群同框。observe、view、main、style 依水域固定最近同種三至六尾，點編號回近景。183 項回歸、tools/school-touch.mjs 四池觸控與 HTTP 46 檔通過。10 可玩候選、0 正式，真機待驗，未發布。保留密集重疊及暗色背景缺口，下一批轉回跨家族正式美術與動作驗收，優先共用缺陷。仍在 Goal 1。

## 0.1.86 · 2026-12-29 · 基準 ad1d3bc
src/wake、view、peck 共用貼水波紋，校正四種魚的浮餌位置。追蹤 → 特寫觀察飲水及攝食。185 項回歸、10 種成體動作、24 個魚嘴接觸樣本及 HTTP 46 檔核對通過，重現與範圍見 FACTORY、QUALITY。10 可玩候選、0 正式，未發布，iPhone 待驗。接續優先改善近景皮毛與羽片分層及生命階段差異，避開重複水波測量。保留 Goal 1。

## 0.1.87 · 2026-12-29 · 基準 bc48619
四種分齡外觀、猛禽覆羽、馬鬃和直向工具列避讓見 QUALITY 與 docs/FACTORY。草原試養園 → 營運 → 動物清單。187 項通過、觸控模擬與 HTTP 46 檔核對通過，docs/field-0.1.87.zip。仍 10 候選、0 正式，iPhone 待驗。沒有部署。下一批轉向跨物種共用動作及行為，按正常入口確認實際效果，避免重錄同一姿態。維持 Goal 1。

## 0.1.88 · 2026-12-29 · 基準 b895878
src/attention、view、observe 同伴回望及停棲鏡位，營運 → 動物清單 → 雙隻同框。重現見 docs/FACTORY 及 QUALITY。190 項通過，4 種同框 20 幀已看，docs/field-0.1.88.zip 及 46 檔 HTTP 核對。維持 Goal 1，10 候選、0 正式，iPhone 待驗，未發布。接續優先檢查園區多人觀景路徑與同伴互動回饋，並行規劃下一批共用動作，保留近距避讓缺口，避免重複取樣。

## 0.1.89 · 2026-12-29 · 基準 887bdd6
營運 → 展區客流 → 互動同框。src/observation、world、archive、main、deckScope 更新隊首視線與最近一對。lastPair 僅在後續單隻目擊遮蓋前次雙隻時保存。192 項、tools/observations.mjs、tools/scope.mjs、三種子對照及 HTTP 46 檔通過。建置 docs/field-0.1.89.zip。仍在 Goal 1，未部署，10 候選、0 正式，iPhone 待驗。接續優先回到原創素材量產與動態品質，針對近景同伴身體避讓及跨家族動作接觸做批次診斷，避免再測相同觀景流程。

## 0.1.90 · 2026-12-29 · 基準 95e301d
src/trayClearance、view 共用食臺讓道，進入灣鱷或異齒龍園 → 營運 → 動物清單 → 雙隻同框。工具見 docs/FACTORY。194 項通過、三段 33 幀抽樣、兩種觸控及 HTTP 46 檔核對完成。docs/field-0.1.90.zip。10 候選、0 正式，iPhone 未驗，未發布。保留 Goal 1。接續優先強化量產管線的跨家族動態與近景驗收，擴及尚未覆蓋的形態和動作，避免重測相同取樣。受限場地列入品質缺口。

## 0.1.91 · 2026-12-29 · 基準 54913a6
四池 → 營運 → 動物清單 → 頭部特寫。tools/koi.py 魚骨架目前 20 骨，新增 operculum1 與 operculum-1。見 docs/FACTORY、QUALITY。12 GLB 回讀、195 項、tools/gills.mjs、tools/rig-swap.mjs 及 HTTP 46 檔通過，docs/field-0.1.91.zip。10 候選、0 正式，未發布，iPhone 未驗。仍在 Goal 1。接續轉向對全園及多物種都有明顯幫助的自然場景和光影，或可合法取得的新家族代表素材。勿重測同一鰓蓋週期。

## 0.1.92 · 2026-12-29
從 goal1 d5d71e9 接續。存檔 → 八景園 → 暮色。低成本地表日照覆蓋園內樹木與固定梁柱，雨天及即時陰影畫質停用。npm test 195 通過，建置、46 檔 HTTP 核對、tools/sunlight.mjs 與 SUNLIGHT=1 的 tools/scope.mjs 通過。[日照](docs/sun-0192.jpg) · [建置](docs/field-0.1.92.zip)。10 候選、0 正式，未發布，iPhone 待驗。接下來回到跨家族近景與動態驗收，利用既有證據按物種釐清哪些缺口阻擋正式驗收。勿持續重測日照或逐隻微調。

## 0.1.93 · 2026-12-29
基準 goal1 86ff50c。存檔選三種猛禽園之一，追蹤至進食。共用足墊與鉤爪參數已整合，九份 GLB、python3 test/factory.py、npm test 195 項、npm run build、tools/talon.mjs 及 46 檔 HTTP 核對通過。[實景](docs/grip-0193.jpg) · [建置](docs/field-0.1.93.zip)。10 候選、0 正式。未部署，iPhone 待驗。共用餌魚在近景輪廓生硬且可能掩蓋趾爪，見 src/provisions.ts。後續按家族批次處理正式缺口，復用既有進食樣本，避免重做單隻足部微調。

## 0.1.94 · 2026-12-29
基準 goal1 aef522d。存檔 → 示範園、二疊紀園或猛禽園 → 追蹤。餌魚共用貼圖和盤位變換。npm test 196 通過、npm run build 及 HTTP 46 檔核對通過。[取食](docs/bites-0194.jpg) · [建置](docs/field-0.1.94.zip)。10 候選、0 正式。未發布，iPhone 待驗。接續重點為跨物種正式驗收。src/feeding.ts 的 bitePose 進食前段將餌魚滑向吻部，調整需同步站姿、足部與同伴避讓。餌魚本身不用反覆重製。

## 0.1.95 · 2026-12-29
從 goal1 d566332 接續。存檔 → 示範園或二疊紀園 → 追蹤，觀察四足成幼體移步和咬取。npm test 197 通過、tools/meal-contact.mjs 與 tools/bite.mjs 進食驗收、建置及 HTTP 核對通過。[實景](docs/meal-0195.jpg) · [建置](docs/field-0.1.95.zip)。10 候選、0 正式，未發布，iPhone 待驗。餌魚提前滑動已解決，後續復用證據。優先依 GDD 第 21 章逐家族對照正式動作與美術缺口，找尚未具備的整組動作或素材，避免再圍繞食臺精修。

## 0.1.96 · 2026-12-29
基準 goal1 7f45fb7。營運 → 動物清單 → 受傷個體 → 照護檢查 → 治療 → 追蹤觀察。健康立即恢復，30 tick 觀察期，沿用活動紀錄和存檔格式。npm test 199 通過、npm run build、tools/recovery-touch.mjs、RECOVERY=1 tools/repose.mjs 及 46 檔封包核對通過。[建置](docs/field-0.1.96.zip) · [證據](QUALITY.md)。10 候選、0 正式，未發布，iPhone 待驗。接續優先整批處理生命階段差異與代表物種全身動態，復用本次資料，不重錄待機特寫。

## 0.1.97 · 2026-12-29
基準 goal1 90205ba。存檔 → 示範園含幼體 → 任一猛禽園 → 追蹤。三種幼鳥共用胸腹育成形變，十種候選全部支援軀幹連續形變。npm test 199 通過、建置、30 GLB 索引、tools/growth.mjs、JUVENILE=1 node tools/wings.mjs 與 HTTP 46 檔比對通過。[建置](docs/field-0.1.97.zip) · [資料](docs/growth-0197.json)。不改存檔及 GDD。10 候選、0 正式，未發布，iPhone 待驗。下一批優先處理跨家族幼體行為與動作節奏，或園區服務與分區導航的核心缺口。沿用本次育成證據。

## 0.1.98 · 2026-12-29
基準 goal1 0867eb7。營運 → 離園回饋，可轉往展區客流或茶屋調度。src/reviews.ts、world.ts、archive.ts、main.ts、style.css。存檔 v1 新增 reviews 與遊客 visit，舊檔由 decode 補空陣列，中途遊客不追溯。讀歷史八景園須走 decode。npm test 202 通過、tools/tea.mjs 六組對照、tools/reviews-touch.mjs、建置及 46 檔 HTTP 核對通過。[建置](docs/field-0.1.98.zip) · [操作](docs/reviews-0198.jpg)。10 候選、0 正式，未發布，iPhone 待驗。下一批可用回饋資料評估觀景視線、分區與需求，或接續跨家族動作。原 GDD 不動。

## 0.1.99 · 2026-12-29
基準 goal1 822ecef。營運 → 展區客流 → 目擊追蹤。src/world.ts 將隊首觀景期間最後見到的對象暫存在 guest.glimpse，src/archive.ts 驗證站點、同 tick 交接與服務時間。舊存檔保留。npm test 206 通過、十園 837 場、四期擴建、六組單雙茶屋、灣鱷與普氏野馬觸控存讀、建置及 46 檔 HTTP 核對通過。[建置](docs/field-0.1.99.zip) · [證據](QUALITY.md)。10 候選、0 正式，未發布，iPhone 待驗。36 場全程空景屬動物移動與觀景分布，不可虛增觀賞數。接續優先代表物種正式動作與近景美術缺口。

## 0.1.100 · 2026-12-29
基準 goal1 78d545e。示範園 → 暫停 → 地景升高 (7, 6) → 營運 → 動物清單 → 灣鱷 1 → 活動紀錄 → 收起 → 繼續。施工警戒重用活動紀錄，位置按移動進度，時長約 3 秒，8 秒內合併。src/startle.ts 為渲染反應，未改健康或路線。舊檔向前讀取，舊客戶端不認識新增的事件種類。npm test 加新增資產回歸共 210 個不同案例通過，四期、批次骨架、觸控存讀、建置及 46 檔 HTTP 通過。[建置](docs/field-0.1.100.zip) · [驗收](QUALITY.md)。10 候選、0 正式，未發布，iPhone 待驗。下一批依獨立缺口優先查跨物種代表實景與原始解剖資料，避免重錄已有取樣。

## 2026-12-29 · 0.1.101
基準 ed2df70。存檔 → 三種鮭科繁育池 → 營運 → 繁育與家譜。保留原小池及擴充門檻。處理第三尾擋路和配偶相遇，沿用九份 GLB。24 組均孵化，212 項測試及四期經營通過。見 QUALITY.md 末段與 docs/field-0.1.101.zip。10 候選，0 正式。後續優先處理跨家族自然行為、環境接觸與園區需求，保留原 GDD，未部署或驗 iPhone。

## 2026-12-29 · 0.1.102
基準 aa89888。營運 → 降雨 90 秒，保留陣雨預覽。src/rain.ts、world、journal、archive、main、view 與 visitor 接入。215 項測試、觸控、十園降雨、六種三時點、四期營運、建置與 HTTP 包核對通過，詳 QUALITY.md 末段。docs/field-0.1.102.zip。10 種候選，0 正式，未部署。接續優先處理飲水動線。重現方式為 demo("灣鱷")，edit(w,111,"林木")，晴天跑 940 步，觀察第二隻在食臺與同伴互阻，禁止放寬健康檢查。原 GDD 不變。

## 2026-12-29 · 0.1.103
基準 ac72bc0。上輪第 111 格種樹的晴天雙鱷問題已修正。src/world.ts 加入讓出飲水點與繞路判斷，保留配對和群體路徑。217 項測試、四期營運、觸控、建置及 docs/field-0.1.103.zip 核對通過。多種子後續健康風險見 docs/QUALITY_GAPS.md。接續仍需處理跨家族高品質近景、活動及場景接觸，10 候選，0 正式。未部署，原 GDD 不變。

## 2026-12-29 · 0.1.104
基準 c824820。存檔 → 猛禽示範園 → 追蹤。src/flight.ts 與 view.ts 共用起落曲線，tools/landing.mjs 與 wings.mjs 批量驗收。219 項測試及六組成幼鳥跟拍通過，詳 QUALITY.md 末段。docs/field-0.1.104.zip 已核對。10 候選、0 正式。下一步優先跨家族可見形態、動作和棲地接觸，保留前版長期照護風險，避免重錄已驗的平地起落。未部署，未驗 iPhone，GDD 原文不變。

### 0.1.105 · 2026-12-29 台灣
接續 d1376cf。地景升高一格草地，鄰格草地形成可通行坡道。沿用路徑與存檔。見 QUALITY 的 36 幀及 144 骨點結果，tools/grade.mjs 可重跑。npm run build、221 測試、四期經營存讀、觸控挖池與 46 檔 HTTP 核對通過。10 候選、0 正式。下一批優先處理多種子營運中動物健康下滑的成因，保留必要的近景美術、完整行為與實機缺口。未部署。

### 0.1.106 · 2026-12-29 台灣
接續 2cd87d7，src/world.ts、src/forage.ts 修正雙成體食水繞行、退讓與近路恢復。tools/feeding-lanes.mjs 六物種種樹情境共 192 組，10 分鐘內發生健康下滑的組數從 58 降至 0。詳 QUALITY.md 及 docs/feeding-01106.csv。223 測試、兩個手機觸控模擬、四期營運、建置及 46 檔 HTTP 核對通過。未改原 GDD、存檔或消耗。10 候選、0 正式。未部署，iPhone 待驗。接續優先跨家族的近景造型、材質和生命階段差異，按 docs/QUALITY_GAPS.md 批次處理，避免重跑已核對的動線情境。

### 0.1.107 · 2026-12-29 台灣
基準 76fc328。存檔 → 示範園含幼體 → 草原試養園或魚池 → 追蹤。src/allometry.ts 調幼駒尾束與口鼻，src/markings.ts、school.ts 分齡和分種著色，src/atlas.ts 共用中性 UV 與 tools/skin-check.mjs 匯入驗證。見 QUALITY、docs/ages-01107.jpg 與 docs/FACTORY。226 項測試、30 份 GLB 核對、15 個 LOD 實載和 46 檔 HTTP 核對通過。docs/field-0.1.107.zip 未部署。10 可玩候選，0 正式，原版 GDD 保留。接續優先處理自然紀錄片式全園和近景過渡、跨物種正常遊玩時可見的場景與接觸問題，避免重做本批靜態成長對照。iPhone 待驗。

### 0.1.108 · 2026-12-29 台灣
接續 10c806c。存檔 → 八景園 → 營運 → 自然導覽。src/documentary.ts 安排路線，main.ts 控制字幕與播放，view.ts 用原骨架和既有近景 LOD。npm run build、npm test 228 項及 46 檔 HTTP 核對通過。見 tools/tour.mjs、QUALITY.md。存檔與動物資產未變。
下一批優先用同鏡頭比較各魚類近景的鰭條、眼部與材質，核對取樣及幾何後再決定是否需共用調整。並行檢視水陸空行為與園區品質缺口。10 候選、0 正式。未發布，iPhone 實機待驗。

### 0.1.109 · 2026-12-29 台灣
接續 6b989c1。四種魚改連續鰭膜、鮭科改肉質脂鰭。存檔 → 魚池 → 追蹤或營運 → 動物清單 → 魚群同框。來源、對照和命令見 docs/FACTORY.md 及 QUALITY.md。12 份 GLB 更新，其他 18 份未改。建置、228 項測試、三階重匯入、四池觸控與 46 檔 HTTP 核對通過。10 候選、0 正式。未部署，iPhone 待驗。下一批改查獨立家族或園區主流程，優先處理鳥類起降與棲地接觸，保留 docs/QUALITY_GAPS.md 的魚類缺口，無需重錄相同姿態。

### 0.1.110 · 2026-12-29 台灣
接續 faa4468。猛禽示範園第 83 格升一級，按追蹤可看連飛。src/flight.ts、world.ts、archive.ts 的非平地多格航線新增選用 passage.crest，平地舊檔仍能載入。坡頂已飛過時可編輯身後地格，勿從已修改地形倒推起飛高度。view.ts 修正鳥影投影。233 項測試、四期經營存讀、三園觸控與 46 檔 HTTP 核對通過，見 QUALITY.md。下一批檢查岸旁地形側面及棲地銜接。10 候選、0 正式。未部署，iPhone 待驗。

### 0.1.111 · 2026-12-29 台灣
接續 7f834a4。黑鳶園第 83 格升高，朝池塘及圍欄收坡。src/terrain.ts 共用地表取樣、轉角與坡頂法線，src/understory.ts 不再把緩坡當成高牆。保留格子、點選、池深與存檔。235 項測試、三園越坡、錦鯉取食、觸控建造存讀及 46 檔 HTTP 比對通過。見 QUALITY.md。下一批回到獨立的動物家族或管理功能，優先改善玩家看得到的共通問題。10 候選、0 正式，未部署，iPhone 待驗。

### 0.1.112 · 2026-12-29 台灣
基準 3f28600。目標仍在 Goal 1，13 種可玩候選，0 種正式。存檔 → 三座斑馬園，照護可另引進。馬科由一種擴至四種，新增三種，同族量產已接入。工廠與 24 組規劃見 docs/FACTORY.md 末段，未建立的家族不可計數。npm test 238/238、npm run build、python3 test/factory.py、node tools/herd.mjs 及平原斑馬 tools/play.mjs 通過。python3 tools/package.py --preview 比對本機 55 檔，非部署。docs/field-0.1.112.zip SHA256 f30db341ca432c9d283963976484aabf6382c725c1da1a2ec6ace466bc31da57。
下一批優先增加水域新家族，驗證泳姿、攝食、幼體、照護與正式遊戲入口，並同步改善遊戲本體。馬科抽樣尚未證明岸邊吻端觸水。各自缺口見 QUALITY.md 與 docs/QUALITY_GAPS.md。未測 iPhone，未發佈，未辨識可寫入的 Notion 專案頁。原企劃、舊檔與 main 保留。

### 0.1.113 · 2026-12-29 台灣
基準 8ab8a8f，goal1。相對 3f28600 增加三種斑馬和三種鱸科，16 種候選、0 正式。鱸科獨立 27 骨，已有三種，七組形態母版，規劃 25 組。從存檔選魚池、營運開啟魚群同框或繁育與家譜。已核對配對和取消的成年預留。原 GDD 與 13 種舊 GLB 未改。詳見 docs/FACTORY.md 及 QUALITY.md。npm test 242/242、npm run build、python3 test/factory.py、tools/fin-review.mjs、school-touch.mjs、pond-space.mjs 及 python3 tools/package.py --preview 通過。64 檔，docs/field-0.1.113.zip SHA256 c6f9a41d83f1b6514c6c4c32beb3d4b35cc48a5660e9f4cb70bf92fbf4acb012。
繼續 Goal 1。優先新增史前家族及可玩代表，並將物種和園區設施接入更多玩家經營路徑。不要為舊模型進行無收益的重複取樣。胸鰭側視、斑馬飲水、連續動作及實體裝置仍待驗。未發布，Notion 專案頁未辨識。main 不得覆寫。

## 2026-12-29 · 0.1.114 · 從 96ab3b7 接續
三批合計新增十種可玩候選。新增四種二疊紀合弓類，由「存檔」選單種園追蹤，或空地新園 → 建造 → 二疊紀藍圖，兩期營運見 QUALITY.md。src/permian.ts 和 JSON 接入遊戲，tools/permian.py、river.py 負責製作。26 組規劃中八組有形態母版，無正式驗收物種。保留八區藍圖、原版 GDD 與存檔。
npm test 228+19 全過。npm run build 後以 dist 在本機 3000 埠執行 docs/FACTORY.md 的兩條實景指令。python3 tools/factory.py --plan 無待建，python3 tools/package.py --preview 比對 76 檔，ZIP SHA256 0064454025ce43127d270d84e4d45bbf45fe809f0f54cceefc8a57d9d7d9750b。
下一批優先補代表動物接觸動作、跨域實景與同場景效能證據，繼續新解剖家族與園區功能。詳見 docs/QUALITY_GAPS.md。仍為 Goal 1，未發布、未驗真機。Notion 未定位專案頁，增量可用 docs/DEVLOG.md。

## 2026-12-29 · 0.1.115 · 基準 c0ea169
- 飲水與岸坡共用修正見 src/feeding.ts、view.ts，選岸與整平見 world.ts、care.ts、main.ts。README 有入口。沿用草地升降費用與導航檢查。原高低岸能力保留。
- Node 24.22.3，npm test 230+19 通過，0 失敗及跳過，npm run lint:assets、npm run build 通過，python3 tools/factory.py --plan 無待建。dist/era.js SHA256 e642d11d61b59bf97c180dc56595df5cdba6da6b9ac7720d400dec76d9a58a57。實景、CPU 比較與限制見 QUALITY，工具見 docs/FACTORY.md。未新增授權或資產檔，現有 60 GLB 原樣。未發布，Notion 專案頁未定位。
- 下一批轉回新解剖家族與可玩代表，優先評估趾行食肉類可重用的合法骨架與步態。幼體及多方向水岸列入下一次家族驗收，避免重複同場錄影。仍為 Goal 1。

## 2026-12-29 · 0.1.116 · 基準 5825689
- 本批兩種狐狸、雙區繁育、補給門及育幼。入口見 README。9 組形態母版已有可玩代表，6 組多物種，詳見 docs/FACTORY.md。22 種候選，正式 0。保留 GDD、舊 ID、存檔及既有產物。
- Node 24.22.3，npm test 233 + 19 全過，失敗及跳過皆 0，npm run lint:assets 和 npm run build 通過。dist/era.js SHA256 7c644d6064205d2c5864d7f5b9f29b5960f6c4f3cbf1c955dafc68f536697853。python3 tools/factory.py --family fox、python3 test/factory.py、python3 tools/factory.py --plan 最後 0/22 待建。FOX=1 node tools/herd.mjs 及 node tools/fox-park.mjs 的本機實景及限制見 QUALITY。未發布，無新版 ZIP。
- 下一步集中檢查跨家族製作及執行端契約，讓已接通的母版持續支援更多物種。幼狐近景、變向、口鼻接觸、換毛和真機仍待驗。未進入 Goal 2。

## 2026-12-29 · 0.1.117 · Goal 1 量產與可玩園區交接
- 以 0adafffd9695e3afaa5333b13d5e2eb99acf0a32 為本版基準。3f28600 之後四批新增 12 種，8ab8a8f 三種斑馬、96ab3b7 三種鱸魚、c0ea169 四種二疊紀合弓類、0adafff 兩種狐狸。5825689 修正不同水岸。現有 22 種可玩候選，正式驗收 0。九組母版中的馬科、鮭形、猛禽、雙背鰭、具頸椎合弓類及狐屬已有多物種。26 組是路線圖，最終約 120 種目標保留。
- 本版共用登錄見 src/fauna.ts、tools/contract.mjs、tools/lint.mjs、src/view.ts。單獨 npm ci、npm run build 可建置遊戲，無須執行 Blender。製作端、資產來源與家族限制見 docs/FACTORY.md 及 ASSET_CREDITS.md。開發需保留 catalog 中文鍵、既有模型鍵和選單順序。
- [測試包](docs/field-0.1.117.zip) 由 python3 tools/package.py --preview 產出，82 檔逐項核對，ZIP SHA256 833fc348b75933e7c9d3a330a98352330e5aa708a6532ab8d25e35288d17f7ea，dist/era.js SHA256 3e3b469272718c118a39a037af07c89303b72998bb9c1bf74aa93404f0757622。未部署，未變更 main。沒有 GitHub Actions 工作流程。
- [實景](docs/representatives-01117.jpg)與[八區經營](docs/estate-01117.jpg)入口見 README，驗收命令、歷史快照差異、254 項回歸、長測與軟體基準見 QUALITY.md 末段。已完成本階段工程交接，未啟動 Goal 2。下一階段沿用本分支成果，保留個別美術驗收、手機實機與完整企劃功能缺口。先依 docs/QUALITY_GAPS.md 補接觸、生命階段與動態細節，同步擴展未覆蓋的解剖及經營系統。未證明 iPhone 流暢或達到正式發布條件。

## 2026-12-29 · Pages 發布更新
[公開入口](https://lucypigr.github.io/Big-real-6.3-animal-zoo/) 已核對 0.1.117。程式 goal1 327d4d4，發布 gh-pages cd9a41d，部署及線上實測見 docs/DEVLOG.md。後續 goal1 提交不會自動發布，保持 gh-pages 僅存靜態產物與 .nojekyll。

## 2026-12-30 · Goal 2 · 0.2.0 · 基準 a0b1460
- goal2 從 goal1 a0b1460 分出，main 與 gh-pages 維持原樣。GDD SHA256 bd1cddd5994596357ca601181f646f3237f6514670407c50c7251e446edf397d。Node 24.22.3，npm ci、npm test、npm run build。dist/era.js SHA256 6d9b4d5939c6b729ae295164ecef5bfeaea528b8a139ded890ad14f4a842b383。遊戲目錄 HTTP 服務後以 URL=http://127.0.0.1:3000 執行 QUALITY 對應工具。
- src/catsharks.ts、tools/catshark.py 新家族。src/expedition.ts、regions.ts、journeyPanel.ts 三模式及八地形。institute.ts、transfer.ts、fieldGuide.ts、fieldPanel.ts 研究與安置。finance.ts、utilities.ts 接帳務、管網、需求與復原。plots.ts、draftPanel.ts 施工交易。access.ts 獨立裝置設定。World 仍為 v1，各選配資料檢查見 archive.ts。新增內容、入口及驗收限制見 README 及 QUALITY。
- 25 可玩候選、0 正式。下一批需補多園區、完整生命週期、危機、運輸、專職人員、建築模組、其他母版與 GDD 剩餘項。保留原始 26 組路線圖，貓鯊只覆蓋底棲小型支系。未交接 Goal 3。遠端網頁仍為 0.1.117。

## 2026-12-30 · Goal 2 · 0.2.1 · 基準 4d50dcc
- goal2 候選分支。新增鹿科三種，可玩候選 28、正式 0。操作入口見 README，三階資產來源及重製見 docs/FACTORY.md。84 份 GLB 已核對，原 GDD 未改。
- 營運可開實習手冊、四季、多園區、接駁及安全中心。四園同檔，切換保留各自時間和帳本。跨園移交限研究站待安置個體。工作門離園救援與雙站接駁皆為首種路線。驗證 npm test、npm run build、node tools/lint.mjs、python3 test/factory.py、tools/*-touch.mjs。結果與限制見 QUALITY。
- 接續改善密集人群避碰負擔，擴增解剖母版及其他 GDD 系統。待補完整生命週期、遊客與職業分工、建築、路網、多類災害、社群、逐種正式驗收和真機。0.2.0 的長測不是這版的手機證明。公開站維持 0.1.117。

## 2026-12-30 · Goal 2 · 0.2.2 · 基準 0648b8b
- goal2 候選新增普通魚龍、狹翼魚龍與混魚龍。12 組形態母版、9 組跨物種、31 種可玩候選、93 個 GLB，正式合格 0。修正眼眶、下顎、特寫焦點。保留育幼空間限制並驗證擴池後配對。
- 新增團體入園與驛站、單格模組茶屋、分區獸醫巡診和沙盒開局選項。操作與觸控實景見 README。舊園可自行啟用分組。改寫密集人群配對索引，保留迭代次序與五輪避碰。壓測限制見 docs/crowd-022.md。
- npm run build、npm test 20 組 364 通過、0 失敗及跳過，node tools/lint.mjs、python3 test/factory.py 通過。node tools/integrated-park.mjs 兩園各 9,000 步、148 次重載，均完成封園復園。驛站服務 187／190 人，接駁 91／100 人次。
- Chromium 觸控模擬見 tools/{outing,workshop,vet}-touch.mjs。未部署，無 iPhone 實機。仍需補動作接觸、持續高負載、進階遊客需求、多格建築、醫院及更多家族。獸醫曾等候動物讓路 45.2 秒。未重跑本版 15 分鐘渲染。

## 2026-12-30 · Goal 2 · 0.2.3 · 基準 a269dbd
- goal2 候選。新增喙嘴翼龍、矛頜翼龍及真雙型齒翼龍，49 骨翼膜與腕足支撐。34 種可玩候選、102 個 GLB、13 組形態母版、10 組跨物種、0 正式。全庫頭骨特寫重驗，喙嘴翼龍幼體健康 99.9 的競食問題透過增設分流食臺修復，保留 100 驗收。三園 18 幀是取樣，完整動作接觸與 iPhone 待驗。
- 新增六類研究、雲谷纜車與接駁轉乘、自動氣象預警與演練、個體節育、創始血系占比和高齡照護。觸控入口與實景見 README。tools/{cable,research,hazards,senior}-touch.mjs 使用 Chromium 844×390，研究另測 390×844。每園限一條兩站纜車，研究人員為站內職務。積水最多八格，未模擬連續水位。演練仍會產生費用，風災後需復駛與檢修。
- 到園日已知的成年動物經四倍育幼期進入老年，移動耗能增加 15%，只停止新配對，舊檔成年日期不明可手動開始追蹤。這是時間壓縮的遊戲規則。尚無壽終與歷代祖先封存。node tools/estate.mjs 兩園四期建造逐欄核對。保留原始舊存檔再跑各 18,000 步，完全重現 docs/estate-01116.json。新建園區跨入老年後休息時點影響觀賞與購茶，現金各為 8,079 及 7,845，見 docs/estate-023.json。
- node tools/integrated-park.mjs 兩園各 9,000 步及 148 次重載，完成設施研究、風暴搶險、疏散復園、切換分園，逐步核對現金。纜車 149／152、人群驛站 161／170、接駁 231／226 人次。以上為純模擬，無實機效能結論。
- npm run build、npm test 25 組 394 項全數通過、0 跳過，node tools/lint.mjs 102 GLB、python3 test/factory.py 通過。候選未部署，Pages 維持 0.1.117。接續離線交換、擴增母版與跨系統驗收。不可將候選數視為正式通過數。

## 2026-12-30 · Goal 2 · 0.2.4 · 基準 53b6f6c
- 新增巴西龜、錦龜、鑽紋龜，三階甲殼與蹼趾。共 37 種可玩候選、111 個 GLB、14 組形態母版、11 組跨物種，正式合格 0。逐種限制見 docs/QUALITY_GAPS.md。
- 地景 → 區域筆刷支援矩形、圓形、連線，兩點選區、報價、對照預覽與整批撤銷。營運 → 混養管理支援馬鹿共棲與指定獵食者組合。預警、逃避與追逐遵守當前可達地形，近身且受阻達到預警時間才造成非致命傷害。緊急分流 $30，提供 30 秒冷靜期。僅陸生部分配對，仍缺跨域混養、長期群體和完整棲地評估。
- 聯營原研成果可由接收園複核，聯合保育需重新檢疫，增援政策另收委託費。日結撥款核對雙邊帳本，其他園時鐘保留。存檔 → 園區與情境交換，支援完整園區與自選任務、地形、種子的離線挑戰。3 MB、署名、版本及物種檢查，CRC32 僅檢測意外損壞。未連接線上市場。
- 新增自動備份復原，寫入前先解碼，避免配額錯誤誤判舊檔損壞。若自動檔及備份皆失效，暫停自動寫入到玩家手動存甲或乙。Chromium 844×390 tools/restore-touch.mjs 由損壞主檔回到八景園備份 tick 11498，再儲存甲槽 tick 11585，切換、讀取備份及甲槽皆正確。tools/exchange-touch.mjs 390×844 匯出署名園區、阻擋竄改、載入挑戰、還原園區與切換前備份通過。首次測試選單標籤不精確，改用下拉選單角色定位。另見 tools/brush-touch.mjs、mixing-touch.mjs、alliance-touch.mjs、terrapin.mjs 與 README。
- npm run build、npm test 共 427 項通過，失敗、跳過、取消皆 0。首輪有三項全物種案例假設半水棲只有灣鱷，改依物種驗泳道長度、總價、雨天避雨與近距追蹤，先通過三項再跑全套。node tools/lint.mjs 完成。GDD 原文 SHA256 bd1cddd5994596357ca601181f646f3237f6514670407c50c7251e446edf397d。
- python3 test/factory.py 增量重建通過。docs/estate-perf-024.json 記錄 Chromium SwiftShader WebGL2 800×500 八景園 9 動物、20 遊客、60 秒。同步建置與回歸期間 9.47 FPS、P95 352.4 ms。最終建置 22.08 FPS、P95 76.9 ms，起始時工廠測試收尾。負載不同，未達目標，未推論真機。新版 15 分鐘與 iPhone 待測。僅 goal2，Pages 維持 0.1.117。

## 2026-12-30 · Goal 2 · 0.2.5 · 基準 26c3d3a
- 三種白堊紀角龍，祖尼角龍、原角龍、纖角龍。累計 40 種可玩候選、120 個 GLB、15 組形態母版、12 組跨物種量產，正式驗收 0。三園 18 張實景見 docs/ceratopsians-g2.jpg，待連續動作、幼體接觸、群體避讓及裝置驗證。角龍示範園首輪兩種重載成長失敗，tick 9739、9057 查見赤字與三座食臺庫存皆為 0。加設側面觀景臺支撐補料。另一次繁殖測試發現祖尼角龍幼體找水受阻，西側新增水岸，維持原本健康斷言。
- 圖鑑與研究 → 河谷來信，觀景解說帶出兩輪二選一，限時計入實際解說、放歸或保護區送交，保育點結算及逾期重選。Chromium 390×844 赤狐園兩輪完成、讀回甲槽，修正達標提示後再驗。tools/letters-touch.mjs、test/letters.ts。
- 團體與驛站 → 園區開放日，宣傳費 $90 列在補貨與宣傳，增加入場需求並限制活動期間新入園人數。390×844 八景園 68 人購票、176 人未取得觀景席、票收 $3060，提前結束保留全員。tools/openday-touch.mjs、test/openday.ts。壓力及失敗配置見 docs/festival-025.md。
- 員工管理 → 招募維護員、區域、班別、工單、休息、培訓、零件及薪資。茶屋與驛站停業改道，招募前不改舊存檔耗損。觸控實測停業、在途存讀、自動派工與修復復業。僅此職類可排班，外包為即時。tools/personnel-touch.mjs、test/personnel.ts。
- 照護或建造 → 棲地富化，香草嗅聞盤、浮環、滾筒益智盒，使用、習慣、磨耗、福利、補修拆卸和撤銷。員工未接管，維護由玩家執行。動物折返時保留施工阻擋。844×390 異齒龍實際撥動滾筒、存讀、等離開後維護拆卸與撤銷。tools/enrichment-touch.mjs、test/enrichment.ts。
- 新水岸使角龍配對路徑繞行，觀察到雙方互換位置後持續追向舊目標。改為社交途中每格重估會合點，三種皆在 800 步內完成孵化。外環壓測經售票收入擴建至 8 種、20 隻、尖峰 200 人，曾出現食臺擁塞與小池缺食，調整配置後完成 1,800 步並於閉園後 848 步清場。未解決任意高密度棲地問題。
- 外環 Chromium SwiftShader 800×500 60 秒兩次平均 5.65 和 5.59 FPS，P95 370.1、320.6 ms。採用遊客陰影實例化，平均繪製呼叫從 276.50 降到 93.09，無平均 FPS 提升證據。實測版本與限制見 docs/festival-025.md。未驗新版本 15 分鐘及 iPhone，未達正式門檻。
- 最終 npm run build 通過，era.js SHA256 304fda6079a8fd903037214f4a66d87cef4062ccd51f3e6fb5ac89d9a66eda37。npm test 35 檔 459 項通過，0 失敗、0 跳過、0 取消。node tools/lint.mjs、python3 test/factory.py 通過。Chromium 832×496 最終建置重驗 18 張角龍實景。保留原 GDD。僅 goal2，Pages 保持 0.1.117。未辨識專案 Notion 頁，此筆可作為增量日誌。

### 2026-12-30 · 0.2.5 岔池照護修正 · 基準 0e9ec22
- 外環壓測發現 T 形水道只有一格空位時，即使飼料有庫存，部分魚也沒有換位路徑。src/channel.ts 從空位沿樹狀水道追溯每尾魚可抵達的兩格。照護檢查會逐尾標示可停靠區和受阻原因，沿用選址預覽、正式扣款及補給路徑審核。環狀水域和多空位不套用此限制。
- npm run build 通過。node test/fork.ts 3 項及 test/sim.ts 31 項相關案例全過。tools/fork-touch.mjs Chromium 390×844 載入由正常施工建立的三尾錦鯉測試檔，營運 → 福利巡查 → 錦鯉 2 → 建議選址 → 建食臺 $90。資金 5050 → 4960，tick 50 實際進食，庫存 10 → 9。擴池兩格警告正確保留。docs/fork-g2.jpg。此增量未重跑全套或長時效能，iPhone 待驗。僅 goal2。

## 2026-12-30 · 0.2.6 · goal2 自 5851f83 接續
- 迅猛龍、恐爪龍、振元龍完成 34 骨有羽馳龍母版、三階資產、復育安置、孵化與圖鑑。實景見 docs/dromaeosaurs-g2.jpg。43 種可玩候選，16 組形態母版、13 組多種、129 個 GLB。43 園各 1800 tick，中途重載，批次觀測未發現未換格、缺食飲或無觀賞，詳 docs/park-batch-026.json。正式 0 種，足爪接觸、幼體近景、追逐過程及平台各有待驗。
- 從空地進營運 → 實習手冊。tools/training-touch.mjs 於 Chromium 844×390 不跳課連續完成建園、補料、聘員開園、救援檢疫放歸、配對出生、演練復園。tick 5440，餘額 $653、銷售 $1548、觀賞 262，換園再載入甲槽全狀態一致。過程見 docs/training-g2.jpg。
- 營運 → 園區熱圖。tools/survey-touch.mjs 390×844 依報價 $12 與 $36 修復兩段管線，$2380 至 $2332，轉橫向 844×390 選個體檢查，九層巡查。施工警戒為近期干擾，待補聲音傳播與微氣候。
- 建造 → 禮品店，營運調度。tools/gift-touch.mjs 直橫觸控、交易中讀檔、磨損停業、維修復業。售出 12 張明信片與一件木雕，收入 $205，薪資 $80。tools/drive-touch.mjs 驗證接駁與纜車放行、車窗與定鏡、換艙、行車存讀及降低動態。僅沿線手動控班和速度，尚無自由駕駛及多站路網。
- docs/crowd-026.md 記錄 20 隻動物、200 名遊客的同檔遠景減面及近景修正。軟體繪製 P95 未達標，iPhone、實體 GPU 與本版長時測試待驗。接續跨家族量產、建造、遊客服務與鏡頭。仍屬工程候選，未覆蓋 main 或既有 Pages。原 GDD 未變。
- npm run build、npm test 41 組指令 499 通過，0 失敗或跳過。node tools/lint.mjs 比對 129 份記錄一致，python3 test/factory.py 增量與無效資料檢查通過。era.js SHA256 9be28c7e7e132149eb91a4bfcc1b49dc8e686cd5e6d22e89df2ac1622824c815。Pages 回讀仍為 0.1.117。

## 2026-12-30 · 0.2.7 · goal2 自 3541696 接續
- 營運 → 自訂鏡頭。三個機位只存裝置目前瀏覽器，跨園共用，不修改園區存檔。案例如 docs/bookmarks-g2.jpg。H 全園、T 追蹤、P 暫停、數字 1–3 召回，WASD 平移避開文字輸入。追蹤時須先回全園才能記錄，更新機位可取消。
- npm run build 通過。tools/bookmarks-touch.mjs 在 Chromium WebGL2 844×390 記錄、取消覆寫、追蹤鎖定、重新整理鍵盤召回，390×844 直向觸控召回。目標座標、半徑、角度與視野一致。test/bookmarks.ts 1 項、test/sim.ts 相關焦點及追蹤 2 項通過。
- tools/rig-tree.mjs 將單根、父骨、循環與跨 LOD 檢查接入量產匯出。test/skin.mjs 通過 22 項，另加強其中的批次測試並單獨重跑通過。129 份資產記錄與原清冊一致，43 個示範園重播與 docs/park-batch-026.json 相同。16 組形態母版，13 組量產，43 種候選、0 種正式。未增加物種或重建資產。
- 本輪按影響範圍測試，未作發布回歸、長時效能或 iPhone 實機驗收。維持既有 Pages 與 main。後續持續擴充不同解剖的母版和園區系統。

## 2026-12-30 · 0.2.8 · goal2 自 51cc74b 接續
- 營運 → 繁育與家譜 → 個體 → 選育分析。非血親比較、出生時變異、子代需求。以雙親平均四捨五入後各自變異 ±6，限制 0–100。遊戲數值與亂數由物種、雙親編號及出生時刻決定，查看預估不消耗模擬亂數。
- src/traits.ts、family.ts、world.ts、vet.ts。體重影響成年食量，生育改變雙親孕育秒數，抗病降低患病造成的健康扣減，適應調整高溫額外飲水與寒冷額外食量。原活力仍影響行動耗能。引進與舊版個體只作傳代估值，不改既有個體需求。舊欄位缺省以合成樣本測試。體重尚未驅動個體模型外觀，非真實育種預測。
- tools/breeding-batch.mjs 實際模擬 43 種各一園。11 園拒絕後擴池，43 園均成功傳代並重載，出生後 900 tick 各幼體活動紀錄保有 2–3 次進食，健康 100。test/traits.ts 另驗證非血親引進後的三代赤狐，妊娠中讀檔，空間不足時拒絕再配對。16 組形態、13 組多物種、43 種候選與 0 種正式均未變。
- npm run build 成功，npm test 共 43 組命令、506 項通過，0 失敗、0 跳過。回歸期間另修家譜面板排除血親比較並顯示倍率，重新建置後以 tools/family.mjs 驗證。Chromium WebGL2 390×844 異齒龍取消重配、孵育讀檔、tick 699 孵化，幼體 26 的體重 49、生育 58、抗病 39、適應 71。成年食量 99.6%、病中損失 108.8%、冷熱額外消耗 83.2%。見 docs/traits-g2.jpg 與 docs/breeding-028.json。
- 候選 era.js SHA256 63b0c2667ad8717d33a3445036e800dbfab92bf6f760258fb5c2a728481c5a09。未發佈，未執行本版長時與 iPhone 測試。接續新骨架家族、幼體與高齡外觀、族群管理及其他矩陣缺口。

## 2026-12-30 · 0.2.9 · goal2 自 5b24e50 接續
- 蛇頸龍、海洋龍、絲萊龍共用新 25 骨長頸四鰭母版。三池 15 幀、九個 GLB 匯回、25 現代與 21 史前共 46 種候選、138 個 GLB，17 組形態母版、14 組跨物種，正式 0。docs/plesiosaurs-g2.jpg、docs/QUALITY_GAPS.md。岸草遮鰭、連續轉向、鼻孔換氣、幼體接觸及實機等仍待驗。
- 建造 → 路線施工。避障、折線、寬路、一階坡道、含門矩形圍場、預覽報價、整批撤銷重做。tools/roads-touch.mjs 844×390 從空地建園、引進異齒龍、開園售票 $150、觀景與存讀。尚無橋隧、樓梯。
- 營運 → 兩站觀察課。研究站付費印冊、兩站選題、途中與未完成統計、離園教育評價及保育點。tools/course-touch.mjs 在三棲谷地排 2 → 3 古今對照，拒絕同臺，途中存讀，8 人結業 2 點，停課重開補印。390×844 及 844×390 觸控。沿用觀景臺排隊，手冊自助導覽，尚無隨隊導覽員。
- 營運 → 合約與捐款。園務評鑑、科普調查、救護安置，照護及實際完成條件、捐款預算、帳本、預測、結算與重接。tools/funding-touch.mjs 直橫向觸控簽約、設箱、存讀和查看成果，期間以同版 Node tick 推進，10 人捐 $30、評鑑入帳 $190。以上 Chromium SwiftShader 皆非 iPhone。
- npm run build、npm test 47 組命令 538 項，0 失敗或跳過。node tools/lint.mjs 138 項逐檔相符。docs/park-batch-029.json、docs/breeding-029.json 各 46 園通過，含 13 園先擴池。原 GDD 未改，Pages、main 保留，無付費資源。
- tools/soak-compare.mjs 以 5b24e50 和本版各自讀取既有八景及外環園。兩園各 9000 tick，每 300 tick 完整比對與新版重載，60 次結果一致。docs/soak-029.json 中外環在不手動補料時存在既有飢餓與卡位，末段 8 隻健康歸零。八景園最低 100。須優先處理窄口互讓和補給診斷。另以 era.js 655b18d00bdb1cb91335a9409ba02de3ce890b8de6b9e4efebe53bf85ef57686 執行開放日 15 分鐘軟體渲染，結果另記。
- python3 test/factory.py 初次在共用 cavity.py 變更的期望清單漏列三種四鰭海爬類，補正預期後完整快取與拒絕測試通過。

## 0.2.10 · 2026-12-30
- 從 goal2 9450d96 接續。GDD 保持原 SHA。新增三種滄龍類，存檔選示範園或從科研復育。49 種候選、18 組形態母版、15 組跨種、0 正式。見 docs/FACTORY.md、docs/QUALITY_GAPS.md 與 QUALITY.md。
- 營運 → 補給排程 → 巡迴補給 → 返回營運 → 補給通道檢查。src/circuit.ts、src/accessPlan.ts 以可達性及動物卡位分別診斷。重現指令、四組比較與 0.2.9 長測見 docs/outer-ring-0210.md。npm run build、npm test、node tools/batch-park.mjs、node tools/breeding-batch.mjs 通過。
- 續推 Goal 2。依覆蓋缺口擴充其餘解剖家族，同步推進檢疫診療、專業員工和分區、遷園、交通及災害等矩陣缺口。保留原分支、存檔、正式品質、手機與長測要求。未驗真機，尚未進入 Goal 3。公開站維持 0.1.117。

## 0.2.11 · 2026-12-30
- goal2 從 1e03157 接續。52 種可玩候選、19 組形態、16 組已跨種、0 正式。新增小型齒鯨、原地休養、檢疫熱圖、交接後保育追蹤、員工技能、沙盒開關與回程備份。操作入口見 README，驗收見 QUALITY 末尾。
- npm run build、npm test（590 項）、python3 test/factory.py、node tools/batch-park.mjs、node tools/breeding-batch.mjs、tools/soak-compare.mjs 已驗。觸控重現用 tools/{ward,monitor,training-staff,sandbox}-touch.mjs 及 CETACEAN=1 node tools/reef.mjs。60 秒見 docs/festival-0211.json。軟體渲染遠低於手機目標，未驗真機。
- 接續 Goal 2，約 26 組目標尚差約 7 組，優先陸生體型和跨種能力。依 QUALITY 補園內動物遷園、生命終點與歷史、員工職類、運輸、建築和災害。不可更動原 GDD、main 或直接發布候選。公開站仍為 0.1.117。

## 0.2.12 · 2026-12-30
- 從 goal2 69dda0e 接續。55 候選、20 母版、17 跨種、正式 0。主分支、GDD 和 Pages 0.1.117 保留。新入口見 README 前四項，逐項驗收見 QUALITY 末段。
- src/relocate.ts 和 passport.ts 管理家系轉移。維持親代完整與遷出紀錄，不可將接收園新 ID 當成原始遺傳種子。新園自動建區只用空地，檢查獸醫路徑及成年空間。node tools/migration-batch.mjs 覆蓋全物種。
- 下輪延伸未涵蓋骨架、家譜歷史、員工分區及交通，持續驗收動態接觸與典型、重載場景。勿以批次結果抵銷逐種正式驗收或真機缺口。

## 0.2.13 · 2026-12-30
- 從 goal2 7389e9d 接續，未發布。58 候選、174 GLB、21 母版、18 組跨種，正式 0。各物種實測與視覺缺口見 docs/COVERAGE.md 和 docs/QUALITY_GAPS.md。說明與入口見 README 前四項。GDD、main 與 Pages 0.1.117 保留。
- src/lifetime.ts 的生命史預設關閉，開啟後作用於單園。已故個體不參與活體模擬，家譜、遺傳和護照仍須解析紀念紀錄。涉及已故親屬的連通家系暫限本園，後續需加入跨園祖先引用以及往返時的去重和校驗，再解除限制。黑鳶長期照護仍有健康損失。
- 員工道保留公共交叉格，雨水排水只選步道。後續擴展工作分區、跨區排水和環境。A 軌優先補尚未涵蓋的陸生、史前不同體態，執行 docs/FACTORY.md 末段檢查。個別正式審查與效能證據仍待補。
- npm test、npm run build、node tools/estate.mjs、node tools/lifetime-batch.mjs。另見 QUALITY 最後一節的舊園比對、繁育、遷園及觸控驗收。切勿以模擬時鐘推定實際 FPS。

## 0.2.14 · 2026-12-30
- goal2 基準 edfa1a9。未併 main 或更新 Pages。61 候選、183 GLB、22 母版、19 跨種、0 正式。README 首五項為入口。劍龍類的尾刺與欄杆側視投影重合，仍要多角度驗淨空及幼體動態。下批優先補缺少的體態與動作，不按骨樹名稱重複計數。
- 已解開含已故親屬的跨園限制。src/relocate.ts 重編當地編號，src/passport.ts 核對死亡來源。原園時間與轉入園時間不可混算。src/workzones.ts 只限制自動派工。src/docent.ts 以遊客實際聽完結算。src/lessonSite.ts 引導雙狐園，已有動物時禁止整套續建。
- npm test、npm run build、python3 test/factory.py、node tools/team-shift.mjs。其他證據見 QUALITY 末節。後續擴展同職多人協作、服務場館與自由建築，保留舊檔及跨園護照，持續檢查大型園低幀與自動補給。iPhone 未驗。

## 0.2.15 · 2026-12-30
- 從 goal2 c6341f1 接續，未更新公開站。64 候選、192 GLB、23 母版、20 跨種、0 正式。請看 docs/COVERAGE.md 的實際形態對照，原訂 26 組尚缺蹠行熊、長鼻象、靈長、蜥腳、鴨嘴龍、甲龍。另有 3 組擴充。追加母版時在 tools/family-plan.mjs 歸類，保留原規劃與新增形態的區別。羚羊轉向、遮擋、幼體動態需補實景。
- 噪音圖層未啟用時只讀。src/crowdNoise.ts 以每秒人聲調整壓力，近 60 秒每次只計一筆同地聲源，壓力高才影響自主巡遊。不要用觀景臺單格推論全棲地。招客與開放日互斥，前期招客尚有人未離園時不能開下一期。模組茶屋舊碼保留，新增驛站與禮品店。搜尋僅作用於選單，不寫入世界。
- 重現用 npm test、npm run build、python3 test/factory.py、npm run test:parks。tools/noise-load.mjs 量測無渲染的模擬負荷。觸控腳本見 QUALITY.md 末段。下一輪交錯推進未涵蓋體態、動物社會行為、長期營運與員工職業，保留舊檔與 main。iPhone 與人工美術仍需獨立驗收。

## 0.2.16 · 2026-12-30
- 基準 goal2 9e2b1cb，未發布。67 候選、201 GLB、24 形態母版、21 組跨種、0 正式。路線圖仍缺蹠行熊科、長鼻象類、攀爬靈長類、長頸蜥腳、鴨嘴龍。甲龍類寬體與長尾槌、動作連續性及幼體見 docs/QUALITY_GAPS.md。
- README 前五項為新入口。src/riverPark.ts 將空地建園、雙岸棧橋、補給班表、同伴與噪音串成實例。src/bonds.ts 只在滿一秒互動時增加交情。共同遷園轉換編號和時間差，留在別園及已故親屬不作活體同伴。兩端同時遷移時，接收園預設保留記錄而不開啟模擬。既有班表和舊檔不自動啟用新規則。
- npm test、npm run build、python3 test/factory.py、npm run test:parks。更新操作證據與限制見 QUALITY 末段。下一輪補原計畫體態及尚缺玩法，如物種社群階序、場館、更多交通路網與救援。優先保留原 GDD、三階素材與玩家存檔，效能及人工美術需獨立驗證。

## 0.2.17 · 2026-12-30
- 從 goal2 97c7027 接續。70 候選（37 現代、33 史前）、210 GLB，25 母版、22 跨種、原計畫 22/26，0 正式。尚缺蹠行熊科、長鼻象類、攀爬靈長類、長頸蜥腳。保留 GDD、main、公開版 0.1.117。
- 存檔 → 三種鴨嘴龍園。見 docs/FACTORY.md，注意 3 m 格距與長喙。建造 → 雙岸羚谷含管理方案 → 雙岸擴建 → 開園。營運可單獨建繫留坪與改建旅宿。src/riverLodge.ts 一次報價、撤銷和重做，test/riverLodge.ts 驗多次檢修及跨夜存讀。
- npm test、npm run build、node tools/lint.mjs、python3 test/factory.py、npm run test:parks。實景與分項結果見 QUALITY.md。用 tools/device-parks.mjs 可重新封裝兩份量測存檔，待測條件見 docs/DEVICE.md。無 iPhone 證據。持續推進剩餘家族及營運系統，分批處理動物階序、設施和交通網絡，獨立追蹤正式美術、線上交換與硬體效能缺口。

## 0.2.18 · 2026-12-30
- 基準 goal2 ade48a7。73 候選、219 GLB、26 形態母版（原計畫 23/26，加三組擴充）、23 跨種、0 正式。仍缺長鼻象類、攀爬靈長類、長頸蜥腳。熊科造型與實景見 docs/FACTORY.md、docs/QUALITY_GAPS.md。單品強制驗證可用 python3 tools/factory.py --species 棕熊 --force --check，發生寫入中斷先核對 .factory-recovery。
- 存檔 → 亞洲黑熊園有側臺，混齡養成的供應回歸已修。建造 → 雙岸羚谷 → 群居方案，開園後營運 → 動物清單 → 同伴關係。帶隊與觀察只影響已啟用園區，離群距離由通行格計算。觀察進度保存在 society.study。
- 入口雙站與巡迴配送、跨園損益見 docs/entrance-0218.md。按店收入與成本分列，舊期未歸店的交易不回填。不要替玩家自動調價，推車加低價會有現金耗盡風險。完整測試入口 npm test、npm run test:parks、npm run build、node tools/lint.mjs、python3 test/factory.py、python3 test/promotion.py。詳細限制與證據見 QUALITY.md。
- 延續 Goal 2 雙軌，接續剩餘形態、群體行為深度、水上交通及撤離等 GDD 缺口。原 GDD、main、公開站不變。尚未取得實機與正式美術驗收。

## 0.2.19 · 2026-12-30
- goal2 從 fcb334a 接續。76 種候選（現代 41、史前 35）、228 GLB、27 個形態母版、24 跨種，0 正式。長鼻象進入存檔選單。剩餘原計畫以攀爬靈長與長頸蜥腳為主，步態域不同，勿直接套用大型草食獸。
- 由建造 → 雙岸羚谷 → 水岸遊船方案，至營運開園。噪音圖層可選車船纜車聲。營運 → 園區氣象開四季，安全中心 → 事故調查。重現與限制詳 docs/water-0219.md。舊檔不自動啟用機械聲及調查。
- 延續 Goal 2，保留 GDD、main、公開站和舊檔。下一批同時推進剩餘形態與分區避難、動態避讓等功能缺口，持續改善正式美術。保留實機與正式物種審查。批次可選 --resume，參見 docs/FACTORY.md。增量驗證命令見 QUALITY.md。

## 0.2.20 · 2026-12-30
- 基準 goal2 ee4f722。79 種候選（現代 41、史前 38）、237 個 GLB、28 組母版、25 跨種。原定 26 組尚缺攀爬靈長類，另三組為擴充分支。0 種正式合格，不進 Goal 3。
- 存檔 → 三種蜥腳園。製作流程及逐種動作缺口見 docs/FACTORY.md、docs/QUALITY_GAPS.md。不要把自動骨架合約通過當成動物正式驗收。
- 建造 → 雙岸羚谷 → 雙岸安全港，入口倉、分區避難、演練試算、復園和周轉案例見 docs/harbour-0220.md。營運 → 多園區 → 策略年鑑。選擇啟用前不記歷史。舊園不自動加裝設施。
- 後續雙軌接續攀爬與垂直活動、跨域圍護、醫療或工作調度等未閉環項目。現有正式站保留 0.1.117，未動 main。實機流程見 docs/DEVICE.md。驗證詳 QUALITY.md。

## 0.2.21 · 2026-12-30
- 基準 fc9a423，僅接續 goal2。三種獼猴加入後，原規劃 26 組均有候選，另 3 組擴充，總計 29 母版、26 組跨種、82 種候選、246 GLB、0 正式。數量與審查分開。完整 GDD 未改，不進 Goal 3。
- 存檔 → 臺灣獼猴園／日本獼猴園／獅尾獼猴園，營運 → 動物清單 → 引導下架。建造或照護 → 樹棲攀爬架 → 預覽觀景線。營運 → 獸醫巡診 → 定期巡檢。跨園自動接收區為獼猴加建攀爬架，舊園不自動加蓋。
- 入口與九組實測看 docs/canopy-0221.md、QUALITY.md。驗證用 node test/climb.ts、node tools/climb-study.mjs、node test/rounds.ts、node tools/coverage.mjs。技術缺口看 docs/QUALITY_GAPS.md。保留舊外環供應壓力負例。公開站仍為 0.1.117。
- 下輪可接續跨架連通、跨域圍護與逃逸、獨立醫療設施或多職員調度。A 軌優先逐家族動態與個體差異、覆蓋未驗動作，不能以數量宣布合格。實機程序見 docs/DEVICE.md，尚無 iPhone 證據。

## 2026-12-30 · 0.2.22 · goal2
- 接續 210a1f8。84 種候選、0 種正式、29 組母版、26 組共用。獵豹與雪豹的近中遠模型已加入。製作依據見 docs/FACTORY.md，缺口見 docs/QUALITY_GAPS.md。
- 存檔 → 空地新園 → 建造 → 樹冠猴園。自建路線從「樹棲攀爬架 → 樹冠棧道」開始。src/grove.ts、treetop.ts、climb.ts 共同處理建造、預約、跨架及召回。驗證與限制見 docs/grove-0222.md。營運 → 獸醫巡診 → 園區診療站，src/clinic.ts 以實際抵站完成領藥為扣款時點。
- 回歸用 node test/grove.ts、node test/treetop.ts、node test/clinic.ts、node test/felidShape.ts 和 npm run test:parks。npm run build 之後以 node tools/verify-static.mjs 核對產物。Pages 保留 0.1.117，勿將本機子路徑通過記為上線。
- 下一輪優先跨域圍護與逃逸救援、主動防災、肉食動物追逐與混養風險。延續逐種動作、坡面與幼體接觸驗收。舊外環壓力負例不可刪除。iPhone 實機未驗，程序見 docs/DEVICE.md。保持原 GDD、舊檔與 main。

## 2026-12-30 · 0.2.23 · goal2
- 基準 39031fd。84 種可玩候選、29 組母版、26 組跨種使用、252 份模型、0 種正式驗收。本輪沿用現有成品，更新追逐、棲地隔離及救援。詳見 docs/boundary-0223.md。
- 空地新園 → 營運 → 混養管理 → 雙區演練園。src/partition.ts 透過正常 edit 施工並使用完整園區快照撤銷。src/mixing.ts、flight.ts 與 view.ts 共用追逐狀態及速度。避免把大貓調校套回所有獵物，會改變棕熊與鹿相遇的時點。
- 黑鳶園 → 營運 → 安全中心 → 聘請保全 → 封園演練。src/safety.ts 以既有六階段進度控制跨門，src/archive.ts 僅在事故目標的核准路線上接受門與步道。飛行動物已在普通飛行途中時要等落地。不要放寬一般存檔的棲地限制。
- 驗證用 node test/partition.ts、node test/safety.ts、node test/bears.ts、node tools/boundary-study.mjs。npm run build 後設定 URL 執行 tools/air-rescue-touch.mjs 與 tools/boundary-touch.mjs。完整 GDD 不變。未改 main 或部署。舊壓力園的供應負例仍保留。
- 後續優先水生圍護與水閘救援、一般圍牆維護、大貓完整疾跑動作。尚缺 iPhone 真機及正式物種驗收，細項見 QUALITY.md 與 docs/QUALITY_GAPS.md。

## 2026-12-30 · 0.2.24 · goal2
- 基準 54593f1。存檔 → 錦鯉池 → 營運 → 安全中心 → 聘請保全 → 水閘救援站。施工併入 BuildHistory。恢復時間關閉試算。每園一站，水生個體只能在事件指定的兩段路線跨越。舊檔可無 watch.sluice。
- src/sluice.ts 用正常 edit 試算整站與通路。src/safety.ts 接續救援，保全在岸上，換氣使用既有週期。src/sluiceView.ts 與 view.ts 處理升降、近拍及跳幀朝向。不得把緩衝池接回一般棲地路線。
- node test/sluice.ts、node tools/sluice-study.mjs，建置後以 URL 指向靜態站執行 node tools/sluice-touch.mjs。結果見 docs/sluice-0224.md。未發布，main 和 GDD 不變。後續驗大型動物轉身和淨空，續做一般牆體維修、大貓疾跑及壓力園補給。仍缺 iPhone 與正式美術驗收。

## 2026-12-30 · 0.2.25 · goal2
- 基準 b4ff3be。營運 → 補給通道檢查 → 比較補給方案。src/supplyStudy.ts 產生可付費的草案並用副本逐刻投影。src/forecast.worker.js 也服務票價及封園演練。src/supplyStudyPanel.ts 在確認時重新核對快照與報價，src/main.ts 負責整筆施工歷史。
- 參見 docs/supply-study-0225.md 和 test/supplyStudy.ts。外環園的解法是選擇租車及卸貨門。原未改建負例刻意保留，避免擅自開門、扣款或改存檔。長測仍須區分已採用與未採用的存檔。
- 84 種候選、0 正式。後續處理大貓追逐的疾跑步態、一般牆體損壞、同職多人合作與裝置實測。沒有改動 GDD、main 或正式站。

## 2026-12-30 · 0.2.26 · goal2
接續 ceebebe。混養雙區演練園新增追逐預警暫停與快速分流，舊園預設關閉。五種大貓依行走距離播放四拍奔跑，原有追逐判定保留。見 [重現指令](docs/gallop-0226.md)。108 個測試檔通過，最後面板調整另驗兩檔、觸控、型別與建置。84 候選、29 母版、26 跨種、252 GLB、0 正式。續驗其餘四種實景及轉向，推進一般圍欄損壞與維修調度。iPhone 未測，Pages 仍為 0.1.117。

## 2026-12-30 · 0.2.27 · goal2
接續 e13c2cf。新增可選 personnel.fences，逐段計時、雨天與鄰近動物加速磨損，沿用維護員工單與保全風險。示範園 → 營運 → 員工管理 → 圍欄巡檢。[指令、實測與四種大貓影片](docs/fence-0227.md)。15 檔通過，追加雨天案例後人事 9 案通過，建置與觸控已驗。下一步仍需一般圍欄直接破口的安全通行及撤離、同職多人分工和幼體坡道驗收。84 候選、0 正式，保留 main 和 Pages，不宣稱 iPhone 實測。

## 2026-12-30 · 0.2.28 · goal2
接續 05487e4。示範園 (7,5) 受損圍欄可觸發封園、雙向跨欄、保全修補、復園與防水調查。[操作、驗證與指令](docs/breach-0228.md)。22 個相關測試檔通過，建置、靜態產物、觸控與 84 園批次已驗。84 候選、0 正式，未發布。續作同職多人分工、不同體型破口淨空與靜態場景切換幀時間。未驗 iPhone，保留 main、舊檔及原 GDD。

## 2026-12-30 · 0.2.29 · goal2
接續 2df7c62。營運 → 員工管理 → 增聘維護乙。共用工作區及零件，個人排班、計薪與培訓分開。主維護員沿用 -7，乙使用 -15，舊檔不自動增聘。調整圍欄破口內緣。[指令與數據](docs/tandem-0229.md)。23 檔通過，已驗舊版出勤中存檔、雙人觸控及 4 種近景。續查翼展與建物淨空、其他職別多人調度及個別工作區。保護 GDD 與 main，84 候選、0 正式，iPhone 與發布前全庫回歸待驗，未部署。

## 2026-12-30 · 0.2.30 · goal2
基準 e87b4b3。[操作與重現](docs/zones-0230.md)。維護乙可獨立劃區，舊檔預設跟隨甲。保留在途工單及零件預留。22 個相關測試檔、建置、靜態檢查、觸控模擬通過。六種飛行抽樣未見頂點進入茶屋或觀景臺組件。84 候選、29 母版、26 跨物種家族、0 正式。接續多站巡檢與跨家族動作驗收，保留原 GDD 與實機驗收要求。未發布。

## 2026-12-30 · 0.2.31 · goal2
基準 15eeed8。[連站檢修與破口回欄](docs/paired-0231.md)。甲乙各自選擇連站，備料直到轉成工單或抵達入口才解除預留。原檔預設單站。長體型直線退回，短體型提前轉身。22 個相關測試檔、建置、靜態檢查、手機觸控模擬與八種動物破口抽樣通過。續驗隔離點鄰近茶屋與足底接觸、其他職別派工。84 候選、29 母版、26 跨物種家族、0 正式。未測 iPhone，未發布。

## 2026-12-30 · 0.2.32 · goal2
基準 cf0793e。[自訂挑戰](docs/challenge-0232.md) 存檔 → 園區與情境交換。挑戰模式 stage 0 可有 custom 欄位，計時一律經 deadline，重試保留目標與最佳分。14 個相關測試檔、建置、觸控、靜態檢查通過。三種近景轉身樣本均未進入茶屋與觀景臺組件。84 候選、29 母版、26 跨物種家族、0 正式。接續獸醫診療設施與跨家族照護動作。未部署或測 iPhone，保護 GDD、舊檔與 main。

## 2026-12-30 · 0.2.33 · goal2
基準 967dac9。[操作與測試](docs/bench-0233.md)。營運 → 獸醫巡診 → 園區診療站加裝整備台。選用 bench、trip.tune 與 priorClinicUses 欄位。修復聘維護員後領藥存檔失敗。20 個相關測試檔、建置、靜態產物、手機觸控及六種診察距離已驗。接續老年動物照護與生命階段外觀。84 候選、29 母版、26 跨物種家族、0 正式。未發布，iPhone 待驗，保留 GDD 和 main。

## 0.2.34 · 2026-12-30 · goal2 基準 7c6578d
[高齡照護與十種灰毛](docs/care-0234.md) 含操作、回歸命令及本機證據。沿用巡檢成功回報與既有年齡來源，舊檔不補猜日期。維持 84 候選、252 GLB、29 母版、26 跨種家族、0 正式。後續按形態擴充年齡特徵，補跨區高齡群體補給與巡檢調度驗收，續推 GDD 未閉環項目。保護 main、gh-pages 和 GDD。未部署，未驗真機。

## 0.2.35 · 2026-12-30 · goal2 基準 b95eecf
[跨區支援與高齡外觀](docs/relief-0235.md) 含入口、命令與證據。獸醫工作區預設維持嚴格分區，玩家可啟用逾期支援。20 種有高齡毛色，維持 84 候選／252 GLB／29 母版／26 跨種家族／0 正式。後續執行多個體到期與補給壓力測試，輪替推進其他 GDD 系統與家族動作驗收。未部署、未驗真機，保留 GDD、main 和 gh-pages。

## 0.2.36 · 2026-12-30 · goal2 基準 7de5263
[連續巡檢與六隻旋角羚](docs/circuit-0236.md) 記錄操作、路線、存讀、18 局比較與資金風險。維持 84 候選、252 GLB、29 母版、26 跨種家族、0 正式。此輪巡檢批次結束，後續優先輪替至 GDD 09 的園內設施、專員行走及史前動物入園實景驗收，沿用 src/institute.ts 和既有任務。保護 GDD、main 與 gh-pages，未部署、未驗真機。

## 0.2.37 · 2026-12-30 · goal2 基準 c7f931d
[園內培育室](docs/hatch-0237.md) 記錄入口、成本、失敗恢復、命令及逐種證據。src/hatch.ts 使用診療站鄰格及既有研究委託，保留入口舊路徑。38 種史前候選分園試跑，未新增物種。維持 84 候選、252 GLB、29 母版、26 跨種家族、0 正式。後續接 GDD 09 原創探索地圖及事件、跨水陸空史前家族動態驗收。保護 GDD、main 和 gh-pages，未部署、未驗真機。

## 2026-12-30 · goal2 0.2.38 · 基準 e7086c0
營運 → 圖鑑與研究 → 史前物種 → 化石探索地圖。src/dig.ts、digPanel.ts、institute.ts 串起三地六事件、耗材與工時決策、待回覆存讀、六筆手記。38 種史前復育入園、兩條觸控路徑、相關 20 檔回歸、建置與靜態檢查通過。詳見 docs/dig-0238.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未發布，未做全量回歸或 iPhone 實測。接續員工調度與水空幼體動作可讀性，保留 GDD、main 和既有存檔。

## 2026-12-30 · goal2 0.2.39 · 基準 9dc7b95
加裝培育室後，營運 → 員工班表 → 排班 · 復育專員。src/hatch.ts、shiftsPanel.ts、fieldPanel.ts 支援候班、改班、到站計時與停班返程，舊檔預設全天。src/view.ts 加入換氣水紋。21 個相關測試檔、建置與靜態檢查通過，基龍觸控模擬入園 tick 537。普通魚龍幼體水紋重測見 docs/shift-0239.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未測 iPhone、未部署。後續補研究站多委託調度與其他水生家族接觸驗證。保留原 GDD、main 和既有存檔。

## 2026-12-30 · goal2 0.2.40 · 基準 c8b8df1
營運 → 圖鑑與研究。研究樹支援候補、重排、暫停派案，進行物種委託時可從其他物種圖鑑預約五件。src/research.ts、institute.ts、federation.ts、world.ts 與兩個面板同步。20 個回歸檔、建置、靜態檢查通過。觸控模擬設施→生態、赤狐放歸→基龍入藏。tools/air-batch.mjs 取樣四家族 12 種成年動物共 60 格，水紋時序通過，絲萊龍等長身物種縮圖水紋較不明顯。詳見 docs/queue-0240.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未部署。接續建造與地形工具、家族近岸及年齡差異，保留原 GDD、main 與存檔。

## 2026-12-30 · goal2 0.2.41 · 基準 c9676fa
地景 → 區域筆刷加入曲線、寬度、調水位、退水與食臺距離；建造 → 路線施工支援多段曲線。src/brush.ts、roads.ts 與兩個面板共用地格曲線與原施工流程。詳見 docs/curve-0241.md。相關 27 個測試檔通過，25 種水生候選三組共 75 園，觸控施工撤銷重做與存讀、建置及靜態檢查通過。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未部署。接續地貌與植被群落、近岸群游。保留 GDD、main 和既有存檔。

## 2026-12-30 · goal2 0.2.42 · 基準 b2aca49
地景 → 區域筆刷 → 群落。src/woodland.ts、brush、brushPanel、view、meadow、world、plots、archive 接入四種林型、保留視線、預覽、藍圖與存讀。docs/woods-0242.md 含命令與截圖。35 個回歸檔、建置與靜態檢查通過。tools/woodland-batch.mjs 84 個單種園全數移動與存讀通過，9 園需縮小範圍。tools/woodland-touch.mjs 橫直向模擬通過。維持 84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未部署。接續近岸群游、林下灌叢與地表混合。保留 GDD、main、既有存檔。

## 2026-12-30 · goal2 0.2.43 · 基準 fb308a2
營運 → 動物清單 → 同伴關係 → 啟用群體帶隊。src/shoaling.ts、world、school、bondPanel 接入三種魚的近岸群游及同池供餐警告。docs/shoal-0243.md 含重現與證據。28 個相關回歸檔通過，另驗 3 項專測、24 個群游對照和 12 個曲池、觸控模擬、建置與靜態檢查。兩端食臺仍會困住中間魚，加設中段食臺可恢復。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全庫回歸、未驗 iPhone、未發布。接續地表混合與林下灌叢、遠景魚體辨識。保護 main、存檔與 GDD。

## 2026-12-30 · goal2 0.2.44 · 基準 17d43c2
地景 → 區域筆刷 → 地表。src/surface.ts、understory、meadow、brush、brushPanel、plots、archive、world 支援四種材質、兩種厚度、恢復原貌與藍圖。30 個相關回歸檔、84 園配對通過。調整苔地條紋後重驗 18 項筆刷、橫直向觸控模擬、建置與靜態檢查，見 docs/surface-0244.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未發布。接續林下灌叢、遠景魚體辨識與動物家族品質。保留 main、GDD 和既有存檔。

## 2026-12-30 · goal2 0.2.45 · 基準 496dd4d
營運 → 動物清單 → 河鱸或黃鱸 → 魚群同框 → 描邊、點編號、同框。src/view.ts、observe、bank、fishTags、main 與頁面樣式調整水下顯色、骨架輪廓及編號觸控避讓。詳見 docs/fish-0245.md。19 檔回歸、18 項 sim 專測、兩種鱸魚觸控與建置靜態檢查通過。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未發布。接續林下灌叢和跨家族視覺驗收。保留 main、原 GDD 與存檔。

## 2026-12-30 · goal2 0.2.46 · 基準 b5d1066
地景 → 區域筆刷 → 灌叢。src/shrubs、shrubMesh、view、brush、brushPanel、crowdNoise、plots、archive、draftPanel、world 支援三種林下植被、噪音預估與分層藍圖。21 項筆刷、34 檔回歸、84 園模擬、橫直向觸控模擬、建置與靜態檢查通過，見 docs/shrub-0246.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未發布。接續跨家族視覺驗收與員工排班。保留 main、原 GDD 和既有存檔。

## 2026-12-30 · goal2 0.2.47 · 基準 43f8288
營運 → 員工班表 → 職種 → 選班 → 啟用士氣制。src/shifts.ts、shiftsPanel.ts 登錄七職團隊士氣、獎金入帳、任務收尾、離勤復工與警報優先，未啟用者保持原規則。9 項班表測試、相關 24 檔回歸、橫直向觸控模擬、建置與靜態檢查通過，詳見 docs/morale-0247.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未部署。接續跨家族幼體動作、逐人替班。保留 main、原 GDD 與既有存檔。

## 2026-12-30 · goal2 0.2.48 · 基準 7c80896
存檔 → 示範園含幼體 → 黑鳶園等六園 → 追蹤。src/flight、wingStroke、view、main 接入幼體滑翔補拍與主拍過渡。六種前後各 80 張、14 項翼龍與幼體測試、27 項相關模擬、建置與靜態檢查通過，見 docs/flight-0248.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未發布。接續員工逐人替班與翼龍背景辨識。保留 main、原 GDD 與存檔。

## 2026-12-30 · goal2 0.2.49 · 基準 0f1a443
營運 → 員工管理 → 排班與工作區。src/personnel、personnelPanel 支援雙人分區替班、復工防重派和代修件數，修正排休後接第二站。9 項雙人檢修測試、22 檔回歸、84 園存讀、橫直向觸控、建置及靜態檢查通過，詳見 docs/backup-0249.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未做全量回歸、未驗 iPhone、未發布。接續翼龍水岸辨識、其他職別調度。保留 main、GDD 和存檔。

## 2026-12-30 · goal2 0.2.50 · 基準 bb5267d
追蹤飛行動物 → 描邊。src/portrait、view、main 調整三種翼龍橫向構圖與六種飛行動物選用描邊。六種前後各 80 筆，17 檔回歸、36 項相關模擬、矛頜翼龍和河鱸橫直向觸控、建置與靜態檢查通過，詳見 docs/framing-0250.md。84 候選、252 GLB、29 母版、26 跨物種家族、正式 0。未全量回歸、未驗 iPhone、未發布。後續推進其他職別調度、跨家族正式驗收，保留 main、GDD 與存檔。

### 2026-12-30 · 0.2.51 · goal2 · 基準 cd601c7
營運 → 員工班表 → 補給員或獸醫選班 → 增聘替班員 $90。返站交接、疲勞、工資、停派與存讀已接通。修正獸醫追魚失去通路及診察進行中遭路程時限取消。84 個單物種園巡診完成由 59 增至 84，均在 473 步內完成巡診及送貨，80 園由替班送達，4 園由原員工完成。見 docs/standby-0251.md 與同版 JSON、截圖。node tools/standby-batch.mjs、相關 35 檔、npm run build、靜態檢查及 tools/shifts-touch.mjs 河鱸觸控存讀通過。尚未全庫回歸、長測、iPhone 實機或發布。維持 84 候選／252 GLB／29 母版／26 跨種家族／0 正式。後續補混養池岸與動物互動驗證、家族實景及正式品質缺口。保護 main、GDD 和既有存檔。

### 2026-12-30 · 0.2.52 · goal2 · 基準 252d61b
存檔 → 雙鱸共棲池，營運 → 混養管理，查看河鱸、黃鱸分群、水域需求及食臺。保留預設分隔，新增完全阻塞時逐格讓路。tools/perch-batch.mjs 兩種密度各六種子，九尾池進食 7 → 9 尾、雙巡診完成 0 → 6 園，仍缺八格水域。相關 30 檔通過，84 園替班結果與上一版一致，建置、靜態檢查、Chromium 觸控存讀通過。詳 docs/perch-0252.md。未跑全庫、長測或 iPhone 實機，未部署。保留 84 候選／252 GLB／29 母版／26 跨種家族／0 正式，無新資產。後續擴展家族實景與動物福利、混養育幼及環境風險。保護 GDD、main 與舊存檔。

### 2026-12-30 · 0.2.53 · goal2 · 基準 9d7e368
營運 → 動物清單 → 水生個體 → 同池巡查。六尾內優先顯示健康與飢餓警示，點編號可到獸醫頁預約，治療後返回巡查。保留同種魚群鏡頭。25 種選取、18 個相關測試檔、17 項模擬案例、建置與靜態檢查通過。Chromium 觸控含 4 號取消重約及 6 號健康恢復，見 docs/pond-0253.md、tools/pond-review.mjs。未跑完整發布回歸、長測或 iPhone，未部署。84 候選／252 GLB／29 母版／26 跨種家族／0 正式，沿用既有素材。下一輪補其他家族的動態與行為缺口，保護 main、GDD 及舊存檔。

### 2026-12-30 · 0.2.54 · goal2 · 基準 0a9e544
營運 → 園區氣象 → 啟用四季循環，動物清單選個體。梅花鹿、白尾鹿與印度花鹿依個體週期落角再生，前兩種與北極狐換毛。沿用既有模型、氣候、年齡與護照，未增加存檔欄位或外部資產。18 個相關測試檔通過，四園各 7200 步途中存讀一致，實景取樣 16 張。修正文字後鹿科 11 項、全年與建置重跑通過。工具與資料見 docs/moult-0254.md。未驗逐幀換季、全庫回歸、iPhone 或長時效能。未部署。維持 84 候選／252 GLB／29 母版／26 跨種家族／0 正式。後續補鹿科動作與其他家族品質，繼續園區系統，保護 GDD、main 與舊存檔。

### 2026-12-30 · 0.2.55 · goal2 · 基準 c1279db
營運 → 圖鑑與研究 → 保育追蹤，初期追蹤成功後可付費登記年度觀察。每園一案，十二日三區的移動、食源、體力、體況、天候、水電、派遣與研究支出連動。舊存檔選用欄位，年度結算保育點一次。tools/range-batch.mjs 配對 84 案，依預報介入全達標，未介入 11 案達標。26 相關測試檔、建置、靜態檢查與赤狐觸控存讀通過，見 docs/range-0255.md。未驗實機、完整回歸或長時效能，未部署。無新增資產，84 候選／252 GLB／29 母版／26 跨種家族／0 正式。後續補運輸路網與多個體行為。保護 main、GDD、舊存檔及既有年度重算規則。

### 2026-12-30 · 0.2.56 · 基準 96576af
[研究站護送](docs/escort-0256.md) 見 src/transfer.ts、institute.ts、fieldPanel.ts 與 tools/escort-*.mjs。29 個測試檔、84 種批測、赤狐觸控及存讀、建置與靜態檢查通過。保留即時入園和舊檔。84 候選、252 GLB、29 母版、26 跨種、0 正式。續做家族動作與分級載具，依 QUALITY 補系統缺口。未跑全套、長測或 iPhone。未發布，未定位專案 Notion。

### 2026-12-30 · 0.2.57 · 基準 bce4e04
[分級護送](docs/vehicles-0257.md) 見 src/escortVehicle.ts、carrierMesh.ts、transfer.ts。新增選用 cargo，缺欄沿用舊提箱時序。23 個相關測試檔、84 種現行與合成舊格式、四園觸控、建置、靜態檢查通過。沿用 84 候選、252 GLB、29 母版、26 跨種、0 正式。後續依 QUALITY 擴充家族動作及追蹤長車避讓。未驗全套、iPhone、長測，未發布。專案 Notion 尚無唯一對應頁。

### 2026-12-30 · 0.2.58 · 基準 52e1190
[象群散熱](docs/ears-0258.md) 見 src/earCooling.ts、earMotion.ts、world.ts 與 view.ts。沿用四季、熱浪、護照與象耳骨架。沒有新存檔欄位。23 個相關測試檔、三園全年與觸控抽幀、建置、靜態檢查通過。84 候選、252 GLB、29 母版、26 跨種、0 正式。飲水接觸與遮擋待集中調整，續依 QUALITY 推進雙軌。未驗全套、iPhone、長測，未發布，專案 Notion 未定位。

### 2026-12-30 · 0.2.59 · 基準 e20c0c3
[跨園研究候補](docs/cooperation-0259.md) 由成果協作或研究樹加入，研究樹可暫停和調序。src/research.ts 選用 queueSources 保留來源，src/alliance.ts 於整組存檔核對原研。舊式本地候補不變。30 個相關測試檔及觸控模擬通過，未發布。84 候選、252 GLB、29 母版、26 跨種、0 正式。後續依 QUALITY 推進地圖事件與動物家族。未驗全套、長測、iPhone，專案 Notion 未定位。

### 2026-12-30 · 0.2.60 · 基準 6c9fe84
[岩層試掘](docs/strata-0260.md) 見 src/strata.ts、strataView.ts、dig.ts、digPanel.ts、institute.ts、fieldPanel.ts。選層試掘才保留 row，沿用原抽樣，勿變更舊案生成順序。三地九條線索、38 種四分支批測、30 個相關測試檔及觸控模擬通過。84 候選、252 GLB、29 母版、26 跨種、0 正式。續按 QUALITY 與逐種品質缺口推進。未驗全套、長測、iPhone，未發布，Notion 專案頁未定位。

### 2026-12-30 · 0.2.61 · goal2 · 基準 0bd76d7

- 在「存檔」選金斑鰩池或藍眼斑鰩池，再點「追蹤」。鰩科五種沿用 43 骨母版。新增六個 GLB，總計 86 種候選（現代 48、史前 38）、258 個 GLB、29 組母版、26 組跨物種、正式 0。
- 工廠重建同族後既有成品未變。node test/skates.ts 16 項、86 種建園、繁育、遷園、護送、野外追蹤及 tools/estate.mjs 歷史園區對照通過。見 docs/skates-0261.md、docs/COVERAGE.md。建置與靜態產物驗證通過。
- iPhone、長時幀率、腹口攝食接觸及幼體解剖待驗。後續交錯補足 GDD 經營及動物品質缺口。保留 GDD、main、gh-pages，未部署。
- node --test --test-concurrency=3 test/*.ts test/skin.mjs 共 112 個測試檔通過，失敗和跳過均為 0。觸控模擬兩池八幀見 docs/skates-0261.jpg。

### 2026-12-30 · 0.2.62 · goal2 · 基準 35ae41c

- 營運 → 環境清潔聘員 → 員工管理 → 技能訓練。清潔員初訓後交運兩趟可進階，單站 18 → 14 → 10 tick。src/staffSkill.ts、cleaning.ts、兩面板及 view.ts 同步排班、實務、存讀與作業時間。
- 清潔八項、相關 16 檔、八景園歷史對照、建置、靜態產物和 390 × 844 觸控模擬通過。見 docs/sweep-0262.md。尚待多區清運、其他職業擴充、真機及長測。86 種候選、0 正式。未更新 main 或 Pages。

### 2026-12-30 · 0.2.63 · goal2 · 基準 56685ba

- 營運 → 現場導覽 → 講完本堂再離站。src/docent.ts 與 docentPanel.ts 按隊首及觀賞剩餘時間延時，存讀保留，後排不續延，警報中止。舊園維持準時離站。
- 9 項導覽、17 個相關測試檔、歷史營運、建置、靜態產物與手機尺寸觸控模擬通過。見 docs/last-class-0263.md。教育場館、長期平衡與 iPhone 仍待補。86 種候選、0 正式。未改 main 或 Pages。

### 2026-12-30 · 0.2.64 · goal2 · 基準 de65b2f

- 營運 → 繁育與家譜 → 族群上限。src/population.ts 與 populationPanel.ts 整合配對、引進、護送與家系遷園。依當前活體及計畫計算名額，既有園預設不限。
- 86 種限額與未限額繁育對照、86 種遷園及護送、18 個相關測試檔、建置、靜態檢查、390 × 844 觸控模擬通過。見 docs/population-0264.md。86 種候選、0 正式，幼體解剖與直接餵養、真機長測待驗。未改 main 或 Pages。

### 2026-12-30 · 0.2.65 · goal2 · 基準 090af22

- 營運 → 繁育與家譜 → 啟用母乳照護。src/nursing.ts 依實際進食與母幼社交接觸轉移 15 點營養，每餐一次。家譜與日誌可查及同框。預設關閉。
- 26 種逐園對照、20 個相關測試檔、歷史園區、建置、靜態檢查、赤狐存讀與手機觸控模擬通過。見 docs/nursing-0265.md。母幼同框仍有間距，專屬姿態、口部接觸和真機效能待驗。86 種候選、0 正式。未改 main 或 Pages。

### 2026-12-30 · 0.2.66 · goal2 · 基準 ed40e74

- 營運 → 繁育與家譜 → 啟用母乳照護。赤狐與北極狐在相鄰草地靠近、側身餵養再退開。src/foxCare.ts 共用兩種狐的動作，src/observe.ts 調整母幼同框取景。
- 26 種營養對照、13 個測試檔、3 項鏡頭測試、建置與靜態檢查通過。雙狐觸控配對與 14 幅實景見 docs/fox-care-0266.md。口部貼合、足部滑動、其他家族照護動作及真機驗收待補。86 種候選、0 正式。未改 main 或 Pages。

### 2026-12-30 · 0.2.67 · goal2 · 基準 2e3f1a5

- 營運 → 獸醫巡診 → 預約候診。src/vet.ts 與 vetPanel.ts 共用實際派工判斷，顯示等待原因並可提前單次預約。急診優先，保留進行中診察及休養區撤單來源。
- 14 個相關測試檔、建置、靜態檢查、直橫向觸控模擬通過。存讀後基龍先於楔齒龍完成，正常健檢未消耗藥品。見 docs/queue-0267.md。大型候診名單與 iPhone 真機待驗。86 種候選、0 正式。未改 main 或 Pages。

### 2026-12-30 · 0.2.68 · goal2 · 基準 c567202

- 存檔 → 細吻魚龍池、豪夫魚龍池。19 骨母版擴至五種，只新增六個 GLB。繁育池的細吻魚龍需先營運，花 $320 擴南岸四格。新增比例與眼鼻測試，更新繁育與培育室批次工具。
- 88 種候選（現代 48、史前 40），29 組母版，26 組跨種，264 個 GLB，0 種正式。全物種園區、繁育、遷園、40 種史前培育室、15 個相關測試檔、建置、靜態檢查及兩池觸控取樣通過。詳見 docs/ichthyosaurs-0268.md。吻端遮擋、幼體動態與 iPhone 真機待驗。未改 main 或 Pages。

### 2026-12-30 · 0.2.69 · goal2 · 基準 b740032

- 營運 → 繁育與家譜 → 水生個體 → 試算擴池。src/pondPlan.ts 選址、標記、確認、整批撤銷。更正上一版細吻魚龍繁育池南岸方案會阻斷 J8 的問題，改用 J6、K6、J7、K7，已施工舊園不自動改地形。
- 88 種繁育、40 種史前培育室、25 座擴建園區的 50 次獨立配送、21 個相關測試檔、建置、靜態檢查及手機尺寸觸控配對存讀通過。見 docs/pond-0269.md。88 種候選、0 正式。複雜岸線及真機待驗，未改 main 或 Pages。

### 2026-12-30 · 0.2.70 · goal2 · 基準 c8f8aa2

- src/main.ts、accessPlan.ts、shoreRepair.ts。逐格施工如阻斷配送先暫停，可取消、同時加門或接受斷路。營運 → 補給通道檢查可修復舊園。細吻魚龍 J5 加門 $45，虹鱒等池的 J8 四面環水時移一格水域恢復岸路 $90。
- 依 0.2.68 的 25 座擴池配置回放，7 座新增斷路均能警示、修復並實際送貨。20 個相關測試檔、建置、靜態檢查及直橫向觸控模擬通過。見 docs/access-0270.md。多格岸路重建及真機效能待驗。88 種候選、0 正式。未改 main 或 Pages。

### 2026-12-30 · 0.2.71 · goal2 · 基準 4a499a8

- tools/rig-urls.mjs、vite.config.js、src/view.ts 接通 264 個 GLB 的獨立版本。清單不符會阻止建置。未改模型、授權或存檔。
- 23 項模型測試、3 項模擬測試、建置與靜態檢查通過。Chromium 子目錄重開灣鱷園時模型請求由 1 降為 0，另驗過動畫異常、404、重試、切園及八景園。見 docs/rig-cache-0271.md。後續換版需再核對線上快取、真機與完整回歸。88 種候選、0 正式。未改 main 或 Pages。

### 2026-12-30 · 0.2.72 · goal2 · 基準 8469a9f

- 營運 → 繁育與家譜 → 個體 → 選育分析。src/traits.ts、growth.ts、view.ts 依既有出生體重表現同齡相對體長，並調整步幅和接觸。家譜可比較非血親配對的子代範圍。既有帶性狀的後代會反映體長差異，缺值維持原尺寸。未改存檔、模型、授權或需求數值。
- 一般細吻魚龍池需擴 5 格，繁育池需擴 4 格。原測試假定只有 1 格而失敗，改為依物種核算。一般池湊足 $400 就擴建，長期會斷糧。試算擴池新增補給成本、批發入口及直向預覽調整。先建入口倉再營運至可負擔，幼體成年時四隻健康均為 100，期間仍有赤字。見 docs/stature-0272.md。
- node test/sim.ts 最終 300 項通過，另有 11 個相關測試檔、88 種繁育批次、建置與靜態檢查通過。候選 88 種、正式 0 種。逐種接觸、長期經濟平衡、完整發布回歸與真機待驗。未改 main 或 Pages。

### 2026-12-30 · 0.2.73 · goal2 · 基準 e139d5b

- 營運 → 繁育與家譜 → 選成體 → 與對象試算至成年。src/rearing.ts、rearingPanel.ts 和 forecast.worker.js 以副本推演雙親與子代。顯示最低健康、飢餓、餘額和首次健康下降的動作與存糧。可比較增設食臺、確認施工、再配對。未改存檔、AI、資產或授權。
- 88 園均推演到成年，9 園曾健康下降。4 園另設 G11 食臺後最低健康為 100。黑鳶飲水動線、三種史前動物空間與細吻魚龍預算仍需照護。試驗性提早避讓造成印度花鹿退化而撤回。見 docs/rearing-0273.md。
- 9 個相關測試檔、建置及靜態檢查通過。88 種候選、0 正式。大型園區試算效能與真機待驗，未改 main 或 Pages。

### 2026-12-30 · 0.2.74 · goal2 · 基準 c89190c

- 營運 → 繁育與家譜 → 試算至成年 → 比較移設食臺。src/rearing.ts、rearingPanel.ts、main.ts。當活動空間剛好足夠時比較移設，排除透支及使用中方案，玩家確認後拆建共 $100，原臺餘糧不移轉。未修改原始 GDD、動物 AI、存檔或資產。
- 甲龍 E9、釘狀龍及祖魯龍 I6 分別移到 H11。三園實際配送、撤銷重做、存讀與繁育至成年均通過，親子最低健康 100。9 個相關測試檔、建置、靜態檢查與甲龍園手機尺寸觸控模擬通過。見 docs/tray-trial-0274.md。黑鳶飲水、細吻魚龍收支及真機效能待驗。88 候選、0 正式，未改 main 或 Pages。

### 2026-12-30 · 0.2.75 · goal2 · 基準 23592ec

黑鳶園 → 營運 → 繁育與家譜 → 試算至成年 → 比較增設飲水池。rearing、forecast.worker、rearingPanel 與 main 串接額外岸位、工費及另行配對。六種飛行動物 18 組對照中 3 組採納新池，親子最低健康均回到 100。9 個測試檔、建置、靜態驗證及 390×844 觸控存讀通過。詳見 docs/flock-0275.md。哈斯特鷹延後 30 秒的健康下降仍待查。保留 GDD 與 main，Pages 仍為 0.1.117。88 候選、正式 0，後續擴充家族及批次驗收，完整回歸與 iPhone 實測待辦。

### 2026-12-30 · 0.2.76 · goal2 · 基準 d41c3b3

存檔 → 小鎖龍池、始蛇頸龍池 → 追蹤。四鰭蛇頸龍母版擴至五種，新增六檔，含圖鑑、復育、檢疫、繁殖、親子及遷園。小鎖龍一般園先擴池一格。初始定價使示範園少一隻，已調整新種價格並加上兩種園型引進、聘僱與餘額檢查。90 種可玩候選（48 現代、42 史前），29 組母版、26 跨種、270 GLB、正式 0。建置、13 個測試檔、園區、繁育、遷園、42 種復育與實景取樣見 docs/paddles-0276.md。GDD、main 和 Pages 保留，未發布。後續批次處理水下辨識度、幼體接觸與連續動態，交錯推進經營缺口。完整回歸與 iPhone 效能待驗。

### 2026-12-30 · 0.2.77 · goal2 · 基準 ce33cc8

營運 → 獸醫巡診 → 病歷 → 預約複診。獸醫治療滿 30 秒後派工，回診正常不扣藥。src/vet.ts、vetPanel、lifetime、relocate 接入複診、取消、併診、存讀、離世與遷園。17 項獸醫測試、12 檔相關回歸、建置、靜態檢查及手機尺寸觸控通過。返程整備拒絕與回站正確扣款見 docs/follow-0277.md。90 種候選，正式 0。保留原 GDD、main 和線上版。後續補醫療建築與臨終照護，完整回歸及實機待驗。

### 2026-12-30 · 0.2.78 · goal2 · 基準 f954a46

營運 → 繁育與家譜 → 生命紀念簿 → 急診試算。src/triage、forecast.worker 接入獸醫排程，world 與 vet 改善病危水生會診。90 園每園兩隻病危，及時治療 144 → 169。餘 11 隻從原快照另驗手動治療，其中三隻先以既有貸款補足。15 項生命測試、18 個回歸檔、建置、靜態核對、觸控與存讀見 docs/triage-0278.md。巴西龜及部分鰩類仍需手動介入。90 種候選、正式 0，保留 GDD、main 與 Pages。待驗完整回歸及 iPhone，下一輪交錯推進其他園區系統。

### 2026-12-30 · 0.2.79 · goal2 · 基準 5c6b3f6

營運 → 餐飲與衛生站（原公共衛生站）→ 開放分組入園 → 選址建鮮果攤。src/amenities、amenityPanel、amenityView、finishes 與 view 串接飢餓、取餐、分店帳務、清潔補給與現場。src/touch.ts 修正地圖選址後誤點新按鈕。8 項設施測試、16 個相關回歸檔、六組定價與容量試驗、建置、靜態驗證、橫直向觸控和手勢回歸見 docs/fruit-0279.md。攤位沿用公共服務人員，獨立售貨員待做。90 種候選、正式 0，原 GDD、main 和 Pages 保留。完整發布回歸和 iPhone 實機待驗。

### 2026-12-30 · 0.2.80 · goal2 · 基準 077ea62

營運 → 餐飲與衛生站 → 鮮果攤 → 聘果攤員。src/vendor、shifts、amenities、world、view 接入到場服務、跨攤改派、排休、警報返程、計薪與存讀。自助 2 秒，到攤後 1.4 秒。示範園六組對照未增加銷量，建議依客流排班。12 項設施、13 項班表、18 個相關回歸檔、建置、靜態核對與橫直向觸控見 docs/vendor-0280.md。90 種候選，正式 0。保留原 GDD、main 與 Pages。後續推進動物家族實景驗收、高客流調度。完整回歸及 iPhone 待驗。

### 2026-12-30 · 0.2.81 · goal2 · 基準 c9d9471

存檔 → 哈斯特鷹園或矛頜翼龍園 → 開園 30 秒後暫停 → 營運 → 繁育與家譜 → 雌 1 → 與雄 2 試算至成年。src/world 調整飛行伴侶落地等待。src/rearing 和 rearingPanel 修正同一步進食或飲水清零掩蓋警示、進度回報影響搜尋上限與食臺方案中途透支。六種飛行動物 30 組都在試算內出生，22 組原配置全程健康 100，另八組分別施工後達 100。10 項育幼測試、16 個回歸檔、背景程式一致性、建置、靜態檢查、觸控及兩園同框見 docs/pairs-0281.md。90 種候選、正式 0，GDD、main 與 Pages 保留。後續檢查小型翼龍雙隻取景、連續飛行與親子接觸。完整回歸、iPhone 與 Notion 同步待辦。

### 2026-12-30 · 0.2.82 · goal2 · 基準 f2ad74b

營運 → 動物清單 → 哈斯特鷹 1 → 雙隻同框。src/flight、view、main 共用最後一格社交步行規則，encounters 排除飛行中的接觸，讓已停穩且不需育幼的成年個體短暫停留，archive 核對舊檔並解除失效的即時互動。兩版各 41622 步，空中誤記由 10 次降到 0。30 組繁育出生與成年時間保留，8 組施工、4 份舊檔、13 項育幼測試、相關回歸、觸控及步態證據見 docs/flight-contact-0282.md。沿用原骨架、步態與授權，90 候選、正式 0。原 GDD、main、Pages 保留。後續驗收翼龍近景、目光及身體朝向與其他家族接觸。發布回歸、iPhone 及 Notion 同步待辦。

### 2026-12-30 · 0.2.83 · goal2 · 基準 419df14

營運 → 餐飲與衛生站 → 建兩座鮮果攤 → 聘果攤員 → 自動巡攤。src/vendorRoute、world、vendor 依預訂及步程跨攤調派，amenities、amenityPanel 分攤記錄實際協助。三種布局九局對照，巡攤在兩組提高協助人次，三組成交不變。16 項服務測試、18 檔相關回歸、建置、靜態核對、橫直觸控與重載見 docs/vendor-circuit-0283.md。未新增素材，90 候選、正式 0，GDD、main、Pages 保留。後續接續翼龍近景、其他家族互動及跨職種派工。發布回歸、iPhone 與 Notion 同步待辦。

### 2026-12-30 · 0.2.84 · goal2 · 基準 29393b6

營運 → 動物清單 → 選猛禽或翼龍 → 雙隻同框 → 描邊。src/observe、view、main 依翼展與收放翼取景，修正橫轉直角度與白腹海鵰翼尖被介面蓋住。六園 18 張實景、36 個模型外框未越界或與四處操作介面相交。初版 sim 303 項通過，增加垂直留白後相關 14 項、建置、靜態核對通過。觸控與前後差異見 docs/pair-frame-0284.md。未改美術資產、權利、存檔與 GDD。90 候選、正式 0。後續驗收其他家族的社交接觸與營運調度，連續動作、發布回歸、iPhone、Notion 專案日誌待驗。main、Pages 保留。

### 2026-12-30 · 0.2.85 · goal2 · 基準 178a087

營運 → 環境清潔 → 聘清潔員 → 開啟順路清運。src/cleaning、cleaningPanel、staffSkill 按最短回程和剩餘容量接續收運，逐站作業，抵達入口才計費及累計一次實務。六局 36000 步均核對容量及總量，三組髒污時間縮短，三站組步數和支出增加。13 項清潔案例、18 檔相關回歸、建置、靜態檢查及觸控存讀見 docs/cleaning-round-0285.md。未新增素材，90 種候選、正式 0。保留 GDD、main、Pages。後續處理多站赤字、其他職別協作及動物互動。完整發布回歸、iPhone 和 Notion 同步待辦。

### 2026-12-30 · 0.2.86 · goal2 · 基準 309756d

營運 → 帳本與貸款 → 開帳後「十天現金流」。src/cashStudy、cashStudyPanel、forecast.worker、main、financePanel 以副本比較票價、加桶、休店與補給班次，驗算現金及健康，支援採用、撤銷、重做。清潔計畫共用分類桶費用。六局 114 次試算，六個方案各重播十天，每天存讀核帳吻合。分組四站期末由 −$1,189 變 $1,170。未分組三局仍有負收支。11 項財務測試、18 檔相關回歸、觸控、建置及靜態驗證見 docs/cash-study-0286.md。未新增素材，90 種候選、正式 0。GDD、main、Pages 保留。接續檢查未分組長期營運與跨家族互動。大型園、完整發布回歸、iPhone 與 Notion 同步待辦。

### 2026-12-30 · 0.2.87 · goal2 · 基準 597434b

營運 → 繁育與家譜 → 配對 → 觀察配對雙方。src/world、family、familyPanel 改善陸地會合與覓食避讓，共用連續接觸計算。src/vet 修復危重黑鳶落地錯過急診。90 種 × 4 時間，352 組受理，十分鐘內出生或孵化 343 → 351，另 1 組長毛象 490 → 644.1 秒，待追蹤長途避讓。8 組依照護與落地條件拒絕。修正中途山斑馬、巴西龜退化後，22 個相關測試檔、建置、靜態驗證、普氏野馬觸控同框與讀檔通過。見 docs/rendezvous-0287.md。未部署，未測 iPhone，90 候選、正式 0。下一步擴大多個體族群、跨家族美術與營運驗收。

### 2026-12-30 · 0.2.88 · goal2 · 基準 0918fad

營運 → 圖鑑與研究 → 搜尋物種 → 試算成體引進。src/admission、fieldPanel、rosterFilter、main 支援地圖選址、單隻與雙隻試算、子代空間及照護提醒。正式引進才扣款，自動追蹤新個體。90 種逐隻購買對照、12 個相關測試檔、建置與靜態檢查通過。Chromium 觸控驗證赤狐園直橫切換、取消、購買與重載。見 docs/admission-0288.md。當下福利試算未預測後續補給及長期混養。90 候選、0 正式，未改美術素材。未部署，iPhone 待驗。後續驗證多個體取食競爭與跨家族實景。

### 2026-12-30 · 0.2.89 · goal2 · 基準 6e69070

圖鑑 → 試算成體引進 → 比較兩天取食。src/intakeStudy、intakePanel、forecast.worker、main 在副本比較不引進、原選與最多四處另選。可查個體首餐、健康及現金後預覽，確認才扣款。90 園中 61 園可負擔，29 園六天後資金仍不足。25 園換位後最低健康提高，21 園仍有下降，41 園成年預留不足。10 個相關測試檔、建置、靜態檢查及虹鱒觸控改址、存讀通過。見 docs/intake-0289.md。下一步處理空間、食臺和補給共同限制。未部署、未測 iPhone。90 候選、0 正式，資產不變。

### 2026-12-30 · 0.2.90 · goal2 · 基準 94f1efd

圖鑑 → 試算成體引進 → 比較擴池與取食。src/pondPlan、admission、intakeStudy、intakePanel、forecast.worker、main 共用成體空間、四岸試算及一次付款。17 個水域案例有 11 園立即取得 44 個方案，6 園靠正常營運後可重試。虹鱒北岸最低健康從 86.2 提高到 100。10 個相關測試檔、建置、靜態檢查、觸控模擬購買和存讀通過，見 docs/pond-admission-0290.md。仍需既有落腳處，下一步檢查 24 個非水生空間案例及跨家族實景。90 候選、0 正式，素材未變，未部署，iPhone 待驗。

### 2026-12-30 · 0.2.91 · goal2 · 基準 fe746de

圖鑑 → 試算成體引進 → 比較擴欄與取食。src/penPlan、admission、intakeStudy、intakePanel、brushPanel、main 支援外移圍欄、落腳與施工預覽及一次付款。24 園 72 案補足成年面積，其中 17 園需先營運籌款。5 園再改落腳處均提高兩天最低健康，普氏野馬與平原斑馬仍低於 100，後續檢查取食競爭與跨家族實景。14 個測試檔、建置、靜態檢查及普氏野馬觸控模擬存讀通過。指令與限制見 docs/pen-admission-0291.md。90 候選、0 正式，資產不變。未部署，iPhone 待驗。

### 2026-12-30 · 0.2.92 · goal2 · 基準 bd7a986

圖鑑 → 試算成體引進 → 雌雄一對 → 比較分開落腳。src/admission、intakeStudy、forecast.worker、intakePanel、main 支援不同食臺附近雙落點及接續擴欄。24 園 96 案中各園首選擴欄後兩天最低健康均為 100，最晚首餐有 5 園延後，保留原選。普氏野馬和平原斑馬首餐最晚 17.5、16.9 秒。觸控模擬後修正恐爪龍保留格，修正後通過批次、11 個相關測試檔、建置與靜態檢查。見 docs/split-intake-0292.md。下一輪回到跨家族實景及骨架驗收。90 候選、0 正式，資產未改。未部署，iPhone 待驗。

### 2026-12-30 · 0.2.93 · goal2 · 基準 c483b65

追蹤穿越草坡的象、熊和蜥腳類時，src/plant.ts 依各掌坡度與掌寬調整角度及高度。tools/stance-grade.mjs、stance-report.mjs 的重現指令與實景見 docs/stance-0293.md。三種代表最大穿地 82→14、26→5、55→4 mm，獼猴對照一致。另六種僅量測本版。六檔通過，建置與 270 個 GLB 靜態檢查通過。仍有阿馬加龍 34 mm 殘差及長毛象離地，後續集中驗證幼體轉向、鼻尖尾端和其他移動域。未改原始資產或授權。90 候選、0 正式。未部署、iPhone 待驗。

### 2026-12-30 · 0.2.94 · goal2 · 基準 79c9ef8

營運 → 員工班表 → 清潔員可增聘替班，在入口完成卸貨後交班。src/shifts、cleaning、staffSkill 與兩個操作面板共用清運車及訓練，分別計薪與疲勞。90 園兩天對照均提早首趟交運，83 園交運件數增加，另 6 園減少、1 園持平。班表 16 案、相關 12 檔、建置、靜態檢查與觸控存讀通過，見 docs/cleaner-reserve-0294.md。其他職務替班與個人士氣仍有缺口。90 種候選、0 正式，資產未變。未部署，iPhone 待驗。

### 2026-12-30 · 0.2.95 · goal2 · 基準 c5d2384

營運 → 員工班表可分別管理補給、獸醫及清潔正替班士氣、排休與獎金。src/shifts.ts、shiftsPanel.ts 共用恢復與發放規則，舊檔不自動啟用。低士氣完成返程後停止接單，達 60% 才恢復。詳 docs/relief-0295.md。
班表 19 項、含班表的 12 個相關測試檔、建置及靜態檢查通過。Chromium 直橫向觸控模擬驗過返程存讀、重複領獎攔截與復工。未發布、未驗 iPhone。90 候選、正式 0。後續接續動物家族實景驗收與員工技能，保留 GDD、main 與舊存檔。

### 2026-12-30 · 0.2.96 · goal2 · 基準 e819ddc

存檔 → 副櫛龍園等六組恐龍示範園 → 追蹤。src/plant.ts、src/view.ts 修正 18 種恐龍停步進食時關節位置跳變及鏡頭遠近切換同時換動作時的姿勢遺失。僅改播放，沿用既有授權素材、存檔及模擬。重現與對照見 docs/transition-0296.md。
六種代表近景七段最大局部位移均下降。54 個 GLB 關節名稱配合受控位置測試，相關 8 檔、建置及靜態檢查通過。90 候選、正式 0。未發布，iPhone、連續縮放及幼體實景待驗。後續接續員工技能與跨家族品質缺口，保留 GDD 和 main。

### 2026-12-30 · 0.2.97 · goal2 · 基準 adb262c

營運 → 員工班表 → 補給員、清潔員或獸醫 → 班次 → 個人耐力課。正替班各自花 $80 報名，出勤滿 10 秒且完成本人勤務後，每五步少累積一點疲勞。src/shifts.ts、shiftsPanel.ts 與 world、cleaning、vet 實際交付事件。保留舊檔、既有職務技術、GDD 及 main。
班表 22 項、含班表共 16 檔通過，90 園清潔替班中途重載結果一致，其中 9 園測試使用園內貸款。建置與靜態檢查、Chromium 直橫向觸控模擬通過，見 docs/field-0297.md。未發布、未驗 iPhone。90 種候選、正式 0。後續仍需跨家族實景、其他職種技能與全園驗收。

### 2026-12-30 · 0.2.98 · goal2 · 基準 e0406cb

營運 → 獸醫巡診 → 水質追蹤。src/utilities.ts、world.ts、vet.ts 與面板、熱圖、照護、存檔共同保留最近一次實際受損的時間、格位及缺損，修復後可批次預約、撤銷或手動治療。岸邊會合納入餵食等候與低體力休息。沿用傷害與診察成本。
31 座水生園 240 模擬秒內治療由本輪初版 82/93 改善為 93/93，4 園完成時間增加。相關 25 檔、建置、靜態檢查與 Chromium 直橫觸控模擬通過。重現與測試條件見 docs/water-0298.md。90 候選、正式 0。未發布，iPhone 待驗，後續處理自建岸線與更多診斷。保留 GDD、main 及舊檔。

### 2026-12-30 · 0.2.99 · goal2 · 基準 89f0e3d

營運 → 獸醫巡診 → 個體名單 → 檢查巡診通路。src/vetAccess.ts 及 main、vetPanel 支援最低門數路線、預算、確認、整批撤銷與重做。修門後重新預約，水質受損須另行復供。
npm run build、verify-static、16 個相關測試檔、access-plan 11/11 通過。31 種 × 三種圍欄厚度復供後 93/93 治療並驗證讀檔，另保留停供再受傷案例。觸控模擬與證據見 docs/vet-access-0299.md。未發布，未驗 iPhone。下一步補混養與工作區衝突、跨家族實景驗收。90 種候選，正式 0。

### 2026-12-30 · 0.2.100 · goal2 · 基準 f7fa054

營運 → 獸醫巡診 → 水質追蹤 → 查看個體 → 檢查巡診通路。src/vetAccess.ts、main.ts 增加區外攔截、明確切換全園與施工同時掛號。變更工作區獨立於施工，會清除舊撤銷紀錄。保留原預約規則、存檔格式與 GDD。
建置、靜態檢查、18 個相關測試檔、93 組施工預約對照與觸控模擬通過。混養接觸受傷後實際換區穿門治療。詳 docs/visit-02100.md。未發布、未驗 iPhone。90 種候選，0 正式。下一輪回到跨家族實景與動作驗收。

### 2026-12-30 · 0.2.101 · goal2 · 基準 02f7895

存檔 → 棕熊園、非洲草原象園、臺灣獼猴園或巴西龜園 → 追蹤。src/plant.ts 將四組 12 種的局部位移及 LOD 交接納入同一過渡，髖部只混合一次。遊戲模擬、存檔與 GLB 未改。實景首段局部位移最大值從 145、218、52、10 毫米降到四捨五入後 0 毫米。詳 docs/transition-02101.md。建置、270 個 GLB 靜態核對、13 檔回歸通過。90 種候選、正式 0，未發布。其餘八種實景、足底接觸、幼體、真機仍待驗，下一輪回到園區經營系統。

### 2026-12-30 · 0.2.102 · goal2 · 基準 eb1a119

存檔 → 八景園 → 營運 → 補給排程批次七站 → 入口倉。src/depot.ts、depotPanel.ts 增加按排程提前補訂與一次缺貨快運。舊存檔預設關閉。現金 116 園幣才自動加急，扣 18，貨款仍在卸貨結算。兩份開局四種策略見 docs/depot-02102.md。手動漏訂時第七站於 168.1 秒完成，普通自動與提前訂貨都是 165.1 秒。
修正周轉金初始化次序後，15 個測試檔、建置、靜態驗證與 Chromium 觸控模擬通過。未驗 iPhone、未發布。多倉調撥仍待做，90 種動物候選、正式 0，無新增素材。

### 2026-12-30 · 0.2.103 · goal2 · 基準 0f8c2b7

營運 → 入口倉 → 站間調撥。src/relay.ts、relayPanel.ts、world.ts、depot.ts 接入補給員徒步搬運，兩座食臺或兩間茶屋每趟五份。班表、訓練、施工與存檔保護在途貨物。未新增外部素材。21 個相依測試檔、31 座水生園、觸控模擬、建置與靜態核對通過，詳 docs/relay-02103.md。獨立分倉與多車調撥待做，未驗 iPhone，未發布。維持 90 候選、0 正式。

### 2026-12-30 · 0.2.104 · goal2 · 基準 ed81ace

存檔 → 阿氏海蜥池、長吻伸展龍池或各自繁育池。src/mosasaurs、fieldGuide 與 tools/mosasaurs 設定接入既有 27 骨家族及照護、圖鑑、復育和繁殖。只增六檔，92 候選（現代 48、史前 44）、276 GLB、29 母版、26 跨種、0 正式。詳 docs/mosasaur-02104.md 和 ASSET_CREDITS.md。
滄龍測試 16/16，相關 10 檔及 sim.ts 全物種篩選、33 園調撥、99 組巡診、建置與靜態驗證通過。Chromium 觸控實景已看過兩種游動、進食及浮升取樣，幼體和換氣接觸待驗，未測真機及長測，未部署。下一步交錯推進園區與其他家族驗收。

### 2026-12-30 · 0.2.105 · goal2 · 基準 11a2331

營運 → 圖鑑與研究 → 史前 → 物種圖鑑 → 化石探索地圖。src/dig、institute、digPanel、fieldPanel 串接選擇續查、兩次事件、存讀、一次入藏或重派與手記。單區保留。研究站 24/24，相依 12 檔、264 條雙區與 132 組單區、觸控模擬及建置通過。詳 docs/cross-dig-02105.md。跨區加價 $35 與線索加分暫定，長程調查與平衡待驗。無新素材，92 候選、0 正式。未測真機、未發布。接續跨家族實景與園區流程。

### 2026-12-30 · 0.2.106 · goal2 · 基準 7b5e3b3

營運 → 繁育與家譜 → 生命紀念簿。src/lifetime、world、journal、memorial 接入高齡加餐。每批 $40 五份，進食且體力不高於 80 時補 20，可暫停，獨立於自然壽命和巡檢。92 種 29 母版取食對照、巡檢 16 例、相依 14 檔、赤狐觸控存讀、建置通過。詳 docs/supplement-02106.md。無新素材，92 候選、0 正式。價格平衡、老年外觀、臨終照護與實機待驗，未發布。

### 2026-12-30 · 0.2.107 · goal2 · 基準 67c7401

營運 → 繁育與家譜 → 老年個體 → 追蹤個體。src/markings、familyPanel 新增三種獼猴與三種象的局部高齡色及說明，沿用既有骨架和存檔。26 種三階三色、全 276 檔材質、相依 11 檔、家譜觸控存讀與建置通過。見 docs/elder-02107.md。近鏡 24 張已檢視，耳周毛束、完整鼻端及其他物種老化待驗。92 候選、0 正式。未測真機，未部署。

### 2026-12-30 · 0.2.108 · goal2 · 基準 34ca55f

營運 → 補給排程租車 → 入口倉 → 站間調撥。src/relay、circuit、depot、world 與面板、場景接入推車五份或十份，沿用徒步五份舊檔與原有模型，站間貨物和入口寄售分帳。33 園共 99 次調撥、相依 15 檔、入口倉 22 例、錦鯉池觸控與建置通過。詳 docs/relay-cart-02108.md。單車手動選站，獨立分倉與多車聯運仍待做。92 候選、0 正式。未驗真機、未發布。

### 2026-12-30 · 0.2.109 · goal2 · 基準 716472c

營運 → 入口倉 → 站間調撥 → 啟用缺貨互助。src/depot、relay、world、relayPanel 接入可選的工作區內五份調撥、停派與空倉補訂。入口倉 30 例、相關 15 檔、親鳥留食篩選、八景園三組六分鐘模擬、觸控存讀及建置通過。詳 docs/mutual-02109.md。單開互助仍有缺糧，129 號站缺貨時間增加，需持續補訂。獨立分倉、多車與長期平衡待做。無新素材，92 候選、0 正式，未驗真機，未發布。

### 2026-12-30 · 0.2.110 · goal2 · 基準 26dcb17

存檔 → 掘頜龍園或曲頜形翼龍園 → 追蹤。src/pterosaurs、fieldGuide、world 與 tools/pterosaurs 擴增兩種、六個 GLB，南側分流改善掘頜龍育幼。五種翼龍 22 例、相依共 11 檔、全物種篩選測試、276 條發掘路線、建置及本機 Pages 子路徑存讀通過。詳 docs/cliff-02110.md。下輪檢查飲水和進食時的接觸。94 候選（現代 48、史前 46），29 母版、26 組跨物種，0 正式。未測 iPhone，未發布。

### 2026-12-30 · 0.2.111 · goal2 · 基準 55ed6f3

存檔 → 掘頜龍園 → 追蹤。src/peck、view 改良五種翼龍抬頸及全部飛行動物叼魚的離板動作。新增 tools/wing-meal.mjs 和取食補料回歸。72 組幾何、16 組實景取食、六檔相關測試、sim 篩選、建置及靜態檢查通過。詳 docs/wing-meal-02111.md。無新素材，94 候選，0 正式。坡岸與連續咬合留待批次驗收。後續推進園區分倉及配送。未驗 iPhone，未部署。

### 2026-12-30 · 0.2.112 · goal2 · 基準 7e2afb8

營運 → 入口倉 → 站間調撥 → 管理分倉。src/depot、relay、relayPanel、world 接入附設分倉、撤除、配送、退貨、缺貨互助及存讀。38 例與相依八檔、舊園重播、錦鯉池觸控、八景園六分鐘對照、建置通過。詳 docs/branch-02112.md。125 號站缺貨下降但 129 號增加，持續補訂仍必要。獨立倉庫建築及多車待做。無新素材，94 候選、0 正式，未驗 iPhone、未部署。

### 2026-12-30 · 0.2.113 · goal2 · 基準 b324ad2

存檔 → 北美地圖龜園或佛羅里達紅腹龜園 → 追蹤。營運 → 補給通道檢查 → 比較補給方案。src/terrapins、fieldGuide、view、tools/terrapin 和供應試算面板接入兩種澤龜及入口倉四種政策。96 候選（現代 50、史前 46）、288 GLB、29 母版、26 組跨物種、0 正式。水龜 12 例、試算 4 例、相依九檔、全物種篩選、建置及觸控模擬通過。詳 docs/marsh-02113.md。混養食臺及幼體動作待驗，長期配送平衡、多車待做。未測真機、未發布。

### 2026-12-30 · 0.2.114 · goal2 · 基準 9e163fc

營運 → 混養管理 → 雙區演練園 → 異齒龍與梅花鹿，從補給排程查看飼料。src/trayMenu.ts 共用通行規則，provisions、view 及 supplyPanel 依可達動物顯示盤位。共用庫存與舊存檔不變。docs/mixed-02114.md 記錄九檔及 sim 選測、建置、觸控模擬與甲槽存讀通過。96 種候選，正式 0，未發布。下一步擴展家族與照護，物種營養配方及 iPhone 實機待驗。

### 2026-12-30 · 0.2.115 · goal2 · 基準 cd0006e

營運 → 動物清單 → 個體 → 活動紀錄 → 預約加強餐。src/nutrition.ts 與 world、journal、archive、relocate 串接到臺扣款、缺款回復普通餐、飢餓增速減半 300 刻、取消與跨園。src/trayMenu.ts 與 tools/contract.mjs 核對 29 母版及物種配方，96 種無需重建。docs/meal-02115.md 記錄全種取食測試、建置與 Chromium 橫直向觸控、甲槽及舊檔重載。正式合格仍 0，未發布。下一步補齊食材供應及跨家族實景驗收，保留 iPhone 實機待驗。

### 2026-12-30 · 0.2.116 · goal2 · 基準 4619ff6

營運 → 入口倉 → 加強餐食材。src/pantry、pantryPanel 接入 depot、nutrition、journal、archive 與 main。三類食材到貨才扣照護費，庫存預約、取消、遷園及實際進食分開核算。docs/pantry-02116.md 記錄全 96 種兌現、44 項入口倉測試、11 檔相依回歸和建置。無模型變更，正式合格 0。未發布。加強餐原料在園區集中管理，倉至食臺實體配送、跨家族實景及 iPhone 實測待辦。

### 2026-12-30 · 0.2.117 · goal2 · 基準 1b9e2b3

營運 → 入口倉 → 加強餐食材 → 食臺配送。src/mealRun、mealRunPanel、relay、world、pantry 串接指定食臺配送、鄰格卸貨、回收、取消與進食。個體預約模式保留。docs/parcel-02117.md 記錄 96 園實際取食、50 項入口倉測試、16 檔回歸、觸控模擬與建置。未發布。下一批轉回家族實景與正式品質缺口，保留 GDD。正式驗收 0，iPhone 待實測。

### 2026-12-30 · 0.2.118 · goal2 · 基準 fef92dd

存檔 → 虎園、花豹園、美洲獅園、獵豹園、雪豹園 → 追蹤。src/felineMeal、view 依顎部、個體比例和盤位調整銜魚與前掌支撐，修正富化共用進食動作顯示口糧。第 9 刻顎部標記至餌魚原位由 27–42 公分縮至 1.8 公分，未動扣料或存檔。tools/jaw-study 驗 15 個 GLB 共 14,400 筆，tools/jaw-touch 以 Chromium 觸控模擬抽查五園，詳見 docs/jaw-02118.md。相關 11 個測試檔、建置及靜態產物核對通過。96 候選、0 正式。未發行、無 iPhone 實測。保留幼獸、斜坡、共餐站位與前掌滑移待驗，接續 QUALITY 其餘玩法和跨家族缺口。

### 2026-12-30 · 0.2.119 · goal2 · 基準 599fabf

營運 → 入口倉 → 加強餐食材。src/pantry、pantryPanel 新增三類食材各自限三批的自動補貨，預設關閉。可用剩一份以下查容量、在途款與 $70 周轉金，到貨再查，取消、停倉、缺款與恢復均有測試。舊檔維持手動。錦鯉池跨園讀回後預約三份，兩批共扣 $60。六個測試檔、建置與靜態核對通過，詳見 docs/refill-02119.md。無新增費用或素材。96 種可玩候選，正式 0 種。未發行，iPhone 實機待驗。接續 QUALITY 的多車調撥、獨立倉庫與其他系統。

### 2026-12-30 · 0.2.120 · goal2 · 基準 88431b6

營運 → 入口倉 → 加強餐食材 → 食臺配送。新增一輛可與補給員並行的外援車，園內每趟 $12，最多四份，支援跟拍、召回、在途存讀、工作區和施工斷路退貨。src/courier、world、pantry、mealRunPanel、view 接入運輸費與個體實際取餐。13 個相關測試檔、建置、96 園配送模擬與錦鯉池觸控模擬通過，見 docs/courier-02120.md。未發布、未做 iPhone 實測，96 候選、0 正式。外援限送加強餐，後續仍需多車分倉、轉彎和握持驗收。接續 QUALITY 其他家族與玩法缺口。

### 2026-12-30 · 0.2.121 · goal2 · 基準 ed4f912

營運 → 入口倉 → 分倉互調。src/branchRun、branchRunPanel、courier、depot、relay 新增同類分倉五份／十份取送、原倉退貨及雙車分工作業，沿用外援車每趟園內 $12。修正巡迴車及外援車在員工身後與雙手脫把。相關 15 檔、384 個掌心位置、觸控存讀召回與完成調撥、建置及靜態檢查通過，詳見 docs/cross-02121.md。96 種可玩候選、0 正式。未發行或實機驗收。待補獨立倉庫、坡面與窄路會車，接續 QUALITY 其他骨架及玩法缺口。

### 2026-12-30 · 0.2.122 · goal2 · 基準 f56bf7c

營運 → 動物清單 → 鰩或貓鯊 → 腹側觀察。src/ventral、surfaceFeed、view 和 main 接入跟隨下顎的雙段吸餌。八池觸控模擬、三階 432 姿勢、8 檔與一般魚餌回歸、建置及靜態檢查通過。詳見 docs/ventral-02122.md。96 候選、0 正式。未發布，幼體靠岸、實機及完整回歸待驗。接續園區系統與跨家族品質缺口。

### 2026-12-30 · 0.2.123 · goal2 · 基準 00fa34c

營運 → 圖鑑與研究 → 史前物種 → 化石探索地圖。src/dig、institute、digPanel、fieldPanel 接入六條三區路線，基準出發 $150、三站平均向下取整加 11、上限 99%，原單雙區不變。46 種史前候選各六路線完成末站分支測試，研究站 27 項與相依 12 檔通過。觸控模擬第二及第三站存讀、單次入藏，建置及本機靜態核對通過。重跑與分鏡見 docs/three-dig-02123.md。96 候選、0 正式。未部署，長期策略、實機及完整回歸待驗。

### 2026-12-30 · 0.2.124 · goal2 · 基準 5299469

營運 → 實習手冊 → 第 2、3 課 → 小園逐格。src/starterSite、tutorial、main、lessonSite.css 加入沙盒入口赤狐小園選址、預演及逐格付費，修正直向提示和屋頂遮擋。八區三種子、24 項教學相關測試通過。八區各驗證補給員到站、觀賞與消費。原教學與新小園觸控模擬、建置、靜態核對通過。見 docs/starter-02124.md。入口外選址、既有動物展區、真機和發布回歸待驗。未部署，96 候選、0 正式。

### 2026-12-30 · 0.2.125 · goal2 · 基準 85e839d

大斑貓鯊、鏈紋貓鯊接入照護、圖鑑、示範池、繁育與腹側觀察。tools/denticle.py 新增雙尺度斑與鏈紋。src/world.ts 調整鏈紋貓鯊示範池工作門和繁育池西岸供餌，familyPanel 提示分岸。98 候選（現代 52、史前 46），294 GLB、29 母版、26 跨種、0 正式。工廠 0 待重建、89 項回歸、靜態建置、兩池分鏡及鏈紋貓鯊空地建園存讀通過。見 docs/reef-02125.md。幼體及遠景、真機和全回歸待驗。未發布。

### 2026-12-30 · 0.2.126 · goal2 · 基準 7007605

營運 → 員工班表新增導覽、果攤替班，沿用輪班、個人耐力課及入口交接。src/shifts.ts、docent.ts、vendor.ts、amenities.ts 與面板分開記錄出勤、薪資和本人服務。存檔結構沿用。見[操作、模擬與測試](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/service-relief-02126.md)。80 項局部測試、四組十輪早晚班、兩條觸控存讀、建置及靜態檢查通過。替班可提早服務，但示範園兩組期末現金都降低。未發布，未做完整回歸與 iPhone 實測。98 候選、29 母版、26 跨種家族、294 GLB，正式 0。續作跨家族幼體互動及其他職種交接，維持 GDD、main 與正式站。

### 2026-12-30 · 0.2.127 · goal2 · 基準 9518e56

黑白海豚池 → 營運 → 繁育與家譜 → 啟用母乳照護。src/family.ts、world.ts、nursing.ts 加入三種齒鯨母幼會合及換氣檢查，podCare.ts、view.ts 與家譜接續哺乳姿勢及追蹤。22 項局部測試、29 種哺乳批次、六組 9000 步、黑白海豚觸控存讀及建置通過。赫氏矮海豚單食臺未見哺乳，第二臺後 3 次。見[結果與重現](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/pod-care-02127.md)。續驗另兩種實景、側視接觸，推進其餘家族與職務交接。仍為 98 候選、29 母版、26 跨種家族、正式 0。未做發布全測與 iPhone 實測，保留 main、GDD 和線上版。

### 2026-12-30 · 0.2.128 · goal2 · 基準 8ce0751

營運 → 安全中心聘保全 → 員工班表 → 保全替班。src/shifts.ts、safety.ts 及面板新增巡查、警報跨班處理、結案班別與個人耐力課，原報告可缺班別。66 項局部回歸、五種動物十次事故各六階段重載、觸控演練及復園售票、建置通過。見[操作與證據](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/guard-relief-02128.md)。98 候選、29 母版、26 跨種家族、正式 0。續做其餘職務的多站交接與跨家族實景。原 GDD、main 與線上版本保留，未做發布全測及 iPhone 驗收。

### 2026-12-30 · 0.2.129 · goal2 · 基準 8fb0934

- 存檔 → 歐鯽或草魚繁育池 → 營運 → 繁育與家譜 → 配對、追蹤與重載。鯉形魚母版新增兩種，累計 100 候選、29 母版、27 組跨種、300 GLB、正式 0。修正新示範池東岸補給及鏈紋貓鯊幼魚候食問題，保留舊園。
- [操作、畫面與分段驗證](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/carp-02129.md)。改門前模擬等重測 364/364、蒙皮 23/23，Chromium SwiftShader 觸控看過兩種育幼與重載。改門後 28/28、成長 3/3、園區／繁育／遷園各 100/100、水域復園 37/37、五種世代、建置及靜態檢查通過。factory.py --plan 無待建項。
- 未發布，未驗 iPhone、正式美術及大型長測，Notion 專案頁待定位。下一輪推進灣鱷、異齒龍單種母版的跨種覆蓋與多站工作調度，維持 Goal 2。

### 2026-12-30 · 0.2.130 · goal2 · 基準 b487f77

八景園暫停 → 營運 → 補給排程 → 巡迴補給 → 批次派送 → 順路試算。src/cartPlan.ts 與 supplyPanel.ts 在入口重排可裝貨的待送站，維持原訂單與實際卸貨扣款，不變更存檔格式。兩園七站全送達時間 39.8、31.8 秒降至 24.6 秒，個別站點可能延後。局部測試 61/61、建置、靜態檢查及直向觸控模擬通過。重現與限制見 QUALITY 0.2.130 及 docs/cart-02130.json。100 候選、正式 0。未驗 iPhone、未部署、Notion 頁面待定位。接續檢查灣鱷與異齒龍的母版覆蓋。

### 2026-12-30 · 0.2.130 · 製作端補驗 · 基準 8397260
tools/spine-action.mjs 接入工廠。灣鱷、異齒龍與四種二疊紀衍生模型共 18 個 GLB，逐幀核對三階旋轉一致。test/skin.mjs 低伏四足案例 1/1，成功攔截錯掛頸骨及凍結咬合。node tools/lint.mjs 全庫 300 檔輸出與 docs/assets.json 一致。重現方式見 docs/FACTORY.md。遊戲程式基準 8397260，未修改資產、增加物種或提升正式驗收等級。兩個單種母版仍待各自擴種。

### 2026-12-30 · 0.2.131 · goal2 · 基準 97a4eae

- 存檔 → 密西西比短吻鱷園或澳洲淡水鱷園 → 營運 → 繁育與家譜。兩種新鱷類共用 18 骨低伏母版，獨立吻寬、齒列、背甲、步幅和幼體斑帶，已接入母幼照護及換園。單食臺測試暴露求偶延誤與幼體缺水，改為新園北岸付費增設食臺，兩種親子各 5,000 步健康 100。
- [實景與重現](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/croc-02131.md)。102 候選，現代 56、史前 46，29 母版中 28 組跨種，306 GLB，正式 0。工廠增量測試 55 次計畫，僅改淡水鱷背甲時只重建該種。全庫園區、繁殖、遷園各 102/102。七種世代模擬及建置通過。
- node --test --test-isolation=none test/{admission,lineage,traits,relocate,institute}.ts 59/59。test/sim.ts 鱷類篩選 5/5。node test/skin.mjs 24/24，其後擴大幼體案例及新增吻寬錯配案例各自單測通過。最終 lint 輸出與 docs/assets.json 相同。觸控模擬 844×390 看過兩種分幀動作及甲槽重載。未驗 iPhone、長測與完整咬合。未部署，Notion 專案頁待定位。
- 接續背帆合弓類單種母版與半水棲動物的取食、照護動線。保留 GDD 和 main，未達 Goal 2 完成條件。

### 2026-12-30 · 0.2.132 · goal2 · 基準 202c19e

- 存檔 → 盧佩龍園。18 骨背帆母版跨種，新增物種可由研究院復育、檢疫、安置及培育子代。103 候選（現代 56、史前 47）、309 GLB，29 組母版皆有多種候選。正式 0。
- src/view.ts 修正兩種成年鱷類未套用體長及陰影尺度。src/rearing.ts、rearingPanel.ts 支援半水棲飲水池試算。澳洲淡水鱷單食臺負例可選 F9 建池，健康最低值 98 → 100，期末現金 3,770 → 3,272，保留選擇。詳見[操作、畫面及重現](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/sail-02132.md)。
- node --test --test-isolation=none test/{rearing,mixing,institute,admission}.ts 65/65，另補盧佩龍復育 1/1，sim 鱷類、盧佩龍與陡岸等 5/5，skin 25/25。工廠相關五項增量檢查通過。全庫營運、繁育、遷園各 103/103、八種世代模擬、建置、靜態檢查、觸控實測通過。未做發布全回歸、iPhone 或長測，未部署，Notion 專案頁待定位。
- 續作以跨物種實景品質、取食接觸及 GDD 未閉環的經營系統為主。保留 GDD、main、既有存檔，未進入 Goal 3。

### 2026-12-30 · 0.2.133 · goal2 · 基準 d83023f

- 營運 → 實習手冊第 2、3 課可逐格興建側翼赤狐園。src/starterSite.ts 預演施工、開園、視線和補給。東西兩案重載後均有營收。
- src/shoreBite.ts 與 feeding.ts 校正取食。詳見 docs/wing-02133.md。九種 81 組接觸驗證通過，兩種有遊戲分幀。排隊測試補載入等待後分段重測通過。
- 教學 19、node test/skin.mjs 25 項通過。npm run build 與 node tools/verify-static.mjs 通過。候選 103，正式 0，未部署。保留 GDD 及 main。續驗斜坡、其他展區教學、動物全齡近景及真機。

### 2026-12-30 · 0.2.134 · goal2 · 基準 ef9609b

- 獸醫巡診 → 定期巡檢 → 調整個體 → 預約轉入高齡照護。rounds、vetPanel、world 保存可取消的預約，跨齡後轉每日，實際完診才減少耗能。markings、familyPanel 增加三種猛禽老年羽色與說明。
- 巡診及年齡 28、模型 25 項通過。觸控存讀與完診、猛禽近景、建置與靜態檔案檢查見 docs/elder-02134.md。未上線，103 種候選，正式 0。續驗其餘家族、飛行週期、真機及完整營運。

### 2026-12-30 · 0.2.135 · goal2 · 基準 752592b

- 營運 → 員工班表 → 售貨員或房務員 → 排班並增聘替班。shifts、gift、inn 沿用共用班表，分班累計各門店工時。八組十日營運含 160 次重載。翼龍園五種老年頸部斑紋為推想，markings 和 familyPanel 共用年齡判定。
- Node 定向測試 92、模型 26 項通過。觸控、近景、營收對照和靜態建置見 docs/team-02135.md。103 種候選，正式 0。未做完整發布回歸、iPhone 真機與部署。後續仍需各店排班、個別動線、其他家族與長期平衡。

### 2026-12-30 · 0.2.136 · goal2 · 基準 9ed4d53

- 存檔 → 古巴鱷園、馬來長吻鱷園。共 105 種可玩候選（現代 58、史前 47），29 組跨種母版、315 GLB，正式驗收 0。全庫園區、繁殖、遷園及模型檔校驗見 docs/COVERAGE.md。
- 員工班表選售貨員或房務員並排班，可試算兩園日收入、薪資與停接時長。siteStudy 與 forecast.worker 以園區副本執行，確認套用後暫停可撤銷。
- 相關 Node 測試 143 項與模型 26 項通過，11 種 99 組平地取食、歷史園區 estate、建置和靜態檔案通過。觸控、長吻鱷測試鏡頭調整與限制見 docs/marsh-02136.md。未發布，續驗頜齒、陡岸、進階服務及真機。

### 2026-12-30 · 0.2.137 · goal2 · 基準 083cbb4

建造 → 棲地富化 → 曬背石灘。鱷類與澤龜十種候選接入日照、池岸、體力、耐久與存讀，天候中斷不結算。src/enrichment.ts、world.ts、view.ts、meadow.ts 及原創石灘。富化等 36 項與植被相關 10 項通過，已建置並核對靜態資源。古巴鱷和巴西龜觸控施工、實景取樣詳見 docs/bask-02137.md。未發布，105 候選、0 正式。續推跨家族品質與園區系統，待實機與全回歸。

### 2026-12-30 · 0.2.138 · goal2 · 基準 61e6a39

營運招募維護員後，在建造 → 棲地富化逐座啟用耗盡派工。src/personnel.ts、enrichment.ts、enrichmentPanel.ts 與 main.ts 接入工作區、到場、庫存、存讀、施工撤銷。11 檔測試 120/120，建置、靜態核對、844×390 觸控模擬通過。詳見 docs/repair-02138.md。保持 105 候選、0 正式，未發布。後續擴展動物生態與營運，保留真機和正式驗收缺口。

### 2026-12-30 · 0.2.139 · goal2 · 基準 8586cff

巨刺龍與巴山龍各三階，存檔可選示範園，圖鑑試算同址比較，長身陸生配對優先分開落腳。tools/stegosaur.py、src/stegosaurs.ts、world.ts、admission.ts、siteSpecies.ts。107 候選（現代 58、史前 49）、29 共用家族、321 GLB，正式 0。工廠 60 次清單驗證、55 項測試、107 園與 107 種繁育、建置、兩種關鍵畫面與觸控比較通過，見 docs/plates-02139.md。未發布，未實機。後續推進史前家族與營運，保留正式品質及效能驗收。

### 2026-12-30 · 0.2.140 · goal2 · 基準 a664384

圖鑑 → 試算成體引進 → 選址 → 同址比較物種 → 比較兩天營運。src/speciesStudy.ts、speciesStudyPanel.ts、forecast.worker.js 與 intakeStudy.ts 共用正式模擬，分列原有和新引進動物、觀賞與現金。50 項測試、107 種同址重播、建置、靜態資源和兩條觸控路徑通過。詳見 docs/species-study-02140.md。107 候選，0 正式，未部署。下一階段持續推進史前物種和未完系統，保留正式驗收與 iPhone 缺口。

### 2026-12-30 · 0.2.140 正式站

goal2 e301f48 已發布至 gh-pages 605affe，Pages 52750979550 成功。原網址 https://lucypigr.github.io/Big-real-6.3-animal-zoo/ 回讀 107 種及新版程式、模型。22 份舊版樣本升級、輪替及復原通過，詳見 docs/pages-02140.md。main、GDD 不變，Goal 2 後續候選不自動發布。

### 2026-12-30 · 0.2.141 · goal2 · 基準 0430e02

[雙狐觀察園](docs/fox-course-02141.md) 從存檔進入。src/reserve.ts、main.ts、course.ts、coursePanel.ts 新增示範園、相似體型辨識和兩站推薦。建置、靜態清單、31/31 測試及 course-touch.mjs --fox 橫直向觸控模擬通過。107 種候選。正式版仍為 0.2.140，保留 main、GDD 與存檔鍵。下一步檢查動物移動後的課程失敗提示，iPhone 實機待驗證。

### 2026-12-30 · 0.2.142 · goal2 · 基準 de2c3cf

[觀察課恢復與失敗提示](docs/course-02142.md) 在營運的兩站觀察課。src/course.ts、coursePanel.ts、world.ts 支援暫緩、復發、在途結業與最近未完成原因。建置、靜態檢查、52/52 回歸、歷史園區對照與雙狐觸控通過。107 種候選、正式美術驗收 0。正式站仍 0.2.140。接續跨家族動作與實景驗收，保留 main、原企劃與舊檔。

### 2026-12-30 · 0.2.143 · goal2 · 基準 9a8e163

[動作時間軸](docs/reels-02143.md) 在 src/fauna.ts、view.ts 與 tools/lint.mjs 校正 19 家族 69 種動物，從存檔示範園追蹤。三階 321 檔、建置、靜態檢查與 82/82 回歸通過。四種取食過渡已檢視，魚龍受岩石遮擋待查。107 種候選，正式合格 0。正式站保留 0.2.140。接續水下餵食視線和棲地裝飾避讓。

### 2026-12-30 · 0.2.144 · goal2 · 基準 1bb8b19

[追蹤水生動物避開岸石](docs/shore-02144.md) 從存檔選普通魚龍池並追蹤。src/view.ts、visibility.ts 保留岸石合批，視線恢復時還原。建置、靜態檢查、367/367 回歸、111 個水生 GLB 取樣及四組實景通過。候選 107、正式合格 0。正式站 0.2.140 不變。後續回到園區玩法缺口，保留 main、GDD 及舊檔。

### 2026-12-30 · 0.2.145 · goal2 · 基準 efacb32

[茶屋調度分店定價](docs/tea-02145.md) 在營運選單。src/tea.ts、world.ts、cleaning.ts、archive.ts 與 main.ts 串接選店、在途保價、消費、清潔與讀檔。建置、52+15 項回歸、22 份舊檔、歷史重播、橫直向觸控通過。下一步補跨店經營比較與需求分析。正式站保留 0.2.140，main、原企劃與存檔鍵不變。

### 2026-12-30 · 0.2.146 · goal2 · 基準 28c3ae1
營運 → 茶屋調度 → 試算茶價。teaStudy.ts 與 forecast.worker.js 以相同園況比較 600 tick，按店列成交、價格超限人數、缺貨、排隊與全園現金。建置、60 項回歸及八景園兩檔六案對照通過。STUDY=1 node tools/tea-touch.mjs 在 Chromium 390×844 與 844×390 模擬取消、套用及存讀，F4 調至 $16，G1 多售 4 杯，全園茶收 $176。未驗 iPhone。正式站仍 0.2.140。優先接續格線、植被、獨立交接教學。

## 0.2.147 · 施工與原生林
地格固定種子、存檔記錄清樹，格線按實際坡面取樣。舊版未存偏移，首次更新鄰欄樹可能回到格心。建置與靜態檢查、74 項局部測試、22 份舊檔通過。八景園報表一致，完整物件比對的清樹欄位差異於 0.2.148 核實並修正預期。Chromium 844×390 模擬觸控完成圈地、清樹、撤銷、重做、拆除及重載，核對 30 棵樹，另檢查直向畫面。iPhone 待驗。接續獨立交接教學，尚未發布。

## 2026-12-30 · 0.2.148 · goal2 · 基準 6bcaa95
[霧溪谷：園長的交接](docs/valley-02148.md) 從存檔或營運進入。十二章經 Chromium 844×390 觸控模擬，390×844 驗重試、跳章、重整與接續。獨立教學檔，一般存檔與原實習手冊保留。src/handover.ts、main.ts、safety.ts、樹冠設施與存檔比較已更新。22 份舊園、八景園和 30 棵樹復測通過。尚未取得 iPhone 實機與玩家驗收，不能自動取代正式流程。正式部署結果另記。

0.2.148 正式網址已核對。程式 a61f183、gh-pages 94a17d4、Pages 52760327597 成功。教學測試入口、返回原園與 107 種清單已驗，詳見 docs/pages-02148.md。

### 2026-12-30 · 0.2.149 · goal2 · 基準 bc67ac1
延續原 Goal 2，營運 → 茶屋調度 → 試算茶價 → 試算三園日。teaStudy.ts、teaStudyPanel.ts、forecast.worker.js 以相同起點連跑 1,800 tick，逐日列本店茶收與缺貨、全園杯數與茶收、期末現金。預設一日，套用只改本店定價。npm run build、靜態核對與 33 項相關測試通過。STUDY=1 node tools/tea-touch.mjs 以 Chromium 390×844、844×390 模擬觸控，雙店每杯 $16 方案三天全園茶收 $176、$176、$264，取消、切換、調價與讀檔通過，見 docs/tea-02149.jpg。單一模擬路徑，真機與大園長期分流待驗。只推候選，原站保留 0.2.148。後續接續物種動作、棲地與經營驗收，不取代測試教學入口。

### 2026-12-30 · 0.2.150 · goal2 · 基準 db27e4a
[六種恐龍高齡外觀與家譜巡診](docs/crowns-02150.md)。elderCrown、markings、familyPanel、main 接入。建置、62 項回歸、六種覓食近景、兩園觸控安排與重載完診通過。107 種候選，正式 0。後續驗證中遠景與 iPhone。未部署，原站 0.2.148。

### 2026-12-30 · 0.2.151 · goal2 · 基準 2b084c8
[積雪與融雪](docs/snow-02151.md) 從營運 → 園區氣象啟用四季。climate、snowpack、view 接入草地與林地雪況、舊檔預設及重載。建置、50 項回歸、844×390 模擬觸控與降雨融雪通過。樹冠、落葉、WebGPU、iPhone 待驗。原站 0.2.148，未部署。

### 2026-12-30 · 0.2.152 · goal2 · 基準 7067b7c
[秋季落葉與樹冠覆雪](docs/leaf-02152.md) 從營運 → 園區氣象啟用四季。leafFall、leafView、snowpack、view 接入，不改存檔。建置、61 項回歸、秋季觸控施工、落葉與積雪取樣通過。樹冠密度、屋頂及 iPhone 待驗。未部署，正式站 0.2.148。

## 2026-12-30 · Goal 2 手機導覽 0.2.154
- 承接 49fcf09，bca4ae6 加入 29 種母幼巡查。赤狐配對、哺乳、存讀、母幼跟拍及幼體巡診經觸控操作。候選 107 種，58 現代、49 史前。正式美術驗收仍為 0。
- 五大主頁、分組搜尋、返回與關閉、情境點選及教學改道。[入口與證據](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/ui/README.md)。主選單底列的更多 → 沉浸式新手教學（測試版）仍為獨立選修。未動 GDD 或存檔格式。
- npm run build，Node 邏輯 1392/1392，skin 28/28，無跳過。verify-static 核對 337 檔及 321 GLB。107 份上一版生成存檔與三份園區匯入通過。Chromium 觸控模擬橫向 844×390、直向 390×844，55 個狀態、12 章交接和復原、圍欄與植被、員工、調價、補料及調查回覆。真機、所有進度組合及逐園長玩未驗。費用 NT$0。
- 部署來源為本次程式提交，發布結果另記。後續接續母幼巡查邊界驗證與 Goal 2 物種品質缺口。

### 0.2.154 上線與 Goal 2 後續 · 2026-12-30
- [正式站驗收](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/pages-02154.md)。goal2 003ef4d → gh-pages c9462d9，[Pages 52769150534](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/actions/runs/52769150534) 成功。原網址載入、六個檔案雜湊、教學返回、史前篩選和巨刺龍園甲槽存讀已核對。
- 後續僅測試與文件。node tools/nursing-batch.mjs 29 種母幼成功重播、209 個不應轉移的情境及同一時間點重載通過。tools/nursing-touch.mjs --rounds 赤狐幼體 19 預約、取消、重新預約核對實際候診 ID，讀回甲槽恢復原狀。
- 繼續原 Goal 2。下一批依 docs/QUALITY_GAPS.md 處理近景與跨物種驗收，維持 GDD、舊檔與正式教學。未確認 Notion 專案日誌頁，部署紀錄可直接貼入。

### 2026-12-30 · 0.2.155 · goal2 · 承接 2ce7ffc
- 動物 → 繁育與家譜 → 母幼巡查 → 選擇幼體 → 母幼一起預約巡診。沿用原候診、通路與存檔。29 組 58 次診察。工作門外等候和最後一步會合，完診中位數從 98.2 秒降至 82.2 秒。山斑馬多花 8.9 秒，格氏斑馬仍需 283 秒。
- 18 種海生動物的年齡斑紋套用三階和三種遺傳配色，家譜可轉高齡照護。[實作、測試、前後對照及限制](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/blob/goal2/docs/pair-02155.md)。最後調整後 205 項相關測試通過，模型 29 項通過，npm run build 及 337 檔核對成功，無新增付費工具。
- 107 種候選，0 種完成正式驗收。正式站維持 0.2.154，未動 main、舊存檔格式和原 GDD。下一批回到其他家族及工作區調度，保留獨立近景、真機與全專案發布驗證。未辨識出對應的 Notion 專案日誌，保留此段增量。

### 2026-12-30 · 0.2.156 · goal2，接續 fa40467 與 1ecc4ad

- 建造 → 園區擴地。更多 → 示範園區 → 雙谷大園。地格編號見 src/board.ts，跨界相鄰必須帶目前世界；新建築的 front、rear、wingOf 須同步更新。保留 15×15 舊檔、舊藍圖、原始 GDD 及 main。
- [操作、測試指令、截圖與限制](docs/park-02156.md)。node --test --test-isolation=none test/*.ts、node test/skin.mjs、npm run build、node tools/verify-static.mjs。正式狀態另記於發布增量。
- 接續 Goal 2 的逐物種近景與營運驗證。先核對底棲幼成老年斑紋和派工邊界。保留專用站台、避難處用地、老園舊式商店通行、手機尖峰渲染和多園存檔容量測試。Notion 搜尋未能唯一識別本專案日誌。
- [正式站核對通過](docs/pages-02156.md)，遊戲程式 8b6df20，Pages b7c9a56。底棲魚三階材質自動化檢查已完成，node test/skin.mjs 30/30。接續逐種動態觀察及上述設施動線缺口。

### 2026-12-30 · 0.2.157 · 接續 954be66

[候選紀錄與重現](docs/field-02157/README.md)。遊園接駁 → 停駛 → 候車亭。保留老站無 rear 的行為，拆線前必須核對全線釋地後的隔離。候車旅客的 g.p 保持站點，位移錨點由排隊時間推導。後續接續碼頭與避難處，以及其他家族批次驗收。未發布，正式站維持 0.2.156。

### 2026-12-30 · 0.2.158 · 接續 13546ed

[重現與驗收](docs/field-02158/README.md)。觀光船候船廊由 Cruise.pavilion 指向用地、wingOf 回指步道。不可沿用接駁站 rear，船車可同站。保留舊存檔選填欄位。九種淡水魚年齡紋路共用 GLB 背側 UV。下一批接續避難用地及未覆蓋動物家族。原 Pages 仍為 0.2.156。

### 2026-12-30 · 0.2.159 · 接續 f32d02e

[驗證與重現](docs/field-02159/README.md)。保留舊棚，Site.lot 選填並以 wingOf 指回步道；entryStep 進度 1 至 15，改道必須走回入口。十種龜鱷背甲及高光保護已整合。下一批接續未閉環經營系統、跨物種生態與代表動作，勿將局部外觀等同正式合格。正式站仍為 0.2.156。

### 2026-12-30 · 0.2.160 · 接續 7248a3b

[備藥庫與跨物種巡診](docs/field-02160/README.md)。Clinic.pharmacy 選填，土地 wingOf 指回站址。領藥完成才扣站內或庫內三份。129 項局部回歸及 107 種示範園出診通過。續做診斷種類、臨終照護與家族動作驗收。正式站仍 0.2.156，真機未驗。

### 2026-12-30 · 0.2.161 · 接續 c9217ec

[冷熱照護與獸醫會合](docs/field-02161/README.md)。weatherInjury 為動物與病歷的選填欄位，治療後僅保留在病歷。批次預約共用獸醫派工，兩棲動物的短暫等待僅適用冷熱受傷且獸醫走向鄰格。下一批續接高齡照護與臨終需求、家族動作及其他經營缺口。正式站 0.2.156。未完成正式物種及真機驗收。

### 2026-12-31 · 0.2.162 · 接續 c6c209c

[安寧訪視與生命紀念](docs/field-02162/README.md)。life.quiet 與 animal.farewellAt 選填。以預估自然壽命判定晚年，獸醫完成現場診察後啟用一園日的提早休息。健康危機與醫療預約獨立，既有壽命不變。跨物種測試以合成時間起點，已有帳本的測試園需逐日 rollLedger。下一批接續家族動作與經營缺口。正式站 0.2.156，真機及正式美術待驗。

### 2026-12-31 · 0.2.163 · 接續 d890294

[蜥腳類休息與視線](docs/field-02163/README.md)。保留原 GLB、時序、AI、存檔。src/cervical.ts 在取樣後處理十二節頸椎與頭部，依物種高度決定沉頸量。src/attention.ts 的回望角度採成長比例與綁定眼高。三種九份實際骨架及休息前後畫面已檢視。下一批接續其他家族動作與玩法缺口。觀景臺、鄰近個體重疊及斜坡、幼體畫面待驗。正式站 0.2.156，真機效能及正式合格仍待驗。

### 2026-12-31 · 0.2.164 · 接續 7d24993

[雙格商店後門卸貨](docs/field-02164/README.md)。world.ts 由後場方向推算員工道，relay、courier 與補給員共用送達判定。大園觸控驗證見 tools/dock-touch.mjs。保留原存檔欄位與單格商店。後續驗收多店同時派送負載與長程經營，續作動物及系統雙軌。正式站仍為 0.2.156。

### 2026-12-31 · 0.2.165 · 接續 5732404

[東溪市集園](docs/field-02165/README.md)從更多 → 示範園區開啟。src/expansion.ts 保留雙谷大園，另建 45×45 園區。src/cartPlan.ts 在每次試算內按出發格共用廣度優先搜尋。tools/market-study.mjs 和 tools/market-touch.mjs 覆蓋排程、派送、後勤及遊客。未做 iPhone 實機與新版正式發布。繼續動物家族動作與大型園區經營，保留 107 種候選、0 種正式合格的認定。

### 2026-12-31 · 0.2.166 · 接續 ee308a6

[象群送水](docs/field-02166/README.md)由 src/elephantDrink.ts 混合原有骨架軌道。維持 107 種候選、0 種正式。原版與新版各三個園區共 72 張實景取樣。31 項測試與建置通過，未改存檔或正式站。後續繼續其他家族及園區系統，幼象和牙鼻接觸列入集中驗收。

### 2026-12-31 · 0.2.166 正式發布
原始碼 19e6870 → gh-pages 8ab530f。Pages 52793295248 成功。[驗證與限制](docs/release-02166/README.md)。本次後續提交僅含測試與文件。主線 Goal 2 尚在進行，保留 107 種候選、0 種正式，接續未完成家族、園區系統與手機實機驗收。示範園區和教學均維持自選入口，保護 main、原 GDD 和存檔。Notion 未找到可唯一辨識的專案日誌。

### 2026-12-31（台灣）· 0.2.167
基準 85d5ce4。候選新增「營運 → 環境與設施 → 園區熱圖 → 林蔭避暑」，依四季選用。見 [測試與重現](docs/field-02167/README.md)。正式站維持 0.2.166。下一步查東溪市集園兩區食水可達距離，保留舊園布局，持續雙軌驗收。GDD、main 不變。

### 2026-12-31（台灣）· 0.2.168
基準 2e30ca1。[高溫食水動線](docs/field-02168/README.md) 原東溪園高溫 4 組開局 1800 刻最低健康 100，植樹繞行 98.4。動物 → 動物清單 → 活動紀錄，橫向可捲到飲水列。舊園既定首趟仍可能受傷。八檔回歸 375 項通過，未跑完整發布回歸。下一輪接續家族動作與大型園區多個體動線，保留 GDD 和 main。正式站 0.2.166。
