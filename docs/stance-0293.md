# 象、熊與蜥腳類上下坡 · 0.2.93

從「存檔」進入亞洲象等示範園，在「地景」將相鄰空草地升高一級，追蹤走過坡面的動物。四腳各自取樣腳下地面，身軀仍在上坡時，踩上平地的腳掌可先放平。無需換存檔或重載模型。

[同鏡位對照](stance-0293.jpg) 由上至下為亞洲象、棕熊、歐羅巴龍。每列左兩格為 0.2.92 上下坡，右兩格為本版同時點。[其餘六種](stance-family-0293.jpg) 依下表順序，左上坡、右下坡。[逐掌量測](stance-0293.json) 以毫米記錄，每格負值代表陷入草地。

## 同路徑比較

|代表種|前版最深穿地 mm|本版最深穿地 mm|超過 30 mm 的掌次（原 → 新）|
|---|---:|---:|---:|
|亞洲象|82|14|15 → 0|
|棕熊|26|5|0 → 0|
|歐羅巴龍|55|4|7 → 0|
|臺灣獼猴（對照）|0|0|0 → 0|

|同族擴測，僅本版|最深穿地 mm|四腳同時離地的最大間隙 mm|
|---|---:|---:|
|非洲草原象|26|0|
|長毛象|20|21|
|亞洲黑熊|5|0|
|洞熊|5|0|
|馬扎爾龍|14|1|
|阿馬加龍|34|0|

src/plant.ts 保留原本的水平足鎖與兩段腿部反向運動學。原本只計算足骨中心垂直差，寬掌隨身體傾角陷入平地。現在於足鎖後的位置取樣前後左右及中心，按骨架與成長縮放設定半徑，校正掌面法線與邊緣高度。抬腳時逐步釋放。沒有變更 GLB、步速、碰撞格或模擬。

## 重現

在 c483b65 和本版分別 npm run build、npm exec vite preview -- --port 4363。兩次都用本版工具，前版輸出指定 /tmp/stance-pad0，本版指定 /tmp/stance-pad1。擴測只跑本版。

```sh
OUT=/tmp/stance-pad0 URL=http://127.0.0.1:4363 node tools/stance-grade.mjs
OUT=/tmp/stance-pad1 URL=http://127.0.0.1:4363 node tools/stance-grade.mjs
EXTENDED=1 OUT=/tmp/stance-pad1 URL=http://127.0.0.1:4363 node tools/stance-grade.mjs
EXTENDED=1 node tools/stance-report.mjs /tmp/stance-pad0 /tmp/stance-pad1
```

- Chromium SwiftShader 640×382，使用測試入口從示範園保留一隻成體，必要時拆除 80 格食臺，升高 81 格，指定 82 → 81 → 80 起始路線，再由 tick 推進。實際渲染器每種檢視 12 幀，候選版 120 幀、480 次足掌取樣。未驗收玩家觸控整地、原速全段及 iPhone。
- 第一輪發現以最近關節分區會混入鼻尖或尾端，故棄用。表內新舊均取第一骨骼權重索引為 Foot 的蒙皮頂點，依 X 5 mm、Z 約 33 mm 分箱取最低點，與 terrain.soil 比較。這是近似量測，未涵蓋所有腳趾、足底滑移、轉彎、幼體、中遠景及尾鼻接觸。不得以此推定正式美術合格。
- node --test --test-concurrency=2 test/{bears,elephants,sauropods,primates,climb}.ts test/skin.mjs 通過 6 檔，0 失敗，0 跳過。建置、[靜態檢查](static-0293.json) 通過，未重跑發布全套與效能長測。
