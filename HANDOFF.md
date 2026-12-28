# Goal 1 · 霧溪谷 0.1.0
基準 Lucypigr/Big-real-6.3-animal-zoo main b10aa22d6aed02239f0c2c93429c4a9448cb0daf，候選 goal1，取 git rev-parse HEAD 確認現行版本。附件 SHA256 bd1cddd5994596357ca601181f646f3237f6514670407c50c7251e446edf397d。請讀 AGENTS、GDD、QUALITY 和 ASSET_CREDITS。不可覆寫 main、跨專案或花費。未發布。

Node 24.22.3，npm ci，npm test，npm run build，npm exec vite preview。自動化使用 /usr/bin/chromium，localhost:4173。node tools/play.mjs 以觸控建園，node tools/measure.mjs 量 60 秒，node tools/bench.mjs 量合成負載。node tools/record.mjs 另需 Playwright ffmpeg。不要把軟體渲染數字視為真機。

首頁示範園，單指轉向、雙指縮放平移、追蹤切換個體。存檔 → 空地新園，入口正前連步道與觀景臺，旁接茶屋，臺前三格內設食臺、水和灣鱷，圍欄限制活動，營運 → 開園。暖色按暮色。觀景臺按格距和格網視線判斷，未精算模型遮擋。補給員目前定時補貨，沒有步行實體。

下一步先改善近景、IK 與幀時間，完善史前重建與不同移動域，逐一驗收 8 種。手持裝置與主觀審查未取得。GDD 其餘缺口詳見 QUALITY。不得進入 Goal 2 或宣稱正式完成。

## 第二輪 2026-12-29
前一候選 f9d9f5ebad7c6646d8527c19c2a1c7f00ea03a08。新候選產物 docs/field-0.1.0.zip，解壓以 HTTP 服務執行。主程式 era.js 的 SHA256 為 7ad9d871986fe22b52e0d6f06bf77d78a7310a8851a4802b179cea633cfd6679。私有雲端預覽僅服務 dist。未合併 main，未啟用 Pages、CI。未識別可寫入的專案 Notion 日誌，請保留 docs/DEVLOG.md 增量。

存檔 → 二疊紀園可觀察推測復原的異齒龍。營運 → 陣雨與畫質、環境音。npm run lint:assets 驗證四個 GLB，node tools/permian.mjs 試玩史前園，node tools/gpu.mjs 驗證圖形 API。影像和測試證據見 QUALITY。8 個物種尚未驗收，2 個已接線。角色近景缺 PBR 紋理、年齡變化、足底滑步校正及獨立解剖查核。硬體與內容品質皆需改善。

程式、素材、ZIP、動態紀錄基準為 [1e070b0](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/1e070b01eb701938bd9936ba08a823bfa0a0923b)，已回讀遠端 goal1。後續純文件提交不影響此建置。ZIP 解開後 10 個檔案逐位元符合 dist。最終手機觸控模擬案例及效能記錄見 QUALITY。GitHub main 未動。Notion 以「萬物紀元」及「BIOSPHERE ERA」均未找到同名專案日誌。不得把本案寫入《池畔手記》。
