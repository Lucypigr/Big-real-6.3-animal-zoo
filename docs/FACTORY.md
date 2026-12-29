# 生物資產批次製作

## 鮭科
前置環境沿用 Blender 4.3.2、Node 24、Python、NumPy、SciPy 與 Pillow。執行 npm ci。調整 src/salmonids.json，保留已發行的物種名及資源鍵。長度單位為米，速度是每秒格數，stride 為擺尾週期的前進距離。背側、體側、腹側與斑點使用 sRGB 0–255，鰭色使用線性值。參數是代表個體和遊戲設計值。只適用於相同鰭配置、上下顎和泳姿的鮭科魚體。跨骨架家族先驗證關節與行為。

1. 執行 python3 tools/school.py。依固定種子產生色斑、法線及粗糙度。依物種重建截面、下顎、脂鰭、尾叉、胸鰭根與骨架尺寸。共用 11 骨和五段動作時序。三種 LOD 在暫存目錄完成後核對 GLB 結構、骨名、動畫、材質、尺寸及面數。失敗時保留 public 舊模型。檔案輸出及雜湊見 docs/assets.json。重建全庫使用 sh tools/export.sh。
2. npm test，npm run build。啟動本機靜態伺服器。URL 指建置網址，node tools/shoal.mjs 逐池檢查材質及游動。FISH=虹鱒 node tools/play.mjs 以觸控建園測消費、補料和重載。更換 FISH 可跑其他魚。原始畫面存於 /tmp。每批保留一組新舊輪廓和動作，集中修正，不為相同內容反覆錄影。
3. 正式驗收另查近景解剖、動作連續性、與水面和餌料的接觸、生命階段及手機實機。新增物種不可只改顏色。

## 鳥類
node tools/flight.mjs 離線解壓固定來源六段動作，嚴格比對節點、親緣和關節順序，再重編 GLB 存取索引。blender -b -t 1 --python-exit-code 1 -P tools/flight.py 生成 generated/flight.blend，移除匯入輔助網格。55 骨，前向為 Blender -Y。腳本 refit 以兩肩為固定點改變翼段長度，保留關節方向。逐幀檢查三組翼長。docs/flight.json 的 span 是兩翼尖骨頭間距。動作含髖部高度，後續飛行高度不可重複加入。需另製原創羽翼表面、驗證折翼、地面動作、圍網與起降。鳥類未放入可引進清單。

## 取捨
- 重新查詢 Poly Haven 模型索引，animal、bird、fish 分類未找到合適模型。只保留既有授權地表。
- [Infinigen](https://github.com/princeton-vl/infinigen/tree/3a33ea7191a9cece395eb572ee6136643b3c2a80/src/infinigen/assets/objects/creatures) 有魚、鳥與身體曲線資料。主庫 BSD-3-Clause，僅檢查官方索引與授權，未匯入或宣稱其所有資產皆可用。已具備能直接接入既有食物與骨架系統的魚體，優先沿用。鳥類優先使用可離線取得起降動作的 Mesh2Motion。
- Mesh2Motion 基礎鳥模型 2,166 三角面與色票貼圖，未用於成品。只採用核對過的骨架與動作。變體另有各自授權，未使用。
