# 萬物紀元 · BIOSPHERE ERA
繁中、單機、瀏覽器 3D 園區經營。0.1.5 為 Goal 1 工程候選，尚未通過正式美術與效能驗收。

[轉身前後對照](docs/stride-015.mp4) · [錦鯉池實錄](docs/koi.webm) · [錦鯉進食](docs/koi-meal.jpg) · [深池](docs/deep.jpg) · [食臺](docs/feed-96.jpg) · [全園](docs/park.jpg) · [灣鱷](docs/river-pbr.jpg) · [異齒龍](docs/sail-pbr.jpg) · [黃昏](docs/evening.jpg) · [陣雨](docs/rain.jpg) · [實錄](docs/river.webm) · [靜態建置](docs/field-0.1.5.zip)

錦鯉需要相連的同高池塘。從「照護」放入錦鯉，每尾 $180，岸邊設同高食臺。保留空水道，三尾建議分兩岸投餌。

## 開始
使用 Node 24 及 npm ci 安裝 package-lock.json 指定版本。npm run build 產生 dist，npm exec vite preview 提供本機 HTTP。或將靜態建置 ZIP 解壓後在該目錄執行 python3 -m http.server 8000，開啟 http://localhost:8000/。直接雙擊 HTML 會受模組和資源載入限制。

1. 初次進入示範園，單指或滑鼠拖曳旋轉，滾輪或雙指縮放，雙指平移，桌機 WASD 平移。「追蹤」切換個體，「全園」結束跟拍。
2. 「存檔」可改用二疊紀園觀察異齒龍，選「錦鯉池」再按「追蹤」觀察游動與靠岸進食，也可選空地新園。切換前會先備份。「營運」提供分級畫質、環境音和陣雨預覽。暮色為手動光照切換。
3. 在空地從南側入口往北鋪兩格步道，盡頭放觀景臺，旁邊接茶屋。以圍欄圍出一區，讓動物可走到臺前三格內。地景放池塘，照護放食臺，選物種點空地。異齒龍在岸上飲水，和灣鱷分區。
4. 營運選「建園指引」可重看進度。完成準備後選開園。遊客在有動物可見時入場，排隊觀看並前往有貨茶屋消費。點設施看存量。照護 → 補料，再點食臺或茶屋。補給員會定期採購。治療要點選健康受損個體所在格。
5. 進度保存在同一瀏覽器、同一來源。甲乙兩槽各保留上一版。換裝置或更換網址前先匯出 JSON。請保留原始檔。

## 驗證與限制
npm test、npm run lint:assets、npm run build。自動化命令見 [HANDOFF.md](HANDOFF.md)。更多設計與分階段缺口見 [GDD.md](GDD.md) 與 [QUALITY.md](QUALITY.md)。目前三個試作物種，分用四足與魚類骨架，正式通過 0/8。攝影機偶有遮擋。繁殖、科研、完整員工與危機等系統尚未完成。軟體渲染的固定全園與移動追蹤效能不同，無 iPhone 實測。
