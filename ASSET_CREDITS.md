# 素材與視覺基準
- public/grass.jpg，Rob Tuytel，Aerial Grass Rock，1k diffuse，原檔。https://polyhaven.com/a/aerial_grass_rock ，https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/aerial_grass_rock/aerial_grass_rock_diff_1k.jpg ，https://polyhaven.com/license CC0，商用改作及再散布可，不強制署名。地表 UV 分區與引擎調色。
- public/river.glb，本專案原創，tools/river.py，Blender 4.3.2 背景匯出。1 m，頭朝 +X，13 骨，49 格循環，背甲、齒列、眼睛、色彩與形態手工參數化。測試中，待解剖與近距離動態審查。無外部模型。由根目錄執行 blender -b -t 3 -P tools/river.py。
- 原創建築、人物及植物由 src/view.ts 建立，仍為測試資產。
- 引擎與載入器 Babylon.js 9.40.0 Apache-2.0，https://github.com/BabylonJS/Babylon.js 。其他套件見 package-lock.json。

## 美術方向
霧溪谷以濕潤河岸、低彩度蕨綠、木構和淺米石步道形成尺度。暖銅色為人造服務節點，墨綠與米白為資訊介面。近景須能辨別眼瞼、吻線、齒列、趾爪與背部骨板，水線貼合軀幹。以全園、側逆光、步態、飲水和黃昏同機位比對。驗收時檢查腳掌滑動、關節、接觸陰影、粗糙度差異、幼體比例與遠近切換。

## 2026-12-29 素材迭代
- public/river-far.glb 由相同曲面輪廓低取樣輸出，保留尾段骨骼。首次自動簡化造成尾部遺失，已捨棄該檔。近遠尺寸、骨數、三角面及雜湊見 docs/assets.json。
- public/sail.glb 和 sail-far.glb 為自行建模的異齒龍美術研究。化石尺度、異形齒與背帆參考 [Encyclopaedia Britannica](https://www.britannica.com/animal/Dimetrodon)。沒有取用該站圖像或程式素材。合弓類，非恐龍。背帆斑紋、皮色、軟組織、動作和 4 m 個體為推測。與灣鱷目前仍共用四肢拓撲規則，不能列作獨立骨架模板通過。
- Blender 4.3.2，兩段式四肢 IK 離線烘焙。每個 GLB 一條 24 fps 動畫，原始影格 1–49 陸行、51–99 游動、101–149 休息、151–199 進食、201–249 飲水。異齒龍不播放游動區段。仍需動物解剖、接地、混合與水線審核。
- 原創程序樹枝與草葉、岸石、漣漪、陣雨和腳本風聲、建造敲擊聲。遊戲截圖及無聲錄影為本專案 Chromium 執行輸出。未取用外部音樂。

重建素材並核對清單

```sh
for species in river sail; do
  for lod in near far; do
    SPECIES=$species RIVER_LOD=$lod blender -b -t 3 --python-exit-code 1 -P tools/river.py || exit 1
  done
done
node tools/lint.mjs > docs/assets.json
```
