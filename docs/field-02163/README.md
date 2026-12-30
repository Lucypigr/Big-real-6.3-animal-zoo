# 蜥腳類休息與回望 · 0.2.163

「更多 → 示範園區」選歐羅巴龍園、馬扎爾龍園或阿馬加龍園。追蹤一隻個體，轉到側面觀察休息。牠會逐漸放低頸部，休息時隨呼吸微動，醒來時再抬起。和同伴交流、回望遊客時，頸部和頭部共同轉動。觀景臺遊客高度固定時，成體與幼體會依各自的眼睛高度調整仰俯。

## 同場景比較

左側為 0.2.162，右側為 0.2.163，均取自開始休息後第 20 個步進。兩側使用相同園區、模擬時間與相機設定。

![歐羅巴龍](europasaurus.jpg)
![馬扎爾龍](magyarosaurus.jpg)
![阿馬加龍](amargasaurus.jpg)

|物種|開始休息的步進|原頭部高度差|新頭部高度差|連續畫面|
|---|---:|---:|---:|---|
|歐羅巴龍|678|1.2112|0.4894|[10 幀](europasaurus-sequence.jpg)|
|馬扎爾龍|780|0.8398|0.3409|[10 幀](magyarosaurus-sequence.jpg)|
|阿馬加龍|668|1.0038|0.4140|[10 幀](amargasaurus-sequence.jpg)|

[完整量測](metrics.json) 使用頭骨 head 與頸根 neck_0 的世界座標高度差，不代表化石實際尺寸。各組第 0、70 步的高度與舊版相差小於 0.001。以模擬時間重新取樣，逐幀重繪漂移小於 0.0001。三組各 10 幀為實際動作取樣，非連續效能錄影。部分視角有同伴、遊客或設施重疊，近距離碰撞及幼體坡地表現仍待驗。

## 驗證方式

Node 24.22.3、Babylon.js 9.40.0。NullEngine 載入三種各三階 GLB，驗證休息曲線正反向取樣、足部矩陣、視線角度、呼吸及姿勢復原。Chromium、SwiftShader 832×496 觸控模擬。瀏覽器透過實際示範園入口載入，使用相同的遊戲 tick 取得飲水、覓食、進食、社交等時點，控制相機並讀取骨架及材質。休息比較另以 demo 建立同樣園區，沿用同一份工具分別在兩個版本上取樣。未以此推論 iPhone 真機幀率。美術仍為候選。

```sh
npm run build
node --test --test-isolation=none test/sim.ts
node --test --test-isolation=none test/sauropods.ts test/transition.ts test/cervical.mjs
npm exec vite preview -- --port 4187 --strictPort
# 另開終端
export URL=http://localhost:4187
OUT=/tmp/meal163 node tools/sauropod.mjs
# 測舊版時以同一工具指向 d890294 的本機建置，OUT 改為 /tmp/neck163before
CERVICAL=1 ONLY=europasaurus,magyarosaurus,amargasaurus OUT=/tmp/neck163after node tools/repose.mjs
node tools/cervical-check.mjs /tmp/neck163before /tmp/neck163after
```

## 觸控入口與既有動作

下圖依序為歐羅巴龍、馬扎爾龍、阿馬加龍，各列由左至右為飲水、覓食、進食、社交。每種另有第二個覓食及進食時間點，合計 18 次取樣。瀏覽器確認載入指定物種、近階骨架、法線、底色、金屬度貼圖，頸末端有隨飲水、行走與進食改變高度。成幼體回望方向使用程式測試，沒有逐一拍攝與遊客互動的畫面。

![三種動物覓食、飲水與社交](feeding.jpg)

本輪 npm run build 成功。test/sim.ts 完整執行 322 項，另三個測試檔 13 項，全部通過，無跳過。視線測試的舊斷言預期所有物種都向上看，依實際眼高改為三種成體向下、幼體向上，並檢查朝向及角度上限。未跑全部 npm test 或正式發布驗收。
