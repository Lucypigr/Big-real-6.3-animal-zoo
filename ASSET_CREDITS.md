# 素材與視覺基準
- public/grass.jpg，Rob Tuytel，Aerial Grass Rock，1k diffuse，原檔。https://polyhaven.com/a/aerial_grass_rock ，https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/aerial_grass_rock/aerial_grass_rock_diff_1k.jpg ，https://polyhaven.com/license CC0，商用改作及再散布可，不強制署名。地表 UV 分區與引擎調色。
- public/river.glb，本專案原創，tools/river.py，Blender 4.3.2 背景匯出。1 m，頭朝 +X，13 骨，49 格循環，背甲、齒列、眼睛、色彩與形態手工參數化。測試中，待解剖與近距離動態審查。無外部模型。由根目錄執行 blender -b -t 3 -P tools/river.py。
- 原創建築、人物及植物由 src/view.ts 建立，仍為測試資產。
- 引擎與載入器 Babylon.js 9.40.0 Apache-2.0，https://github.com/BabylonJS/Babylon.js 。其他套件見 package-lock.json。

## 美術方向
霧溪谷以濕潤河岸、低彩度蕨綠、木構和淺米石步道形成尺度。暖銅色為人造服務節點，墨綠與米白為資訊介面。近景須能辨別眼瞼、吻線、齒列、趾爪與背部骨板，水線貼合軀幹。以全園、側逆光、步態、飲水和黃昏同機位比對。驗收時檢查腳掌滑動、關節、接觸陰影、粗糙度差異、幼體比例與遠近切換。
