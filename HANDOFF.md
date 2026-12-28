# Goal 1 · 霧溪谷 0.1.0
基準 Lucypigr/Big-real-6.3-animal-zoo main b10aa22d6aed02239f0c2c93429c4a9448cb0daf，候選 goal1，取 git rev-parse HEAD 確認現行版本。附件 SHA256 bd1cddd5994596357ca601181f646f3237f6514670407c50c7251e446edf397d。請讀 AGENTS、GDD、QUALITY 和 ASSET_CREDITS。不可覆寫 main、跨專案或花費。未發布。

Node 24.22.3，npm ci，npm test，npm run build，npm exec vite preview。自動化使用 /usr/bin/chromium，localhost:4173。node tools/play.mjs 以觸控建園，node tools/measure.mjs 量 60 秒，node tools/bench.mjs 量合成負載。node tools/record.mjs 另需 Playwright ffmpeg。不要把軟體渲染數字視為真機。

首頁示範園，單指轉向、雙指縮放平移、追蹤切換個體。存檔 → 空地新園，入口正前連步道與觀景臺，旁接茶屋，臺前三格內設食臺、水和灣鱷，圍欄限制活動，營運 → 開園。暖色按暮色。觀景臺按格距判斷，未含遮擋。補給員目前定時補貨，沒有步行實體。

下一步先改善近景、IK 與幀時間，補足史前與不同移動域，逐一驗收 8 種。手持裝置與主觀審查未取得。GDD 其餘缺口詳見 QUALITY。不得進入 Goal 2 或宣稱正式完成。
