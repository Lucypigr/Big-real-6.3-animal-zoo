# 熊、象、獼猴與淡水龜的停步過渡 · 0.2.101

「存檔」選棕熊園、非洲草原象園、臺灣獼猴園或巴西龜園，按「追蹤」。觀察動物接近食臺，到站收腿並開始進食。

四個家族的匯出動畫都會移動關節原點。原本由行走轉到停步時，熊、象和獼猴只有髖部位置參與過渡，四肢直接跳到新位置。淡水龜的腳和脖子也有類似問題。現在局部位置和旋轉一起過渡，動作中斷時銜接當前姿勢，髖部只混合一次。切換遠近網格時先按名稱接續姿勢。沿用原本 2.6 個模擬步的時間，不改動路徑、進食事件、骨架或 GLB。

## 實景取樣

以 Chromium、SwiftShader、480×292 觸控模擬操作示範園及追蹤按鈕，暫停後用實際模擬推進，固定近景鏡頭並逐步繪製八幀。[畫面對照](transition-02101.jpg) 每種上排 0.2.100、下排 0.2.101，依序列出第 0、1、3、4、7 幀。[各步原始量測](transition-02101.json) 每隔 0.1 模擬秒取樣，記錄相鄰幀各關節相對父節點的局部位置差，乘上顯示比例後取最大值，四捨五入為毫米。未量測對地滑移或真機幀率。

代表種 | 停步首段舊 | 新 | 七段最高舊 | 新
---|---:|---:|---:|---:
棕熊|145|0|145|77
非洲草原象|218|0|218|117
臺灣獼猴|52|0|52|28
巴西龜|10|0|10|5

## 重現與限制

使用 0.2.100 及本版各自的 Vite preview，將 URL 指向對應入口。兩次量測使用本版工具。

```sh
GROUND=1 OUT=/tmp/anim-before node tools/transition.mjs
GROUND=1 OUT=/tmp/anim-after node tools/transition.mjs
GROUND=1 node tools/transition-report.mjs /tmp/anim-before /tmp/anim-after docs/transition-02101
```

test/transition.ts 讀取四個新增家族與六個既有恐龍家族的 90 個 GLB，使用真實關節名稱和受控位移檢查動作中斷、三階銜接、混合曲線與最後到位。錦鯉維持原有動作。四組新增家族各三種，只有表中四種看過此次近景實際動作。其餘八種、幼體、轉身與足底接觸待分別驗收。未重跑發布全套、60 秒或 15 分鐘測試，未驗證 iPhone。無新增素材或授權變動。

TypeScript、Vite 相對路徑建置及[靜態檢查](static-02101.json)通過，286 檔含 270 個既有 GLB。

實景觀察中，熊和象的後腿由行走姿勢逐步收回，獼猴仍會在到站後低頭，巴西龜的足部差異較小，轉頭面向食物仍清楚可見。鏡頭中部分腳掌會被食臺或草料遮住。關節位移改善不代表接觸面都正確。

局部回歸 13 檔通過，失敗及跳過各 0。

```sh
node --test --test-concurrency=2 test/{transition,terrapins,primates,bears,elephants,climb,canopy,hadrosaurs,stegosaurs,dromaeosaurs,sauropods,ceratopsians,ankylosaurs}.ts
```
