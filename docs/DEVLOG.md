# 霧溪谷開發日誌
## 2026-12-28（台灣）0.1.0，Goal 1 開發候選
- 以 b10aa22 的 README 為基準，附件逐位元保存至 GDD.md。Notion 索引與 ECS、NavMesh、VAT、GOAP/BT、Infinigen、Blender 摘要已讀。採固定步進、格網導航、需求排序、Blender 背景匯出。精細導航網格、VAT 及 Infinigen 尚未驗證。
- src/world.ts 權威模擬。src/view.ts Babylon.js。src/main.ts 建園、營運、追蹤與存檔入口。tools/river.py 灣鱷試作。免費素材條款見 ASSET_CREDITS。
- 早期建置整包 Babylon 轉換逾兩分鐘，已改 Vite 建置時用 esbuild 預先打包。GLB 首次吻端浮點越界已修。WebGL2 初版點擊逾時，後續調整樹冠、靜態合併、平衡畫質與動物避讓。未達真機與正式美術驗收。

## 2026-12-29（台灣）
- 觸控空地到消費與讀檔比對通過。增加版本與輸入驗證、匯出匯入及自動檔接續、程序風聲與操作聲。錄影、畫面及缺口見 QUALITY。未合併、未部署。
