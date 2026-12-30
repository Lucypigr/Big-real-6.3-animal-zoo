# 素材與視覺基準
- public/grass.jpg，Rob Tuytel，Aerial Grass Rock，1k diffuse，原檔。https://polyhaven.com/a/aerial_grass_rock ，https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/aerial_grass_rock/aerial_grass_rock_diff_1k.jpg ，https://polyhaven.com/license CC0，商用改作及再散布可，不強制署名。地表 UV 分區與引擎調色。
- public/river.glb，本專案原創，tools/river.py，Blender 4.3.2 背景匯出。1 m，頭朝 +X，18 骨，五段循環，背甲、齒列、眼睛、色彩與形態手工參數化。測試中，待解剖與近距離動態審查。無外部模型。重建指令見下。
- 原創建築、人物及植物由 src/view.ts 建立，仍為測試資產。
- 引擎與載入器 Babylon.js 9.40.0 Apache-2.0，https://github.com/BabylonJS/Babylon.js 。其他套件見 package-lock.json。

## 美術方向
霧溪谷以濕潤河岸、低彩度蕨綠、木構和淺米石步道形成尺度。暖銅色為人造服務節點，墨綠與米白為資訊介面。近景須能辨別眼瞼、吻線、齒列、趾爪與背部骨板，水線貼合軀幹。以全園、側逆光、步態、飲水和黃昏同機位比對。驗收時檢查腳掌滑動、關節、接觸陰影、粗糙度差異、幼體比例與遠近切換。

## 2026-12-29 素材迭代
- public/river-far.glb 由相同曲面輪廓低取樣輸出，保留尾段骨骼。首次自動簡化造成尾部遺失，已捨棄該檔。近遠尺寸、骨數、三角面及雜湊見 docs/assets.json。
- public/sail.glb 和 sail-far.glb 為自行建模的異齒龍美術研究。化石尺度、異形齒與背帆參考 [Encyclopaedia Britannica](https://www.britannica.com/animal/Dimetrodon)。沒有取用該站圖像或程式素材。合弓類，非恐龍。背帆斑紋、皮色、軟組織、動作和 4 m 個體為推測。與灣鱷目前仍共用四肢拓撲規則，不能列作獨立骨架模板通過。
- Blender 4.3.2，兩段式四肢 IK 離線烘焙。每個 GLB 一條 24 fps 動畫，原始影格 1–49 陸行、51–99 游動、101–149 休息、151–199 進食、201–249 飲水。異齒龍不播放游動區段。仍需動物解剖、接地、混合與水線審核。
- 原創程序樹枝與草葉、岸石、漣漪、陣雨和腳本風聲、建造敲擊聲。遊戲截圖及無聲錄影為本專案 Chromium 執行輸出。未取用外部音樂。

## 0.1.1 近景、地景與角色
- tools/hide.py 原創週期高度場，依物種使用固定種子、不同鱗形密度及皺褶。使用 Python、NumPy 2.3.5、SciPy 1.17.0、Pillow 13.0.0 產生近景切線空間法線與粗糙度，無來源影像。中間檔位於 generated，隨近景 GLB 內嵌。Blender 未提供 Draco，未做 Draco 壓縮。匯出器針對共用貼圖 sampler 有警告，兩張貼圖須再由執行端核對。
- 髖膝足離線 IK，新版每條腿另有腳掌骨。原創趾爪、腳掌、背部及輪廓。直行時以步幅 0.50 m／0.58 m 配合位移。tools/stance.py 讀回 GLB 的踝關節，僅檢查直線平地支撐期，不等同足趾、坡度或轉向接觸審核。
- src/visitor.ts 原創截面曲面、服裝、背包、帽子與關節擺動，近遠兩級實例。src/finishes.ts 程序柏木紋、石磚、招牌與自繪葉飾，字型沿用裝置。src/valley.ts 程序山脊與天空。尚待植物、人物、建築近景品質審查。

重建素材並核對清單

```sh
sh tools/export.sh
blender -b -t 1 --python-exit-code 1 -P tools/stance.py
node tools/lint.mjs | cmp - docs/assets.json
```

## 0.1.2 · 2026-12-29
- 本專案原創紅白錦鯉，tools/koi.py 產生 0.79 m 魚體、鰓蓋、鬚、鰭條與 11 骨蒙皮。tools/hide.py 程序生成色斑、鱗片與法線貼圖，src/pond.ts 生成水底礫石。無外部模型或相片。為觀察用試作，幼體比例及生物學審查待做。
- 原創灣鱷與異齒龍的頭顎已分離，18 骨。三物種均產生近、中、遠三份 GLB，public/{river,sail,koi} 加空字尾、-mid、-far。遠景保留骨架，模型依鏡頭距離載入。共用時間軸包含部分物種不會播放的片段。
- 使用 Blender 4.3.2、Python、NumPy 2.3.5、SciPy 1.17、Pillow 13.0 執行 sh tools/export.sh。執行 blender -b -t 1 --python-exit-code 1 -P tools/articulation.py 回讀，tools/stance.py 驗四足站姿。建置只散布生成資產。素材統計見 docs/assets.json，關節量測見 docs/rigs.json。

## 0.1.4 · 2026-12-29
- 原創木製食臺沿用 src/finishes.ts 雪松紋理。src/provisions.ts 以截面曲線、頂點色和索引建造小魚、顆粒，作為食臺庫存的視覺提示。單一盤面共用一份幾何資料，依現有庫存顯示 0–20 份。食物圖形不計入正式展示物種。
- src/terrain.ts 重建可編輯地表和外圍接縫。沿用原有草地、礫石和鋪面材質。src/valley.ts 共用原始山脊頂點和法線，按角度分區裁切。未導入新第三方資產或計費工具。

## 0.1.5 · 2026-12-29
- 本專案原創動作控制與接地，src/motion.ts、src/plant.ts。沿用 0.1.2 開始使用的九個 GLB，未更動資產與授權。遠景播放既有烘焙動畫，接近時才啟用額外的踝關節修正。未使用外部動作捕捉資料。
- docs/stride-015.mp4 為本專案原創畫面的固定時間取樣對照。tools/stride-film.sh 使用本機 FFmpeg 和 Noto Serif CJK Bold 字型製作標題，影片無音軌。Noto CJK 授權 SIL OFL 1.1，https://github.com/notofonts/noto-cjk ，影片與遊戲均未散布字型檔。

## 0.1.6 · 2026-12-29
- 原創補給員工作帽、服裝、背包飾帶和卸貨動作沿用本專案 src/visitor.ts 的人體分段模型。工作門框、滑軌門扇和開合動作由 src/view.ts 建立。現階段為營運操作驗證用，人物動作仍需近景細修。未引入外部資產或新增費用。

## 0.1.7 · 2026-12-29
- 地景遮蔽圖、曲面碎石坡、岸石與遠樹層級均由本專案程式產生，src/understory.ts、src/bank.ts、src/view.ts。遠樹沿用現有枝葉繪製與種子，岸坡與石頭共用 src/pond.ts 的原創碎石紋理。沒有新外部檔案、授權義務或費用。
- docs/wildlife-017.mp4 為本專案遊戲實景，使用 tools/field-film.mjs 離線取樣 20 Hz，FFmpeg 編碼 H.264，無音軌。動物、動作、地景皆由原專案資料生成，無插補生成影格。

## 0.1.8 · 2026-12-29
- 沿用專案原創灣鱷、異齒龍及既有皮膚貼圖，於 tools/river.py 調整吻部輪廓、鼻孔與上下顎動作，使用 Blender 4.3.2 重匯 river、sail 各三種細節的 GLB。未引入第三方模型或動畫。
- 口中魚體沿用 src/provisions.ts 的盤中魚幾何與配色。src/feeding.ts 依骨架取樣，src/view.ts 以 Canvas 繪製環形水紋。新增費用 NT$0。
- docs/bite-018.mp4、docs/wildlife-018.mp4 取樣自 b85e106 對應遊戲內容。前者 tools/bite.mjs 和 tools/bite-film.sh 組合 6 段動作，後者 tools/field-film.mjs 取樣三種動物。FFmpeg H.264，無音軌。webm 由 Playwright 錄製同版本玩家操作。

## 0.1.9 · 2026-12-29
- 原創異齒龍的推測性眼周色帶、背腹色差、頸部骨架權重與眼部比例由 tools/river.py 產生，延用原始 PBR 貼圖及骨架。斑紋非古生物學證據。岸坡碎石沿用本專案的程序紋理。草葉由 src/view.ts 產生。
- docs/shore-019.jpg 上方為 0.1.8，下方為本版。docs/shore-directions-019.jpg 依序為 +Z、+X、−Z、−X，左至右高、平、低。皆為本遊戲實際渲染。docs/bite-019.mp4 由 tools/bite.mjs 與 tools/bite-film.sh 取樣 190 幀，無音軌。未新增外部素材、費用或授權條件。
- docs/wildlife-019.mp4 使用 tools/field-film.mjs 離線取樣 0.1.9 三種動物 300 幀，FFmpeg H.264，無音軌。補給、錦鯉和全園 webm 由 Playwright 錄製本版實際操作。

## 0.1.10 · 2026-12-29
- public/valley.jpg 直接使用 0.1.9 異齒龍實景錄製時的第 120 號 JPEG 影格。由 tools/field-film.mjs 取樣，未取用外部圖片。啟動畫面以 CSS 漸層及系統字型排版。retry、offline、options、light 四張 0110 圖片是 tools/display.mjs 實際觸控測試截圖。無新增授權或付費服務。
- docs/wildlife-0110.mp4 由 tools/field-film.mjs 離線取樣本遊戲高畫質近景 300 幀，FFmpeg H.264 無音軌。三段 WebM 為 Playwright 實際操作錄影。

## 0.1.11 · 2026-12-29
沿用同一批九個 GLB，休息姿勢和同伴轉頭使用本專案骨架即時計算。docs/encounter-0111.jpg 由 tools/memory.mjs 觸控測試截取。未引入第三方模型、動作或音訊。
- docs/rest-0111.mp4 由 tools/rest.mjs 取得示範園自然觸發動作前後的 WebGL2 畫面，tools/rest-film.sh 使用 FFmpeg 以 10 fps 編碼，無音軌。未使用外部動物影片。
- docs/wildlife-0111.mp4 為 09a3613 自有三種動物 300 幀離線近景，FFmpeg H.264 無聲。三段 WebM 與園區截圖由同版 Chromium 測試重新取得。

## 0.1.12 · 2026-12-29
- tools/river.py 原創曲面，重建 public/river、sail 的近中遠六個 GLB。肩髖延至足踝使用一段連續曲面與多骨骼權重。保留肩髖和軀幹相交的接法、獨立足掌和既有趾爪。新眼框以同一材質的頂點色表現眼瞼與虹膜，亮點是固定造型。灣鱷游動依局部座標收肢。異齒龍帆緣及斑紋屬美術推測，無法由化石證實顏色。
- 沿用原創皮膚法線和粗糙度、Blender 4.3.2 與現有工具。未取得新第三方素材，未啟用 Draco。每份模型仍為一個繪製 primitive。tools/strain.py 讀回關節蒙皮，tools/limbs.mjs 以遊戲引擎取樣，tools/limbs-film.sh 使用 FFmpeg 編碼無聲影像。
- 接地校準重做承重足墊、指節與爪尖截面，與引擎 52 mm 踝高對齊。無新增素材來源或費用。
- docs/changes-0112.jpg 取相同視角的 tools/close.mjs 截圖，上排 0.1.11、下排 0.1.12。docs/limbs-0112.jpg 為步行取樣的第 13 號影格比較。docs/rest-0112.mp4、wildlife-0112.mp4 分別由本版 tools/rest.mjs、field-film.mjs 取樣，遊玩、補給與池塘 WebM 為本版 Playwright 操作錄影。

## 0.1.13 · 2026-12-29
- 原創雙隻觀察鏡頭。docs/pair-menu-0113.jpg、pair-landscape-0113.jpg、pair-portrait-0113.jpg 和 pairs-0113.jpg 由 tools/pair.mjs 取得實際遊戲截圖與並置比較。沿用現有九個 GLB、貼圖和音效，未新增第三方資產或付費服務。
- docs/pair-0113.mp4 由 FILM=1 node tools/pair.mjs 產生的 180 幀 844×390 實景，FFmpeg H.264 20 fps 無音軌。

## 0.1.14 · 2026-12-29
- 原創虹鱒、北極紅點鮭。src/salmonids.json、tools/koi.py、tools/salmon_skin.py、tools/school.py 產生 public/rainbow、char 各三級 GLB。無來源相片。體色和體長代表特定個體，未作生物學認證。docs/salmonids.jpg 及兩張 motion 截圖來自本遊戲。
- tools/avian/ 的 skeleton.glb 和 animations 下的 idle、walk、flap、glide、take-off、land（保留檔名，移至同目錄）來自 [Scott Petrovic 與 Mesh2Motion 貢獻者](https://github.com/scottpetrovic/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/bird)。原始 [CC0 1.0](https://github.com/scottpetrovic/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/LICENSE-CC0.MD) 說明隨附，可商用、改作與散布，無強制署名。離線解壓、合併骨架動作、調整翼長，未使用任何變體模型。
- [meshoptimizer](https://github.com/zeux/meshoptimizer) 0.25.0，Arseny Kapoulkine，MIT。僅建模時解壓，npm 套件含授權，未打入遊戲。

## 0.1.15 · 2026-12-29
- public/kite、sea-eagle、haast 各近中遠三份 GLB。tools/raptor.py、tools/vane.py、src/raptors.json 為原創建模、材質、收翼校正與低頭動作。沿用上節 Mesh2Motion 的 CC0 骨架和六段動作，不含其鳥體模型。未加入外部音樂或圖片。
- [New Zealand Birds Online · Haast’s eagle](https://www.nzbirdsonline.org.nz/species/haasts-eagle) 提供學名、最大翼展約三公尺、比例較大的頭、喙及足爪形態參考。未取用該站重建圖片。2.68 公尺為本作設定，羽色、軟組織與行為皆屬推測。黑鳶和白腹海鵰的尺寸亦為代表個體設定。
- docs/raptors.jpg 與 docs/wings.jpg 為遊戲內 WebGL2 畫面取樣，非真機畫面。

## 0.1.16
src/markings.ts 與 src/growth.ts 為本專案原創體色與比例規則，套用於前述八種試作的三層網格，未新增外部來源。滅絕物種體色為美術推測，時間與比例為遊戲調校。

## 0.1.19 · 霧溪谷濕地
src/coast.ts、src/bank.ts、src/marsh.ts、src/pond.ts 為本專案原創。以共用岸線、分段彎葉、香蒲花序、浮葉及 256² 週期風紋法線貼圖繪製濕地。使用既有 CC0 草地及自製碎石材質，沒有新增第三方資產、API 或費用。示範性植栽不代表已通過植物物種考證。

## 0.1.20 · 2026-12-29
本專案原創生成。tools/cavity.py 的短距離遮蔽烘焙套用於八種動物。tools/hide.py、tools/vane.py 產出鱗甲、羽枝、覆羽和對應的 PBR 圖層，嵌入 public 的近中距 GLB。tools/skyprobe.py 以解析天空、地表和林線函式產生 public/valley.env，無外部 HDR 影像。猛禽骨架和動作沿用上列 Mesh2Motion 來源及條款。未新增外購或外部生成服務。

## 0.1.21 · 2026-12-29
下列四張原始 1k JPG 以 [Poly Haven CC0](https://polyhaven.com/license) 取得，允許商用、修改、再散布，免強制署名。匯入時逐檔比對 Poly Haven files API 的 md5 與檔案來源，僅改檔名，色調與取樣比例在 src/groundCover.ts 調整。
- [Grass Ground](https://polyhaven.com/a/grass_ground)，Charlotte Baglioni。public/grass_ground.jpg [基色](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_ground/grass_ground_diff_1k.jpg)、public/grass_ground-n.jpg [法線](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grass_ground/grass_ground_nor_gl_1k.jpg)。可編輯地面，每 2.51 m 重複。林外保留 Rob Tuytel 原空拍圖。
- [Grassy Cobblestone](https://polyhaven.com/a/grassy_cobblestone)，Charlotte Baglioni 攝影、Dario Barresi 處理。public/grassy_cobblestone.jpg [基色](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grassy_cobblestone/grassy_cobblestone_diff_1k.jpg)、public/grassy_cobblestone-n.jpg [法線](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/grassy_cobblestone/grassy_cobblestone_nor_gl_1k.jpg)。步道及公共設施鋪面，每 2 m 重複。
- 木架、斜撐、金屬立縫屋面、遊客服飾與背包細節為本專案生成，沿用既有建築材質與角色網格生成方式。

## 0.1.22 · 2026-12-29
遊客沿用現有服裝和分段網格，步幅改由平面移動距離驅動。交會截圖為本專案引擎輸出。沒有引入第三方素材或服務。

## 0.1.23 · 2026-12-29
原創四足軀幹、尾嵴、肢體截面與牙列見 tools/river.py。原創猛禽腿羽、跗蹠、趾節與爪見 tools/raptor.py。tools/perch.py 以已記錄的 Mesh2Motion CC0 鳥類骨架與動畫為基礎，保留上身與上腿動作，重算骨盆位移、下肢關節與趾部姿態。未匯入來源模型。異齒龍與哈斯特鷹的軟組織、色彩、步幅和姿態屬推測重建。未增加付費素材或服務。

### 0.1.24
八景園配置、營運資料與實景截圖為本專案產出。src/estate.json 由 tools/estate.mjs 執行四期藍圖及實際園區模擬生成。沿用原模型及材質，無新增外部素材或費用。

### 0.1.25
src/habitat.ts 圍欄內緣岩石、葉叢、src/grain.ts 岩紋與樹皮是原創的固定種子程序幾何與紋理，於開園及改建時整合既有地景。對照與追蹤截圖由本專案 Chromium 實景擷取。無新增外部素材、授權或費用。

### 0.1.26
沉水草、卵石與動態水波由本專案 src/shallows.ts、src/wake.ts 生成。水下斜坡重用原有程序碎石貼圖。實景為本專案八景園的 WebGL2 渲染。沒有新增第三方授權或費用。

0.1.27 · 黑鳶、白腹海鵰與哈斯特鷹共九個 GLB。tools/raptor.py 與 tools/vane.py 的羽片、羽軸及斑紋為專案原創。沿用已列出的 Mesh2Motion 鳥類骨架及動作來源。史前種羽色和軟組織屬美術推定。未新增第三方資產或付費服務。

0.1.28 · src/meadow.ts 的彎曲草葉、八套棲地色彩和覆蓋分布，src/finishes.ts 的編號牌圖集及木框由本專案製作。編號以裝置字型繪製，無另行散布字型。地面沿用上列兩組 Poly Haven 掃描材質，調整草地色彩及分區陰影。未新增下載、付費服務或第三方授權義務。

0.1.29 · 錦鯉、虹鱒、北極紅點鮭各三個 GLB。tools/koi.py 生成眼窩、虹膜、鼻孔、漸進顎部權重與新胸鰭。tools/salmon_skin.py 接替 tools/hide.py 的錦鯉部分，程式原創斑紋、鱗片和圖集。採既有 Blender 4.3.2、NumPy、SciPy、Pillow 工序。未新增外部模型、圖片、服務費或授權義務。食性文字提供遊戲背景，史前食性標為推定。

## 0.1.30 灣鱷與異齒龍
專案原創 tools/river.py、tools/hide.py 產生 public/river 和 public/sail 三段 GLB。沿原骨架調整甲片、色斑、帆紋、中距法線與材質貼圖。異齒龍軟組織及顏色為藝術推定。未引入外部模型、貼圖、生成服務或額外授權。

## 0.1.33 林地與建築
沿用已收錄的 Aerial Grass Rock（public/grass.jpg）及原創木紋。src/understory.ts 依外層樹木位置生成 256×256 林下遮蔽圖，src/view.ts 使用第二組 UV 疊加。設施在同一張木紋貼圖上使用頂點染色，另保留金屬、招牌及半透明材質的獨立處理。無新增外部素材或費用。

## 0.1.34 四足連續表皮
專案原創 tools/girdle.py 接合演算法與 tools/river.py 眼眶、足墊、趾節和爪，套用 public/river、public/sail 三段 GLB。沿用專案原創色彩、PBR 貼圖、骨架與步態。異齒龍軟組織、眼睛和趾節比例為藝術推定。未引入外部模型、貼圖或額外費用。

## 0.1.36 · 園區聲景
專案原創 src/foley.ts、src/sound.ts、src/soundscape.ts。以濾波雜訊、短脈衝與衰減共振製作風、雨、腳步、振翅、水花、飲水、咬食、杯具及木槌，使用 Web Audio 合成。docs/sound-0136.m4a 為本遊戲 Chromium 輸出轉 AAC。無外部音訊、音樂、動物實錄、付費服務或新增署名義務。

## 0.1.37 · 魚類頭部
錦鯉、虹鱒及北極紅點鮭沿用原創骨架與動作。tools/koi.py、tools/salmon_skin.py 新增原創鰓蓋起伏與凹槽、鮭科嘴角貼圖，輸出至 public/koi、rainbow、char 的 GLB。src/portrait.ts 使用各模型綁定姿勢。猛禽沿用前述授權與原創表皮。本次未新增外部資產或費用。

0.1.40 · 八物種的體色、斑紋遮罩與遊戲遺傳規則由本專案於 src/pigment.ts、src/markings.ts 實作，使用既有模型和 PBR 材質。異齒龍與哈斯特鷹為美術推定。無新增第三方素材、生成服務或費用。

0.1.42 · src/meadow.ts、src/tread.ts 的草葉分布和受力變形為專案原創。沿用原動物骨架與植被材質，未新增外部資產、服務或費用。

0.1.44 · 本專案原創 public/alluvium.jpg，執行 python3 tools/alluvium.py 以 NumPy、SciPy、Pillow 和固定種子生成，無外部影像輸入。供池岸、池底、岸石共用。無新增署名義務或費用。

0.1.45 · src/repose.ts 的眼瞼曲面、眨眼時序和頸部休息動作由本專案原創。沿用已列明的猛禽骨架、動作來源與原有四足骨架。哈斯特鷹及異齒龍的休息特徵為美術推定。無新增第三方素材、生成服務或費用。

0.1.46 · 猛禽站位、啄取與吞嚥動作由專案於 src/peck.ts、src/view.ts 原創。沿用既有猛禽骨架及動作、src/provisions.ts 的餌魚與原木材質。哈斯特鷹動作為美術推定，未加入外部資產、付費服務或新署名義務。

0.1.50 · src/lens.ts 的遠景取樣著色器、src/meadow.ts 的草葉形狀及著色為專案原創。色調映射使用專案已安裝的 Babylon.js 9.40.0 ImageProcessingConfiguration 內建 KHR PBR Neutral，沿用既有套件授權。文件照片由遊戲畫布輸出，沿用本檔記錄的素材與骨架來源。無新增外部素材、依賴或費用。

### 2026-12-29 · 0.1.51
黑鳶、白腹海鵰、哈斯特鷹三階 GLB 的初級飛羽由本專案原創。src/raptors.json 定義各自的扇形與後掠，tools/raptor.py 生成羽片、繫結及收翼變形。哈斯特鷹外形為推測復原。沿用已列的 Mesh2Motion 骨架與動作，沒有新增外部素材。docs/fan-0151.jpg 和 flight-0151.jpg 為遊戲實景對照。

### 2026-12-29 · 0.1.53
園界坡地、帶根部的樹幹及枝條配置為本專案原創程序幾何，來源 src/terrain.ts、src/canopy.ts、src/view.ts。沿用既有地表貼圖、枝葉紋理生成與材質，無新增外部資產。canopy-0153.jpg、tracking-0153.jpg、canopy-touch-0153.jpg 為本專案渲染對照。

### 2026-12-29 · 0.1.54
src/littoral.ts 岸石與莎草、src/habitat.ts 折面葉片、src/bank.ts 濕岸著色及 src/view.ts 水面反射調整為專案原創。沿用已列之 valley.env、礫石、土壤與程序紋理，無新增外部授權或費用。shore-0154、deck-0154、tide-0154、tide-light-0154 為遊戲渲染取樣。

### 2026-12-29 · 0.1.58
黑鳶、白腹海鵰、哈斯特鷹的曲面、眼周色帶、頭頸胸覆羽及法線生成為本專案原創。來源 tools/raptor.py 和 src/raptors.json，輸出 public 下 kite、sea-eagle、haast 各三階 GLB。沿用原創 vane 圖集及已列的 Mesh2Motion Avian 骨架和動作。哈斯特鷹色彩與覆羽為推測復原。無新增第三方素材或費用。

0.1.59 · 2026-12-29 · 本專案原創，沿用四足家族既有來源與權利。tools/river.py、tools/hide.py 生成 public/river、sail 三級 GLB 的環形表皮貼圖、唇色、鼻緣和凹陷暗面。鼻部為美術推演，未模擬鼻腔內部。未新增外部授權或費用。

0.1.60 · 2026-12-29 · 專案原創地表配色與鄰水漸層，沿用既有 grass_ground 掃描圖及權利，執行時寫入原有遮蔽圖。無新增第三方素材。

0.1.62 · 2026-12-29 · 本專案原創的隊列轉向、單臂伸手動作與設施剖視，沿用 src/visitor.ts、view.ts 和 pavilion.ts 的人體、杯具及建物。無新增外部素材或費用。

0.1.63 · 2026-12-29 · src/groundShadow.ts 依既有骨架與體長原創投影參數，沿用園區內建徑向遮蔽圖。沒有新增外部素材、授權或費用。

## 0.1.66 · 2026-12-29 · 北極茴魚
- Thymallus arcticus。原創網格、鰭條、鱗紋、頂點色與 PBR 圖集，沿用專案 11 骨魚類模板、動作與材質流程。tools/dorsal.py、koi.py、salmon_skin.py，src/salmonids.json，Blender 4.3.2。public/grayling.glb、grayling-mid.glb、grayling-far.glb 用於追蹤、引進與池景。無新增授權義務和費用。
- 外形參考 [Alaska Department of Fish and Game · Arctic Grayling](https://www.adfg.alaska.gov/index.cfm?adfg=arcticgrayling.main) 的物種描述與[實拍](https://www.adfg.alaska.gov/static/species/speciesinfo/arcticgrayling/images/arctic_grayling1_gryska.jpg)，查閱於 2026-12-29。僅觀察形態與色斑分布。未收錄或取樣相片、未複製第三方模型。截圖及 MP4 出自本專案實際渲染。

## 0.1.67 · 2026-12-29 · 馬科動作工序
- [Scott Petrovic 與 Mesh2Motion 貢獻者](https://github.com/scottpetrovic/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/horse)，[CC0 1.0](https://github.com/scottpetrovic/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/LICENSE-CC0.MD)，允許商用、修改與再散布。原始說明保留於 tools/equid/LICENSE-CC0.MD。
- tools/equid/ 中 skeleton.glb 以及從 animations/ 移入的 idle、walk、trot、run、eating、sleep、lay-to-idle、turn-left、turn-right 各 GLB，逐檔核對該提交的 Git blob ID。無模型網格。tools/rig-library.mjs 離線解壓並重編索引，由 tools/equid.py 產生本機 Blender 動作庫。未引入 horse/model.glb 或任何 variations，無額外費用。玩家建置包不含馬科工序輸入。

## 0.1.68 · 2026-12-29 · 普氏野馬
- Takhi。專案原創體型截面、骨權重、蹄、耳、眼、鼻、鬃尾、沙色背線、幼體變化、短毛色彩與微法線、粗糙度及乾草食臺。tools/steppe.py、tools/dun.py、src/provisions.ts。輸出 public/takhi{,-mid,-far}.glb。
- 取用前節固定版本 Mesh2Motion 馬科 CC0 骨架及 walk、trot、idle、eating。重取樣並混合進食及飲水，另有即時接地調整。無外部馬匹網格或貼圖。飲水為改編動作。
- 外形觀察參考 Smithsonian’s National Zoo 的[物種說明](https://nationalzoo.si.edu/animals/przewalskis-horse)與[實拍](https://nationalzoo.si.edu/sites/default/files/animals/przewalskiswildhorse-001.jpg)，照片未隨附、未用作材質。

## 0.1.70 · 2026-12-29 · 鮭科頭部與猛禽覆羽
- 虹鱒、北極紅點鮭、北極茴魚的顱部截面、眼眶、虹膜、鰓蓋薄片、口裂和唇緣為專案原創設計。src/salmonids.json、tools/koi.py、tools/salmon_skin.py 產生 public/rainbow、char、grayling 三級網格與適用的 PBR 貼圖。各數值是遊戲建模參數，未經標本測量。
- 黑鳶、白腹海鵰、哈斯特鷹沿用原 CC0 動作與原創模型。tools/raptor.py、tools/vane.py 新增覆羽內外羽瓣差異、重疊弧度、羽枝分岔與磨損，輸出 public/kite、sea-eagle、haast 近中景。史前物種的羽色與形態仍屬推測。無新增第三方素材或費用。

### 0.1.71
沿用原有三種猛禽的來源、署名及授權，tools/perch.py 新增飛行收足動畫修正並烘入九份 GLB。魚餌為專案原創程序幾何與動作，使用既有 Babylon.js 球面網格生成工具，沒有新增下載或付費素材。

### 0.1.72
親子互動使用既有五種 GLB 的頭部骨架及專案原創動態俯仰。沒有新增外部素材、依賴或費用。哈斯特鷹育幼沿用現代猛禽的遊戲假設。

### 0.1.73
兩張目擊追蹤截圖取自本專案草原試養園，使用既有馬科模型和場景，無新增外部素材。

## 0.1.74 · 林下草地與馬科
- Charlotte Baglioni，[Leafy Grass](https://polyhaven.com/a/leafy_grass)，Poly Haven [CC0](https://polyhaven.com/license)，可商用、修改與再散布，無強制署名。取自 [檔案索引](https://api.polyhaven.com/files/leafy_grass) 的 1K JPG，[基色](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/leafy_grass/leafy_grass_diff_1k.jpg) → public/grass_leaf.jpg，[OpenGL 法線](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/leafy_grass/leafy_grass_nor_gl_1k.jpg) → public/grass_leaf-n.jpg。2026-12-29 核對來源 MD5，依序為 0dbc071e91d6905edfcfbe8eb785a1ab、8279e096e204ea326d57a318869f99df。原圖僅改名，遊戲內 src/groundCover.ts 調色與重複比例。舊 Grass Ground 保留，現行草皮不請求舊圖。
- 普氏野馬沿用前列來源與骨架，新增肩胛、股部及頰部曲面、毛流、尾束與蹄部材質為本專案製作，見 tools/steppe.py。沒有引進其他動物授權。

## 0.1.76 · 山谷與草岸
原創程序生成。src/clouds.ts 與 src/valley.ts 以獨立整數雜湊合成無縫雲圖與晴雨色彩。src/view.ts 使用 Canvas 二次曲線畫葉片，沿用原專案樹幹與分枝。src/bank.ts 的淺灘沿用 tools/alluvium.py 生成的 public/alluvium.jpg。未輸入第三方圖像或新增授權義務。PBR 環境光仍使用 tools/skyprobe.py 的靜態探針。

## 0.1.77 · 魚類背鰭骨架與動作
本專案原創。tools/koi.py、tools/dorsal.py 的鰭膜及鰭條權重、七支點、游動收鰭和取食展鰭曲線，用於 public 下 koi、rainbow、char、grayling 各三層 GLB。沿用既有材質與來源，無外部模型或動捕。成長比例為造型設定，未作生物實測。fins-0177.jpg 與 fin-age-0177.jpg 為本專案渲染畫面。

## 0.1.79 · 谷地針闊葉混合林
src/conifer.ts 的針葉筆觸、輪生分枝和群落位置函式為本專案原創。src/view.ts 沿用 src/canopy.ts 樹幹及 src/grain.ts 紋理，src/understory.ts 將既有林下遮蔽延伸至園界。沒有外部模型、生成服務或新增授權。枝葉為景觀用的概括造型，未指定植物物種。mixed-0179.jpg、fringe-0179.jpg 取自本專案 Chromium 遊戲畫面。

0.1.80 的猛禽親子注視由專案原創程式 attention.ts、view.ts 驅動現有骨架，未新增第三方素材。kin-0180、gaze-0180 為遊戲實景。

0.1.81 黑鳶、白腹海鵰和哈斯特鷹的肩部收摺、羽緣磨色與遮蔽調整由 tools/raptor.py 原創生成，沿用原有動作來源和授權。哈斯特鷹羽色屬推測。對照圖取自專案 WebGL2 實景。

0.1.82 食臺留魚沿用專案原創 provisions.ts 魚餌、peck.ts 啄食姿勢與既有猛禽骨架。share-0182、peck-0182 為專案實景。無外部素材新增。

0.1.83 專案原創 allometry.ts 成長曲線及法線處理，沿用既有普氏野馬、灣鱷和異齒龍模型及來源授權。背帆發育幅度屬美術推測。growth-0183 和 nursery-0183 圖片為專案渲染。

### 0.1.84 · 2026-12-29
錦鯉、虹鱒、北極紅點鮭、北極茴魚的成長輪廓為本專案原創造型參數，位於 src/allometry.ts。沿用既有 GLB、材質及骨架。比例用於遊戲視覺表現，未採用外部量測資料、生成服務或新增第三方資產。

### 0.1.86 · 2026-12-29
水波高光與波谷由 src/view.ts 在載入時程序繪製，共用一張 128×128 動態紋理。src/wake.ts、src/peck.ts 接入既有模型與池面，無外部資產、新依賴、付費服務或新增署名要求。

### 0.1.87 · 2026-12-29
普氏野馬的分束鬃毛及三種猛禽的覆羽邊緣色、幼羽淺斑由專案自行建模及繪製。沿用既有 Equid 和 Avian 的 CC0 骨架及動作。tools/steppe.py、tools/raptor.py 及 src/markings.ts、src/allometry.ts 更新，不新增第三方素材。哈斯特鷹外觀及幼羽皆為推測。

### 0.1.88 · 2026-12-29
同伴回望是原創即時骨骼動作，沿用原模型與既有動作，無新增外部素材或授權。

### 0.1.90 · 2026-12-29
食臺避讓為專案原創的姿態及移動計算，沿用原灣鱷和異齒龍的骨架、步態和材質。無新第三方資產。

### 0.1.91 · 2026-12-29
錦鯉及三種鮭科魚的鰓蓋關節、左右權重及開合曲線由專案自行製作，沿用原創魚身與貼圖。無外部新增素材或費用。

### 0.1.92 園區投影
本專案原創 src/sunprint.ts，沿用 src/view.ts 的枝葉透明圖、棚架與建物資料。遮罩於執行時產生，無額外下載、外部授權或費用。

### 0.1.93 猛禽足部
沿用原專案 Avian 骨架與重定向動作。三種猛禽的趾墊、鉤爪與足部顏色由本專案 tools/raptor.py 及 src/raptors.json 原創生成。哈斯特鷹的腳色和軟組織為推測復原。未新增外部資源或費用。

### 0.1.94 食臺餌魚
本專案原創 src/bait.ts，程序繪製銀色小型餌魚體表與鰭條，供展示、親鳥留食與取食使用。無外部圖檔或費用。

0.1.96 · 治療後抬頭、側望、耳動、眨眼與擺尾由專案原創程式 src/recovery.ts、src/view.ts 驅動既有骨架。未引入外部動畫、模型、貼圖或額外授權。

0.1.97 · 原創幼鳥胸腹截面由 src/allometry.ts 套用既有三種猛禽模型。沿用原授權及收翼動畫，無外部素材。輪廓為美術估計，哈斯特鷹幼體為推測性重建。

0.1.100 · 施工警戒由專案原創 src/startle.ts 即時計算，在既有動畫及骨架上疊加，未引入外部素材或新增授權。異齒龍與哈斯特鷹的反應屬推測性演繹。

## 0.1.101 · 鮭科繁育外觀
原創程式 src/nuptial.ts、markings、growth 與 view，沿用已登錄的九份鮭科 GLB，不含外部影像、網格或動畫。2026-12-29 查閱 Alaska Department of Fish and Game 的物種描述作為形態參考。
- [虹鱒](https://www.adfg.alaska.gov/index.cfm?adfg=steelhead.main) 成熟雄魚側線紅帶較鮮豔。
- [北極紅點鮭](https://www.adfg.alaska.gov/index.cfm?adfg=arcticchar.main) 下腹與下鰭呈橙紅，鰭前緣帶白。
- [北極茴魚](https://www.adfg.alaska.gov/index.cfm?adfg=arcticgrayling.main) 背鰭具紅邊及虹彩色斑。藍紫色強度、雄魚背鰭展幅、時序及配對至孵化的顯色期間為遊戲演繹。

## 0.1.102 · 雨披、雨帽與動物雨中姿勢
src/visitor.ts 原創截面網格、反光邊和帽帶，沿用人群布料、近遠兩階與共用實例。src/view.ts 依林緣避雨、雨中潛伏紀錄套用頭頸或浮力偏移。行為是遊戲設定，異齒龍、哈斯特鷹為推測。沿用既有天空、雨滴及音效，未匯入第三方資源。

## 0.1.104 · 猛禽短飛時序
沿用已登錄的 CC0 鳥類動作和三種原創猛禽九份 GLB。src/flight.ts、src/view.ts 的位移曲線及起落時序為本專案自製，未新增外部檔案或模型。哈斯特鷹的短飛姿勢屬推測。

0.1.105 · src/terrain.ts 草坡、坡肩網格和執行期四足接地為專案原創，沿用既有地表材質與動物 GLB。docs/grade-01105.jpg 為 0.1.104 與 0.1.105 遊戲畫面，無新增外部素材或授權。

0.1.106 · docs/lanes-01106.jpg 為專案 Chromium 觸控模擬畫面。行為程式、動線驗收和比較資料由本專案產生，沿用既有模型與材質，無新增外部資產。

0.1.107 · 幼駒毛色、口鼻與尾束形變、錦鯉體側漸層和三種鮭科幼斑均為本專案原創程式。沿用既有模型、骨架和 PBR 授權。docs/ages-01107.jpg 與 docs/foal-01107.jpg 來自專案畫面，無新增外部資產。

### 0.1.108
docs/tour-01108.jpg 與 docs/tour-bank-01108.jpg 由 tools/tour.mjs 在本專案八景園擷取。沿用上述動物、地表及場景，前者為遊戲截圖拼版。鏡頭與字幕為原創程式，未新增外部素材或音樂。

### 0.1.109 · 四種魚
沿用原創錦鯉、虹鱒、北極紅點鮭、北極茴魚的骨架、動作與貼圖。tools/koi.py、tools/dorsal.py 自製連續鰭膜和鮭科脂鰭，Blender 4.3.2 產出 public 下 koi、rainbow、char、grayling 各三階 GLB，雜湊見 docs/assets.json。docs/fins-01109.jpg 取自前後兩版遊戲畫面，未新增第三方資產或授權費。
docs/fins-life-01109.jpg 為同批成魚與幼魚在遊戲中的時序取樣拼版。

### 0.1.110
docs/ridge-01110.jpg 由 tools/ridge.mjs 擷取三座遊戲示範園的短飛取樣。沿用現有猛禽骨架、動作及地景，未加入外部資產。

### 0.1.111
docs/bank-01111.jpg 是 tools/bank-grade.mjs 擷取 0.1.110 與 0.1.111 的三組遊戲實景。新坡岸為本專案原創網格與法線計算，沿用原草地和礫石貼圖，未增加外部素材。

## 0.1.112 · 三種斑馬
- 平原斑馬 Equus quagga（plains）、格氏斑馬 Equus grevyi（grevy）、山斑馬 Equus zebra（mountain）。public 同名近、中、遠 GLB。延用 0.1.67 鎖定的 Mesh2Motion 馬科 CC0 1.0 骨架與四段動作，作者、版本與授權連結見該節。調整步態相位及混合，網格、局部體型變形、條紋、鬃尾與 PBR 圖集為專案原創，製作來源見 tools/steppe.py、dun.py、zebra.py 及 equid/zebras.json。
- 外觀資料參考 [San Diego Zoo Wildlife Alliance 三種斑馬比較](https://animals.sandiegozoo.org/animals/zebra)、Animal Diversity Web 的[格氏斑馬](https://animaldiversity.org/accounts/Equus_grevyi/)與[山斑馬](https://animaldiversity.org/accounts/Equus_zebra/)。僅供形態判讀，不散布圖文，未使用其影像作為貼圖。

## 0.1.113 · 雙背鰭鱸科
- 河鱸 Perca fluviatilis（perch）、黃鱸 Perca flavescens（yellowperch）、玻璃梭鱸 Sander vitreus（walleye）。三種各自近中遠 GLB 由專案原創。tools/koi.py 共用脊柱、顎及鰓蓋，改製胸位腹鰭、前棘後軟雙背鰭及各自的骨鏈、權重、姿勢。tools/percids.py、tools/percids.json 與 tools/salmon_skin.py 製作體型及鱗片 PBR。沒有匯入外部模型、貼圖或動作。
- 外形觀察與食性參考 [Canal & River Trust 河鱸](https://canalrivertrust.org.uk/things-to-do/fishing/caring-for-our-fish/freshwater-fish-species/perch)、Animal Diversity Web [黃鱸](https://animaldiversity.org/accounts/Perca_flavescens/)與[玻璃梭鱸](https://animaldiversity.org/accounts/Sander_vitreus/)。不重製圖文。製作參數和遊戲照護數值屬於設計近似。

## 0.1.114 · 二疊紀合弓類
- 楔齒龍 Sphenacodon ferox（sphenacodon）、切齒龍 Secodontosaurus obtusidens（secodontosaurus）、櫛椎龍 Ctenospondylus ninevehensis（ctenospondylus）、基龍 Edaphosaurus pogonias（edaphosaurus）。原創幾何、皮膚 PBR、骨架、權重與動作，來源 tools/river.py、girdle.py、hide.py、permian.py、permian.json。沿用異齒龍四足母版，改造頸椎、口鼻、牙、軀幹、棘突與步程，近中遠各一份。沒有引入外部模型、圖片或動作。
- 形態參考維基百科各屬條目與其所列文獻線索。[楔齒龍](https://en.wikipedia.org/wiki/Sphenacodon) 的低脊、[切齒龍](https://en.wikipedia.org/wiki/Secodontosaurus) 的細長顎與近等大牙、[櫛椎龍](https://en.wikipedia.org/wiki/Ctenospondylus) 的深窄顱與棘突、[基龍](https://en.wikipedia.org/wiki/Edaphosaurus) 的小頭、寬軀與神經棘橫突。只作形態判讀，未複製內文或重建圖。皮色、軟組織、年齡差異、棘突數值、動作與社交均為推測。遊戲體長是代表個體設計值，並非化石標本實測。

## 0.1.116 · 狐屬
- 來源為 [Mesh2Motion 專案及貢獻者](https://github.com/Mesh2Motion/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/fox)。固定 342da14956893dab0d2a4687588c2ce09f423e01，逐檔核對 Git blob。tools/fox/ 內 skeleton.glb 及上游 animations 目錄的 walk、trot、idle、sneak、bite 五個同名 GLB，適用 [CC0 1.0](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/LICENSE-CC0.MD)，允許商用、修改及再散布，保留 tools/fox/LICENSE-CC0.MD。未將上游模型或變體放入遊戲。工具重排動畫索引，混合低伏、咬合、步態，重新解算頸部及口部高度。
- 赤狐 Vulpes vulpes、北極狐 Vulpes lagopus 各三階。tools/vulpes.py 與 tools/fox/profiles.json 原創體表、頭骨輪廓、四肢、襯毛、護毛、口鼻與眼耳。重用專案自製 tools/dun.py 毛流及粗糙度、法線生成。public/red-fox、public/arctic-fox 的近中遠 GLB 用於展區、追蹤與繁育。無付費服務。
- 外形與食性參考 [Animal Diversity Web 赤狐](https://animaldiversity.org/accounts/Vulpes_vulpes/)、[北極狐](https://animaldiversity.org/accounts/Vulpes_lagopus/) 及 [阿拉斯加漁獵局北極狐資料](https://www.adfg.alaska.gov/index.cfm?adfg=arcticfox.main)。僅閱覽資料，未重製圖文。赤狐深色襪與白尾端、北極狐短耳、厚被毛、毛足為形態依據。北極狐採冬相。色型、體長與育成時程為遊戲設定。

## 0.2.0 · 底棲貓鯊 · 2026-12-30
- 三種貓鯊由本專案原創。工具為 Blender 4.3.2、NumPy、SciPy 與 Pillow。tools/catshark.py、catsharks.py、catsharks.json、denticle.py 和既有 cavity.py 製作體表、雙側五對鰓裂、眼、噴水孔、腹側口、各鰭、骨架、蒙皮、動作及 PBR。未使用第三方模型、貼圖、動畫或下載圖文，未產生額外費用。以下網址為形態與生態事實參考，未複製網頁素材。遊戲時程、價格、照護數值與形態參數為原創設定。
- [Florida Museum · Small-spotted Catshark](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/scyliorhinus-canicula/) 。小斑貓鯊 Scyliorhinus canicula，public/smallspotted.glb、smallspotted-mid.glb、smallspotted-far.glb。細斑、背鞍、圓鈍短吻、狹長眼、鰓裂和卵鞘。
- [Two Oceans Aquarium · Pyjama catshark](https://www.aquarium.co.za/animals/pyjama-catshark) 。條紋貓鯊 Poroderma africanum，public/pyjama.glb、pyjama-mid.glb、pyjama-far.glb。縱紋、寬胸鰭、後置雙背鰭及南非近岸棲地。
- [Two Oceans Aquarium · Leopard catshark](https://www.aquarium.co.za/animals/leopard-catshark) 。豹紋貓鯊 Poroderma pantherinum，public/leopardcat.glb、leopardcat-mid.glb、leopardcat-far.glb。礁邊沙底、夜間食性及體長。環斑採其中一種外觀表現。

## 0.2.1 · 鹿科 · 2026-12-30

三種鹿各自的網格、角枝路徑、額頂角骨、分趾骨、短尾重定向、斑紋、皮毛、PBR 圖集與幼體形變均由本專案製作。製作檔在 tools/cervid.py、cervids.json、deercoat.py 與 dun.py。動作來源為 [Scott Petrovic 及 Mesh2Motion 貢獻者的 horse](https://github.com/scottpetrovic/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/horse)，取用 0.1.67 已鎖定的 skeleton、walk、trot、idle、eating，經重取樣、混合和改造。依 [CC0 1.0](https://github.com/scottpetrovic/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/LICENSE-CC0.MD) 可修改、商用及再散布，本地保留 tools/equid/LICENSE-CC0.MD。下列 Animal Diversity Web 網頁僅用於查對形態與撰寫圖鑑，未匯入原文、圖像或模型。

- 梅花鹿 [Cervus nippon](https://animaldiversity.org/accounts/Cervus_nippon/) 。public/sika.glb、sika-mid.glb、sika-far.glb。直立後傾枝角、短尾和較疏的縱列白斑。
- 印度花鹿 [Axis axis](https://animaldiversity.org/accounts/Axis_axis/) 。public/chital.glb、chital-mid.glb、chital-far.glb。長三叉角、細頸和較密的白點。
- 白尾鹿 [Odocoileus virginianus](https://animaldiversity.org/accounts/Odocoileus_virginianus/) 。public/whitetail.glb、whitetail-mid.glb、whitetail-far.glb。前彎主枝、向上分叉、長耳與白色尾底。

### 0.2.1 · 園區與天候
- 本專案原創的四座接駁車、雙站標牌、輪軸及塗裝由 src/shuttleView.ts 用 Babylon.js 組合網格與頂點色建立。保全沿用 src/visitor.ts 的專案人物造型，增加制服配色和工作動作。src/view.ts 與 src/valley.ts 擴充原有雲層、動態天空與降雪。未引入額外外部模型、圖片或音樂，既有引擎與材質授權維持不變。

## 0.2.2 · 魚龍類 · 2026-12-30

本專案以 Blender 4.3.2、Python、NumPy、SciPy 與 Pillow 原創建模。三種各自使用 tools/ichthyosaurs.json 的形態參數，由 tools/ichthyosaur.py 生成網格、19 骨蒙皮、四肢槳動作、垂直尾鰭、口鼻及動態下顎。tools/pelagic.py 生成皮膚、法線和粗糙度，tools/cavity.py 烘焙遮蔽。未取用外部模型、骨架、貼圖、動畫或音訊，沒有新增第三方素材授權義務。外部條目只供形態比對和延伸閱讀，未匯入圖像或原文。體色、尺寸代表值、呼吸間隔和復育行為為遊戲推測。

- [普通魚龍 Ichthyosaurus communis](https://en.wikipedia.org/wiki/Ichthyosaurus) 的寬前肢、長吻、垂直尾鰭與胎生。public/ichthyosaurus.glb、ichthyosaurus-mid.glb、ichthyosaurus-far.glb。
- [狹翼魚龍 Stenopterygius quadriscissus](https://en.wikipedia.org/wiki/Stenopterygius) 的小型頭骨、狹長前肢與深月牙形尾鰭。public/stenopterygius.glb、stenopterygius-mid.glb、stenopterygius-far.glb。
- [混魚龍 Mixosaurus cornalianus](https://en.wikipedia.org/wiki/Mixosaurus) 的三疊紀長尾、低尾鰭與穩定背鰭。public/mixosaurus.glb、mixosaurus-mid.glb、mixosaurus-far.glb。

### 0.2.2 · 驛站、獸醫與模組茶屋
- src/lodge.ts 以原創幾何構成木格洗手間、門牌、長椅、遮棚及飲水機。獸醫在 src/visitor.ts 延用本專案角色骨架與自製制服。src/teaHouse.ts、workshop.ts 的牆、窗、門、柱、屋面、家具和飾面均由本專案參數化建構。未增加外部美術依賴。引擎及既有材質授權沿用上文。

### 0.2.3 · 史前長尾翼龍

模型、骨架、蒙皮、動作、毛被與翼膜貼圖均為本專案原創，沿用專案授權。tools/pterosaur.py、tools/pterosaurs.py、tools/pterosaurs.json、tools/patagium.py 搭配 Blender 4.3.2、NumPy、SciPy、Pillow 製作。遊戲載入下列 public/ 三階成品。參考頁只用於核對形態，未採用其圖像、文字、模型或動畫。復原色彩、軟組織、步態、育幼及行為含推測。

- [喙嘴翼龍 Rhamphorhynchus muensteri](https://en.wikipedia.org/wiki/Rhamphorhynchus) 的長尾尾葉、前斜尖牙和無齒吻端。rhamphorhynchus.glb、rhamphorhynchus-mid.glb、rhamphorhynchus-far.glb。
- [矛頜翼龍 Dorygnathus banthensis](https://en.wikipedia.org/wiki/Dorygnathus) 的交錯突出長牙與後排短牙。dorygnathus.glb、dorygnathus-mid.glb、dorygnathus-far.glb。
- [真雙型齒翼龍 Eudimorphodon ranzii](https://en.wikipedia.org/wiki/Eudimorphodon) 的前牙與複合多尖後牙。eudimorphodon.glb、eudimorphodon-mid.glb、eudimorphodon-far.glb。

### 0.2.3 · 纜車與暴雨積水
- 本專案原創程序幾何與材質。雙向艙體、拉索、導輪、塔架、升降台以 src/cableView.ts、src/transitMesh.ts 生成，與遊園接駁重用材質和幾何程序。src/runoff.ts 依步道高差繪製積水。無新增第三方圖檔、音樂、付費服務或額外署名要求。docs/cable-g2.jpg、storm-g2.jpg、senior-g2.jpg、research-tree-g2.jpg 為本版遊戲的 Chromium 模擬截圖。

### 0.2.4 · 半水棲澤龜

原創骨架、甲片網格、頭頸與趾蹼、蒙皮、程序材質及動畫採專案授權，未匯入第三方圖像、文字、模型或動作。tools/terrapin.py、tools/terrapins.py、tools/terrapins.json、tools/scute.py 使用 Blender 4.3.2、NumPy、SciPy、Pillow。下列密西根大學 Animal Diversity Web 頁面僅作自然史參考。取食、產卵和成熟時間採遊戲簡化。實際入口為存檔內各龜園或動物引進，遊戲顯示使用 public/ 內三階成品。

- [巴西龜 Trachemys scripta elegans](https://animaldiversity.org/accounts/Trachemys_scripta/) 採紅耳亞種的眼後紅帶、黃綠條紋和橄欖色背甲。slider.glb、slider-mid.glb、slider-far.glb。
- [錦龜 Chrysemys picta](https://animaldiversity.org/accounts/Chrysemys_picta/) 低平深色背甲與紅色緣盾。painted.glb、painted-mid.glb、painted-far.glb。
- [鑽紋龜 Malaclemys terrapin](https://animaldiversity.org/accounts/Malaclemys_terrapin/) 較高背甲、脊稜結節、淺色皮膚黑斑與白唇。diamondback.glb、diamondback-mid.glb、diamondback-far.glb。

0.2.4 區域筆刷預覽由專案程式生成。docs 下 brush、exchange、alliance、terrapins、mixing 的 g2 圖片為本專案遊戲實景，沿用已列資產及其條款。

### 0.2.5 · 小型角龍類

本專案原創網格、盾緣、角鞘、趾爪、蒙皮、骨骼、動作和底色／法線／粗糙度貼圖，沿用專案授權。來源 tools/ceratopsian.py、tools/ceratopsians.py、tools/ceratopsians.json 及 tools/pebble.py，使用 Blender 4.3.2、SciPy、NumPy、Pillow。下列頁面用以核對種類和化石形態，無外部圖片、模型、文字、動作或現有作品素材匯入。體色、軟組織、角盾發育及互動均屬推測。本批皆可從各物種示範園或研究所復育安置，三階輸出在 public/。

- [祖尼角龍 Zuniceratops christopheri](https://en.wikipedia.org/wiki/Zuniceratops) 顱骨較長、眉角發達、無鼻角。zuniceratops.glb、zuniceratops-mid.glb、zuniceratops-far.glb。
- [原角龍 Protoceratops andrewsi](https://en.wikipedia.org/wiki/Protoceratops) 顱部比例較大、短頸、寬頸盾、低矮鼻部突起。protoceratops.glb、protoceratops-mid.glb、protoceratops-far.glb。
- [纖角龍 Leptoceratops gracilis](https://en.wikipedia.org/wiki/Leptoceratops) 深厚下頜、縮短的頸盾與無角顱骨，採慢行四足姿態。leptoceratops.glb、leptoceratops-mid.glb、leptoceratops-far.glb。

0.2.5 富化設施、維護員服色、遊客陰影實例由專案程式建構。docs/enrichment-g2.jpg、personnel-g2.jpg、letters-g2.jpg、open-day-g2.jpg、festival-g2.jpg 為專案遊戲畫面，沿用既有資產和授權。

### 0.2.6 · 有羽馳龍類

專案原創頭顱、連續體表、閉合羽翼、尾羽、後肢及獨立鐮爪，幾何和動作未匯入任何影視或遊戲素材。tools/dromaeosaurs.py、tools/dromaeosaurs.json、tools/dromaeosaur.py、tools/pennon.py 以 Blender 4.3.2、SciPy、Pillow、NumPy 製作，採專案授權。以下資料只用於核對化石特徵，未複製圖文、造型資產或動作。體色、復原羽被範圍、捕食和育成屬遊戲推測。從各園示範或研究所復育進入，遊戲載入 public/ 的三階成品。

- [迅猛龍 Velociraptor mongoliensis](https://en.wikipedia.org/wiki/Velociraptor) 低長顱骨、微上翹的吻端與尺骨羽毛附著記錄。velociraptor.glb、velociraptor-mid.glb、velociraptor-far.glb。
- [恐爪龍 Deinonychus antirrhopus](https://en.wikipedia.org/wiki/Deinonychus) 較粗壯軀幹與顱部、大型第二趾爪和長尾。deinonychus.glb、deinonychus-mid.glb、deinonychus-far.glb。
- [振元龍 Zhenyuanlong suni](https://en.wikipedia.org/wiki/Zhenyuanlong) 較短前肢保留大型翼羽，並有長尾羽印痕。zhenyuanlong.glb、zhenyuanlong-mid.glb、zhenyuanlong-far.glb。

### 0.2.6 · 園內設施與介面
本專案原創。禮品店屋舍、貨架與商品陳列由 src/giftView.ts 繪製。遊客遠景沿用 src/visitor.ts 的服裝、動作及自製幾何。熱圖使用 src/surveyPanel.ts 即時繪製。docs 下的 gift、drive、survey、training、dromaeosaurs 系列 g2 圖與 crowd-026.jpg 取自本專案 Chromium 遊戲實景，拼接供比較，未新增第三方素材或費用。

0.2.7 docs/bookmarks-g2.jpg 為本專案 Chromium 直橫向遊戲畫面截圖拼接，未引入外部素材。

0.2.8 docs/traits-g2.jpg 取自本專案異齒龍園，Chromium 直向選育分析與橫向親子追蹤畫面拼接。未引入新資產。

### 0.2.9 · 長頸四鰭海爬類 · 2026-12-30

本專案以 Blender 4.3.2、Python、NumPy、SciPy 及 Pillow 原創製作。tools/plesiosaurs.json、tools/plesiosaurs.py、tools/plesiosaur.py 產生形態、骨鏈、蒙皮和動作，沿用本專案 tools/pelagic.py 生成皮膚色彩、法線、粗糙度及 tools/cavity.py 烘焙遮蔽。三項資料來源僅供外形和命名參考，不取用其圖文、模型或動作。各代表尺寸、色帶、尾緣、換氣時程、划水相位和胎生細節為遊戲復原假設。未新增外部素材授權義務或費用。

- [蛇頸龍 Plesiosaurus dolichodeirus](https://en.wikipedia.org/wiki/Plesiosaurus) 參考長頸、小頭及寬軀幹。public/plesiosaurus.glb、plesiosaurus-mid.glb、plesiosaurus-far.glb。
- [海洋龍 Thalassiodracon hawkinsii](https://en.wikipedia.org/wiki/Thalassiodracon) 參考較大頭骨與較短頸段。public/thalassiodracon.glb、thalassiodracon-mid.glb、thalassiodracon-far.glb。
- [絲萊龍 Seeleyosaurus guilelmiimperatoris](https://en.wikipedia.org/wiki/Seeleyosaurus) 參考德國骨架與軟組織紀錄。public/seeleyosaurus.glb、seeleyosaurus-mid.glb、seeleyosaurus-far.glb。

0.2.9 路面高差銜接由 src/terrain.ts、src/view.ts 沿用既有步道與本專案幾何。docs/roads-g2.jpg、docs/course-g2.jpg、docs/funding-g2.jpg 為 Chromium 遊戲實景與截圖拼接。觀察課文字取自本專案物種圖鑑並沿用其來源。未新增外部授權或費用。

docs/plesiosaurs-g2.jpg 由本專案三池 Chromium 遊戲實景拼接。

### 0.2.10 · 尾推滄龍類 · 2026-12-30

本專案自製，Blender 4.3.2、Python、NumPy、SciPy 與 Pillow。三種的生產設定在 tools/mosasaurs.json，tools/mosasaur.py 生成網格、27 骨蒙皮與游泳、轉向、取食動作，tools/mosasaurs.py 沿用原創 tools/pelagic.py 皮膚底圖並加上錯列鱗脊，tools/cavity.py 烘焙遮蔽。下列條目僅供形態與命名參考，未翻製或匯入其模型、圖像、音訊或文字。體長採遊戲代表值。軟組織、尾葉輪廓、色彩、換氣及妊娠時間取推測或遊戲參數，未新增第三方素材授權或費用。

- [硬椎龍 Clidastes liodontus](https://en.wikipedia.org/wiki/Clidastes) 參考較修長的吻與軀幹、尖齒列。public/clidastes.glb、clidastes-mid.glb、clidastes-far.glb。
- [龍骨齒龍 Carinodens belgicus](https://en.wikipedia.org/wiki/Carinodens) 參考破碎硬殼的鈍圓後齒和小型體長，身體復原有較大不確定性。public/carinodens.glb、carinodens-mid.glb、carinodens-far.glb。
- [磷酸鹽龍 Phosphorosaurus ponpetelegans](https://en.wikipedia.org/wiki/Phosphorosaurus) 參考北海道標本的大型眼眶與捕食視野。public/phosphorosaurus.glb、phosphorosaurus-mid.glb、phosphorosaurus-far.glb。

docs/mosasaurs-g2.jpg 取自本專案三池 Chromium 遊戲實景，按物種拼接。

- src/circuitView.ts 的卸貨推車、車輪和貨箱由本專案以 Babylon.js 程序建模，沿用專案材質。docs/circuit-g2.jpg、docs/access-plan-g2.jpg 取自本專案 Chromium 軟體渲染畫面。test/fixtures/outer-ring.json 為專案模擬產生的壓測存檔。無新增外部資源或費用。

### 0.2.11 · 現代小型齒鯨 · 2026-12-30

本專案原創，使用 Blender 4.3.2、Python、NumPy、SciPy 與 Pillow。tools/cetaceans.json 紀錄逐種參數，tools/cetacean.py 生成網格、骨架、蒙皮和動作，tools/cetaceans.py 生成濕潤皮膚和色帶，tools/cavity.py 烘焙局部遮蔽。外部條目只用於外型、生態、物種命名核對與延伸閱讀。未取用外部影像、模型、文字、動畫或聲音，無新增費用或第三方素材授權義務。體長為遊戲代表值，換氣週期、同伴需求和育成時間屬模擬設定。

- [港灣鼠海豚 Phocoena phocoena](https://en.wikipedia.org/wiki/Harbour_porpoise) 參考短鈍吻、三角形背鰭、深背與灰色細斑。public/phocoena.glb、phocoena-mid.glb、phocoena-far.glb。
- [黑白海豚 Cephalorhynchus commersonii](https://en.wikipedia.org/wiki/Commerson%27s_dolphin) 參考南美亞種黑色頭尾、白色軀幹和後彎背鰭。public/commerson.glb、commerson-mid.glb、commerson-far.glb。
- [赫氏矮海豚 Cephalorhynchus hectori](https://en.wikipedia.org/wiki/Hector%27s_dolphin) 參考紐西蘭族群的圓背鰭、短身、灰背、白腹及暗色側帶。public/hector.glb、hector-mid.glb、hector-far.glb。

docs/cetaceans-g2.jpg 由本專案三池的 Chromium 遊戲實景拼接。
- docs/ward-g2.jpg、ward-map-g2.jpg、monitor-g2.jpg、training-staff-g2.jpg、sandbox-g2.jpg 均為本專案 Chromium 觸控模擬截圖或排列組圖。無額外素材費用。

## 0.2.12 · 趾行長尾貓科 · 2026-12-30

沿用 0.1.116 已核對的 [Mesh2Motion 貢獻者骨架與動作](https://github.com/Mesh2Motion/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/fox)，tools/fox/ 的 skeleton、walk、trot、idle、sneak、bite GLB 適用 [CC0 1.0](https://github.com/Mesh2Motion/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/LICENSE-CC0.MD)。授權文字存放在 tools/fox/LICENSE-CC0.MD。允許修改、散布及商用。沿用四肢繫結空間，重排尾骨並增加鬚墊關節，重新解算頸、顎和尾部曲線。tools/felid.py、tools/felids.json 及專案既有 tools/dun.py 生成原創模型、毛流與 PBR。未使用外部動物網格、貼圖或付費服務。

下列 Animal Diversity Web 條目僅供形態、食性與生態參考，未重製圖文。體長、步幅與育成參數為遊戲設定。

- [虎 Panthera tigris](https://animaldiversity.org/accounts/Panthera_tigris/) · 厚頸、寬足、頰毛與深色條紋。public/tiger.glb、tiger-mid.glb、tiger-far.glb。
- [花豹 Panthera pardus](https://animaldiversity.org/accounts/Panthera_pardus/) · 相對細長尾、輕軀、玫瑰環斑。public/leopard.glb、leopard-mid.glb、leopard-far.glb。
- [美洲獅 Puma concolor](https://animaldiversity.org/accounts/Puma_concolor/) · 圓耳、黃褐色背、口側黑斑、深色尾端及暫時性幼斑。public/cougar.glb、cougar-mid.glb、cougar-far.glb。

docs/felids-g2.jpg 由本專案三個示範園的 Chromium 實景拼接。

0.2.12 園內服務。src/cleaningView.ts 的垃圾桶、清運顯示及 src/shuttleView.ts 多站呈現沿用本專案原創程式和既有素材。docs/cleaning-g2.jpg、multistop-g2.jpg、relocate-g2.jpg 為專案實際渲染截圖拼版，無新增外部素材。

## 0.2.13 · 卵生底棲鰩科 · 2026-12-30

本專案使用 Blender 4.3.2、NumPy、SciPy、Pillow，由 tools/skate.py、tools/skates.py、tools/skates.json 和既有 cavity.py 原創鰭盤、眼及噴水孔、腹部口鰓、棘刺、骨架、蒙皮、動作、斑紋與 PBR，重用專案底棲魚類匯出及材質管線。下列網頁僅參考形態與生態事實，未複製文字、圖片、模型或音訊。體長、背棘取樣密度、推進、育成和營運數值為遊戲設定。無額外費用。

- [棘背鰩 Raja clavata](https://en.wikipedia.org/wiki/Raja_clavata) · 背棘、尾部橫帶和深淺斑駁。public/clavata.glb、clavata-mid.glb、clavata-far.glb。
- [波紋鰩 Raja undulata](https://en.wikipedia.org/wiki/Raja_undulata) · 後緣圓弧、深色蜿蜒帶、淺色斑點。public/undulata.glb、undulata-mid.glb、undulata-far.glb。
- [斑點鰩 Raja montagui](https://en.wikipedia.org/wiki/Raja_montagui) · 較小的菱形鰭盤、細暗斑和無斑外緣。public/montagui.glb、montagui-mid.glb、montagui-far.glb。

docs/skates-g2.jpg 為本專案遊戲內三個池區的 Chromium 畫面組圖。

0.2.13 營運。src/staffRoad.ts 的員工道標誌、src/grates.ts 的截水溝與泵、src/runoff.ts 積水呈現均由本專案程式製作，沿用園區既有材質。docs/lifetime-g2.jpg、staff-road-g2.jpg、drainage-g2.jpg 為專案實際遊戲截圖拼版，無新增外部素材。

## 0.2.14 · 雙列骨板劍龍類 · 2026-12-30

本專案使用 Blender 4.3.2、NumPy、SciPy 和 Pillow，以 tools/stegosaur.py、tools/stegosaurs.json、tools/stegosaurs.py 生成原創 31 骨模型、蒙皮、動作與材質。重用專案 tools/ceratopsian.py 的四足支撐與啃食數學、tools/pebble.py 的鱗片和 tools/cavity.py 的表面陰影。未匯入第三方模型、動畫、影像或轉貼文字。下列物種資料用於參考體型及化石特徵。骨板數及排列、肩棘與尾刺形狀、膚色、步態、社交性與成長時程為遊戲推測重建。

- [釘狀龍 Kentrosaurus aethiopicus](https://en.wikipedia.org/wiki/Kentrosaurus) · 頸背小板向後轉成長棘，左右肩刺突出。public/kentrosaurus.glb、kentrosaurus-mid.glb、kentrosaurus-far.glb。
- [華陽龍 Huayangosaurus taibaii](https://en.wikipedia.org/wiki/Huayangosaurus) · 前後肢長差距較小，雙列窄板與兩對長尾刺。public/huayangosaurus.glb、huayangosaurus-mid.glb、huayangosaurus-far.glb。
- [重慶龍 Chungkingosaurus jiangbeiensis](https://en.wikipedia.org/wiki/Chungkingosaurus) · 中脊增厚的背板，採用 CV 00208 歸屬假說的三對尾刺，最後一對近水平向外後方伸。public/chungkingosaurus.glb、chungkingosaurus-mid.glb、chungkingosaurus-far.glb。

docs/stegosaurs-g2.jpg 取自本專案三座示範園實景。無額外支出。

0.2.14 的 lesson、lineage、workzones、docent 四張 -g2.jpg 為本專案遊戲實景紀錄，標記與介面以原創程式、CSS 及既有園區資源繪製，未引進外部字型、圖片或付費服務。

### 0.2.15 牛科長角羚 · 2026-12-30

三種沿用 [Scott Petrovic 及 Mesh2Motion 貢獻者的馬科骨架和動作](https://github.com/scottpetrovic/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/horse)，來源同 0.1.67 鎖定的 skeleton、walk、trot、idle、eating，依 [CC0 1.0](https://github.com/scottpetrovic/mesh2motion-app/blob/342da14956893dab0d2a4687588c2ce09f423e01/LICENSE-CC0.MD) 可改作、商用與再散布，本地保留 tools/equid/LICENSE-CC0.MD。動作經混合和重取樣，重排尾鏈，擴充角、主副蹄關節與動作。專案原創的 tools/bovid.py、tools/bovids.json、tools/dun.py 產生以下網格、蒙皮、花紋與毛流 PBR。Animal Diversity Web 各條目供形態及圖鑑資料查對，未匯入其圖文素材。

- [南非劍羚 Oryx gazella](https://animaldiversity.org/accounts/Oryx_gazella/) · 近直雙角、黑腹帶、長尾帚。public/gemsbok.glb、gemsbok-mid.glb、gemsbok-far.glb。
- [彎角劍羚 Oryx dammah](https://animaldiversity.org/accounts/Oryx_dammah/) · 後彎長角、栗頸白軀。public/scimitar.glb、scimitar-mid.glb、scimitar-far.glb。
- [旋角羚 Addax nasomaculatus](https://animaldiversity.org/accounts/Addax_nasomaculatus/) · 螺旋角、寬蹄與額部白斑。public/addax.glb、addax-mid.glb、addax-far.glb。

docs/bovids-g2.jpg 收錄本專案三座示範園畫面。無額外費用。

0.2.15 · docs/noise-g2.jpg、docs/roster-g2.jpg、docs/service-kit-g2.jpg、docs/marketing-g2.jpg 來自本專案遊戲實景截圖。禮品店、驛站零件沿用本專案模組系統及程序化內裝，未另引入外部圖片、模型或付費資產。

### 0.2.16 甲龍科尾槌型 · 2026-12-30

專案原創的 tools/ankylosaur.py、tools/ankylosaurs.py 和 tools/ankylosaurs.json 定義解剖、蒙皮、骨架、步行與低位取食動作。延用專案自製的截面曲線、工具 tools/pebble.py 與 tools/cavity.py 生成色彩、鱗紋、法線、粗糙度與局部陰影。下列英文維基百科頁面用於查核形態及圖鑑資料，未重製或匯入文句、貼圖、模型、骨架或動作。骨甲排列、軟組織及顏色為藝術推測，未經古生物專家複核。

- [甲龍 Ankylosaurus magniventris](https://en.wikipedia.org/wiki/Ankylosaurus) · 寬扁顱、兩側上下突角、寬胸及長扁尾槌。public/ankylosaurus.glb、ankylosaurus-mid.glb、ankylosaurus-far.glb。
- [包頭龍 Euoplocephalus tutus](https://en.wikipedia.org/wiki/Euoplocephalus) · 短角、頸部半環與兩側圓鉤狀尾槌骨板。public/euoplocephalus.glb、euoplocephalus-mid.glb、euoplocephalus-far.glb。
- [祖魯龍 Zuul crurivastator](https://en.wikipedia.org/wiki/Zuul) · 後伸顱角、顯著側棘和尾柄上的尖骨甲。public/zuul.glb、zuul-mid.glb、zuul-far.glb。

docs/ankylosaurs-g2.jpg 來自此專案的三座示範園。無額外費用。

0.2.16 · 棧橋與欄杆由本專案程序化建造，雙岸羚谷使用既有園區模型與布局工具。docs/bridge-g2.jpg、river-g2.jpg、bonds-g2.jpg、shifts-g2.jpg 為本專案操作及實景截圖，未加入外部圖片、模型或付費服務。

### 0.2.17 鴨嘴龍科 · 2026-12-30

三種模型、骨架、權重、尾脊、喙緣、趾部、頭冠及動作由本專案 tools/hadrosaur.py、tools/hadrosaurs.py 及 tools/hadrosaurs.json 生成。沿用專案原創的截面曲線與肩部俯仰取食方法、tools/pebble.py 鱗紋與 PBR 貼圖、tools/cavity.py 局部陰影。下列英文維基百科條目僅用於查核外形和圖鑑，未匯入第三方圖片、網格或動作，顏色、軟組織、步態、識別斑和幼體比例為推測重建。

- [副櫛龍 Parasaurolophus walkeri](https://en.wikipedia.org/wiki/Parasaurolophus) · 向後伸展的長管冠及窄喙。public/parasaurolophus.glb、parasaurolophus-mid.glb、parasaurolophus-far.glb。
- [冠龍 Corythosaurus casuarius](https://en.wikipedia.org/wiki/Corythosaurus) · 較高、側扁的頭盔形冠。public/corythosaurus.glb、corythosaurus-mid.glb、corythosaurus-far.glb。
- [埃德蒙頓龍 Edmontosaurus regalis](https://en.wikipedia.org/wiki/Edmontosaurus) · 寬扁角質喙與短肉冠。public/edmontosaurus.glb、edmontosaurus-mid.glb、edmontosaurus-far.glb。

docs/hadrosaurs-g2.jpg 為本專案三座示範園畫面。無額外費用。

### 0.2.17 · 園區
- src/balloonView.ts 的球囊、纜繩、乘籃與地勤設施，src/innView.ts 的旅宿樓層、外牆與房務設施皆為本專案原創程序造型，使用原有渲染資源，無新增第三方素材或費用。
- docs/balloon-g2.jpg、basket-g2.jpg、inn-g2.jpg、lodge-g2.jpg、lodge-plan-g2.jpg、meter-g2.jpg 取自本專案 Chromium 畫面，園內既有素材沿用前述授權。

### 0.2.18 熊科 · 2026-12-30

三種蹠行動物均由本專案以 Blender 4.3.2 和 tools/bear.py、tools/bears.json、src/bears.json 原創製作。沿用本專案 tools/felid.py 的體素融合、眼鼻貼合、護毛與輸出方法，使用 tools/dun.py 原創毛流 PBR 與 tools/cavity.py 局部陰影。51 骨、步態、趾爪、蹠部權重及各物種外形為本專案設計。本批未匯入狐狸或 Mesh2Motion 模型、骨架或動作。以下英文維基百科頁面僅供形態與圖鑑查考，未重製圖片或文章段落。

- [棕熊 Ursus arctos](https://en.wikipedia.org/wiki/Brown_bear) · 肩部肌隆、掘土長前爪與長吻。public/brown-bear.glb、brown-bear-mid.glb、brown-bear-far.glb。
- [亞洲黑熊 Ursus thibetanus](https://en.wikipedia.org/wiki/Asian_black_bear) · 大耳、頸側長毛、淺色月形胸斑與短爪。public/moon-bear.glb、moon-bear-mid.glb、moon-bear-far.glb。
- [洞熊 Ursus spelaeus](https://en.wikipedia.org/wiki/Cave_bear) · 高隆前額、短吻和厚重前軀。毛色、軟組織、步態及食性為史前推測重建。public/cave-bear.glb、cave-bear-mid.glb、cave-bear-far.glb。

docs/bears-g2.jpg 為本專案遊戲畫面。無新增第三方素材或費用。

### 0.2.18 · 服務設施與群體觀察
src/amenityView.ts 的公廁與飲水站立面、指標與設備為本專案程序建模。docs/wc-g2.jpg、drink-g2.jpg、entrance-g2.jpg、herd-g2.jpg、herd-study-g2.jpg、profits-g2.jpg 取自遊戲操作畫面，園內既有資源與字體沿用前述授權。無新增第三方素材與費用。

docs/moon-0218.jpg 是本專案增設觀景臺後的六幀亞洲黑熊實景，縮圖拼版供檢視。

### 0.2.19 長鼻目 · 2026-12-30

本專案以 Blender 4.3.2、tools/elephant.py、tools/elephants.json 及 src/elephants.json 生成原創模型、50 骨骨架、蒙皮、象鼻與耳廓動作。沿用專案 tools/bear.py 的體素融合、四肢姿態和毛束方法，另建鼻環、眼眶、象牙、甲片和耳扇。現代象的細紋、粗皺褶、法線和粗糙度由 tools/wrinkles.py 計算，長毛象沿用 tools/dun.py 並加入長毛幾何。陰影沿用 tools/cavity.py。下列英文維基百科頁面僅作形態及圖鑑資料參考，未擷取或散布圖片、模型、動作或文章內容。

- [非洲草原象 Loxodonta africana](https://en.wikipedia.org/wiki/African_bush_elephant) · 寬耳、雙指狀鼻端、前四後三枚外露趾甲。public/savanna-elephant.glb、savanna-elephant-mid.glb、savanna-elephant-far.glb。
- [亞洲象 Elephas maximus](https://en.wikipedia.org/wiki/Asian_elephant) · 雙額隆、較小耳廓、單指狀鼻端。鼻部粉斑與牙長為代表個體設定。public/asian-elephant.glb、asian-elephant-mid.glb、asian-elephant-far.glb。
- [長毛象 Mammuthus primigenius](https://en.wikipedia.org/wiki/Woolly_mammoth) · 高肩隆、斜背、小耳、彎曲長牙與厚毛。軟組織、毛色與行為為推測重建。public/woolly-mammoth.glb、woolly-mammoth-mid.glb、woolly-mammoth-far.glb。

docs/elephants-g2.jpg 取自本專案三園遊戲畫面。無外部素材或新增費用。

## 0.2.19 · 水岸遊船與季相
- 觀光船、遮棚與棧台由本專案以 src/boatView.ts 和既有 Babylon.js 材質建構。src/phenology.ts 對既有枝葉與針葉材質進行季節著色。原素材授權延續，無外部新增模型、貼圖、音樂或生成費用。
- docs/boat-g2.jpg、motors-g2.jpg、incidents-g2.jpg、season-g2.jpg 為本專案 Chromium 實景並排，分別來自 tools/boat-touch.mjs、motors-touch.mjs、incidents-touch.mjs、cruise-touch.mjs。沿用遊戲所列素材權利。

## 0.2.20 · 長頸蜥腳

本專案以 Blender 4.3.2、tools/sauropod.py、tools/sauropods.py、tools/sauropods.json 及 src/sauropods.json 建立模型、55 骨、蒙皮和五段動作。沿用本專案象類體素融合、足部承重及眼眶方法。重新建構頸椎、長尾、肩背、前掌、足爪及顱骨。材質為 tools/pebble.py 的逐種程序鱗紋、法線與粗糙度，搭配 tools/cavity.py 局部遮蔽。下列資料僅作形態與圖鑑參考，無複製外部圖片、模型、文字或動畫。體色及軟組織為推測。

- [歐羅巴龍 Europasaurus holgeri](https://en.wikipedia.org/wiki/Europasaurus) · 高額與上揚長頸，島嶼小型化。public/europasaurus.glb、europasaurus-mid.glb、europasaurus-far.glb。
- [馬扎爾龍 Magyarosaurus dacus](https://en.wikipedia.org/wiki/Magyarosaurus) · 寬軀、較平肩背與短尾。頭形、甲片和前掌按泰坦巨龍類近親推測。public/magyarosaurus.glb、magyarosaurus-mid.glb、magyarosaurus-far.glb。
- [阿馬加龍 Amargasaurus cazaui](https://en.wikipedia.org/wiki/Amargasaurus) · 較低頸姿、成對頸椎神經棘及延長尾部。棘部高度及軟組織覆蓋範圍仍待進一步解剖比對。public/amargasaurus.glb、amargasaurus-mid.glb、amargasaurus-far.glb。

docs/sauropods-g2.jpg 為本專案遊戲畫面。未購買素材或算力。

## 0.2.20 · 入口倉與避難處
- src/depotView.ts 的裝卸棚、木箱與金屬屋頂，src/shelterView.ts 的避難處由專案以既有 Babylon.js 工具製作，無新增外部模型。
- docs/harbour-g2.jpg、shelter-g2.jpg、trends-g2.jpg 各自擷取自 tools/harbour-touch.mjs、shelter-touch.mjs、trends-touch.mjs 的本專案畫面，沿用遊戲既有資產授權。

## 0.2.21 · 攀爬靈長類

本專案以 Blender 4.3.2、tools/primate.py、tools/primates.json 及 src/primates.json 建立原創模型、58 骨、蒙皮、五段地面和一段攀爬動畫。沿用 tools/bear.py 的體素融合、四肢鏈、毛束與眼眶方法，另建軀幹、顱面、鬃毛、五指掌、分節尾、爬行抓握及放開動作。使用專案自製 tools/dun.py 毛流、法線、粗糙度與 tools/cavity.py 局部遮蔽。下列英文維基百科資料僅作形態及圖鑑參考，未複製或散布文章、照片、模型或動畫。

- [臺灣獼猴 Macaca cyclopis](https://en.wikipedia.org/wiki/Formosan_rock_macaque) · 灰褐體毛、頰部、裸臉和長尾。public/formosan-macaque.glb、formosan-macaque-mid.glb、formosan-macaque-far.glb。
- [日本獼猴 Macaca fuscata](https://en.wikipedia.org/wiki/Japanese_macaque) · 濃厚體毛、紅面和短尾。public/japanese-macaque.glb、japanese-macaque-mid.glb、japanese-macaque-far.glb。
- [獅尾獼猴 Macaca silenus](https://en.wikipedia.org/wiki/Lion-tailed_macaque) · 黑面、環面銀鬃和尾端毛簇。鬃毛面積、尾長與體色為遊戲代表體態。public/lion-tailed-macaque.glb、lion-tailed-macaque-mid.glb、lion-tailed-macaque-far.glb。

docs/primates-g2.jpg 取自專案遊戲畫面。無新增外部素材或費用。

0.2.21 的木質攀爬架、開洞平臺、索梯與狀態標記由 src/canopyView.ts 以專案原創幾何和既有渲染資源建立。docs/canopy-g2.jpg、docs/climb-touch-g2.jpg、docs/rounds-g2.jpg 皆為專案執行畫面，不含外部新增付費資源。
docs/climb-0221.mp4 是 tools/climb-film.mjs 使用 Chromium、專案原創獼猴和遊戲場景、FFmpeg 匯出的無聲定時回放。

## 0.2.22 · 趾行長尾貓科增製 · 2026-12-30

沿用 0.2.12 Stalk 母版。四肢綁定和動作來自 [Mesh2Motion 貢獻者](https://github.com/Mesh2Motion/mesh2motion-app/tree/342da14956893dab0d2a4687588c2ce09f423e01/static/assets/fox) 的 skeleton、walk、trot、idle、sneak、bite，依 [CC0 1.0](tools/fox/LICENSE-CC0.MD) 使用及改作，可商用與散布。tools/felid.py、tools/felids.json 和 tools/dun.py 產生專案原創體表、斑紋、護毛及 PBR，調整步相、鬚墊和尾鏈。San Diego Zoo Wildlife Alliance 的下列網頁僅供形態與生態參照，未取用圖片、貼圖或網格。數值為遊戲設計值。無新增費用。

- [獵豹 Acinonyx jubatus](https://animals.sandiegozoo.org/animals/cheetah) · 收腹、細掌、淚線、實斑及長尾平衡。public/cheetah.glb、cheetah-mid.glb、cheetah-far.glb。
- [雪豹 Panthera uncia](https://animals.sandiegozoo.org/animals/snow-leopard) · 寬掌、長護毛、灰底環斑、粗長蓬尾。public/snow-leopard.glb、snow-leopard-mid.glb、snow-leopard-far.glb。

### 0.2.22 · 原創設施
- 棧道木板、支柱、繩欄與磨耗標記由 src/treetopView.ts 和既有攀爬架材質產生。下垂曲線沿用 src/treetop.ts 的通行高度。
- 診療站的站牌、櫃檯和藥品陳設由 src/clinicView.ts 接到既有驛站。不含外部圖像或商標。
- 兩者皆為專案程式產生，無第三方新增授權或費用。docs 下實景與回放只供查驗，未隨遊戲下載。

### 0.2.23 · 追逐與跨門救援
src/view.ts 和 src/flight.ts 沿用專案既有貓科及飛行骨架與動作，依目標方向調整注視、頸部及跨門軌跡。src/partition.ts 沿用既有圍欄、食臺及觀景臺。沒有新增外部素材、授權或付費服務。docs/boundary-g2.jpg 與 docs/air-rescue-g2.jpg 為遊戲操作紀錄。

### 0.2.24 · 升降水閘
src/sluiceView.ts 是本專案原創 Babylon.js 程序建模。以材質色、兩岸護欄、刻度、吊索及可升降格柵構成。未下載新模型、貼圖、聲音或字型。水面、植被與動物沿用既有來源和條款。docs/sluice-g2.jpg 與 docs/sluice-motion-g2.jpg 為遊戲實景截圖拼版。

### 0.2.25 · 補給比較
docs/supply-study-g2.jpg 為本專案 Chromium 操作截圖拼版。遊戲模型、材質與音訊沿用既有資產，本次未引入第三方素材。

## 0.2.26 · 大貓四拍奔跑
虎、花豹、美洲獅、獵豹、雪豹沿用前述 Mesh2Motion CC0 骨架來源與專案 Stalk 母版。第 251–299 格由本專案 tools/felid.py 在 Blender 4.3.2 以關節反解及物種參數原創製作，未引入外部跑步片段。docs/gallop-0226.mp4 與 docs/alert-0226.jpg 為本專案實景擷取，對照標題使用 Noto Serif CJK（SIL OFL 1.1），未隨影片散布字型。

## 0.2.27 · 園區工單和家族動作實景
docs/fence-0227.jpg、fixed-0227.jpg 來自本專案 Chromium 模擬。gallop-0227.mp4 為既有四種大貓實景，以 tools/gallop-batch.sh 合成，標題使用 Noto Serif CJK（SIL OFL 1.1，未散布字型）。沒有新增外部模型、音樂或動畫。

## 0.2.28 · 圍欄破口
斷梁、木質斷面與警示柱沿用專案材質及 Babylon.js 組件，由 src/view.ts 程序建模。docs/breach-0228.jpg 與 breach-alert-0228.jpg 為本專案本機觸控實景。無新增外部素材。

## 0.2.29 · 雙人維修與斷欄
維護乙沿用 src/visitor.ts 原有維護員制服、步行與作業骨架，獨立演算路徑與姿勢。src/view.ts 調整斷梁與警示柱的位置。docs/team-0229.jpg、team-shift-0229.jpg 和 breach-fit-0229.jpg 為本專案 Chromium 畫面，無新增外部資產。

## 0.2.30
docs/flight-0230.jpg、docs/zones-0230.jpg、docs/linked-0230.jpg 為本專案 Chromium 實景截圖與拼圖，沿用上述美術授權，僅用於驗收。無新增外部素材。

## 0.2.31
docs/packed-0231.jpg、docs/next-0231.jpg 為本專案觸控測試實景。docs/rescue-0231.jpg 為本專案八種動物實景截圖拼接。沿用本檔既有模型與材質授權，未引入外部資產。

## 0.2.32
docs/challenge-0232.jpg 和 docs/pivot-0232.jpg 為本專案測試截圖拼接，docs/tea-0232.json 為原創離線情境，沿用既有專案資產。本輪無新增第三方素材。

## 0.2.33
本專案原創整備台及工具架，src/clinicView.ts 沿用診療站木材、金屬及銅色程序材質，在加裝後由場景建置。docs/bench-0233.jpg、docs/exam-0233.jpg 為本專案 Chromium 截圖拼接。未使用外部新增資產。

## 0.2.34 · 高齡毛色
赤狐、北極狐、虎、花豹、美洲獅、獵豹、雪豹、棕熊、亞洲黑熊、洞熊沿用上述原創模型與材質。專案原創 src/markings.ts 的 silver 在遺傳色後依口鼻、眉部及細紋調整頂點色。docs/silver-0234.jpg 與 docs/care-0234.jpg 為本專案 Chromium 實景截圖。無新增第三方素材、費用或署名義務。

## 0.2.35 · 馬、鹿與羚羊高齡毛色
普氏野馬、平原斑馬、格氏斑馬、山斑馬、梅花鹿、印度花鹿、白尾鹿、南非劍羚、彎角劍羚、旋角羚使用既有模型、骨架及其原授權。src/markings.ts 的 frostFace 為專案自製頂點色處理。docs/relief-0235.jpg、docs/silver-0235.jpg 為本專案遊戲實景，未引入額外第三方資產或費用。

## 0.2.36 · 連續巡檢
docs/circuit-0236.jpg 為專案自製灣鱷示範園與獸醫操作截圖，沿用既有角色與環境授權，無新增外部資產。

## 0.2.37 · 培育室與復育專員
src/clinicView.ts 採光窗、燈號及 src/visitor.ts 金色專員制服為本專案原創，沿用既有診療站與員工模型。docs/hatch-0237.jpg、docs/intake-0237.jpg 為專案遊戲畫面，基龍沿用既有授權。本輪無新增第三方資產、外部 API 或支出。

## 0.2.38 · 調查地圖
專案原創等高線、地貌與選址 SVG 見 src/digPanel.ts。docs/dig-0238.jpg、notebook-0238.jpg、young-0238.jpg 和無聲 young-0238.mp4 取自本遊戲實景，沿用既有模型及環境素材授權。本輪未新增第三方素材或支出。

## 0.2.39 · 復育專員與浮升水紋
排班、到站和入園截圖來自專案內 Chromium 實景。換氣使用 src/view.ts 既有程序水紋材質、鼻孔比例和水岸高度，未引入外部素材或額外費用。

## 0.2.40 · 研究候補與換氣取樣
候補介面、研究站與水面鏡頭均為本專案 Chromium 實景，沿用既有物種模型、地景與水紋。未新增外部圖像、音樂或付費依賴。

## 0.2.41 · 曲線施工
docs/curve-0241.jpg 為本專案 Chromium 施工實景拼圖，沿用已有原創水面、岸坡、道路與植被材質。曲線取樣、地格選區與施工提示為本專案程式。無新增第三方素材或費用。

### 0.2.42 · 園內林木群落
沿用本專案 src/conifer.ts 與 src/view.ts 針葉及闊葉樹、src/meadow.ts 草地。新增原創取樣、樹型配置與林下草色，docs/woods-0242.jpg 為本版遊戲截圖。無新增第三方素材、授權或支出。

### 0.2.43 · 群游
docs/shoal-0243.jpg 和 docs/swim-0243.jpg 取自本專案 Chromium 測試，沿用原魚體、材質與環境。無新增第三方資產或費用。

### 0.2.44 · 地表混合
src/surface.ts 為本專案原創程序紋理與混合遮罩，src/understory.ts 沿用原遮蔽圖及既有 Leafy Grass 掃描材質，權利及來源沿用前記。docs/surface-0244.jpg 為本版遊戲截圖。未引入外部素材或費用。

### 0.2.45 · 水域同框
沿用專案自製河鱸、黃鱸、礫石圖與既有 Babylon.js 9.40.0 輪廓渲染。docs/perch-0245.jpg、docs/fish-0245.jpg 為本專案兩版遊戲程式在 Chromium 模擬環境中的截圖拼合。無新增外部資產或費用。

## 0.2.46 · 林下植被
山蕨、金葉灌木、白花灌木由本專案原創，來源 src/shrubMesh.ts、src/shrubs.ts，於 src/view.ts 生成分枝、摺葉、花瓣與頂點色。docs/shrub-0246.jpg 為本版遊戲實景拼圖。沿用專案條款，無新增第三方資產、署名或費用。

## 0.2.48 · 滑翔補拍
src/wingStroke.ts、src/flight.ts 由本專案原創，沿用既有三種猛禽與三種翼龍的骨架、動作及各自授權，無新增模型或外部依賴。docs/flight-0248.jpg 為本版實景拼圖，無新增費用。

## 0.2.50 · 追蹤構圖
docs/framing-0250.jpg、docs/rim-0250.jpg 為本專案 0.2.48、0.2.50 遊戲實景拼圖。沿用原有飛行動物與 Babylon.js 描邊功能，無新增外部資產或費用。

### 0.2.54 · 2026-12-30
梅花鹿、白尾鹿、印度花鹿沿用 0.2.1 鹿科三階 GLB、原始動作與既有授權。北極狐沿用既有 arctic-fox 三階模型。新增專案原創 src/moult.ts 週期、src/growth.ts 骨骼比例、src/markings.ts 季節性色彩調整，不修改來源資產或引入外部素材。曆法及色階為遊戲表現設定。

### 0.2.56 · 研究站護送
專員沿用本專案原創人員模型。通風提箱、格柵、反光帶和雙手持箱姿勢為本次原創，見 src/visitor.ts、src/view.ts。無新增第三方素材或費用。

### 0.2.57 · 研究站載具
通風籠車、水槽車、長軸車、車輪與推車姿勢為本專案原創，見 src/carrierMesh.ts、src/visitor.ts。共用現有 Babylon.js 頂點與材質管線，無外購、下載或新增第三方授權。

### 0.2.58 · 象耳散熱
沿用 tools/elephant.py 生成的原創象類三種、九份模型，src/earMotion.ts 重新取樣既有耳根與耳緣骨架動作。無新增外部素材或授權費。長毛象行為為推測重建。

### 0.2.60 · 化石調查岩層
三地九款岩層圖紋為專案原創 SVG，見 src/strataView.ts，配合 src/strata.ts 的虛構調查紀錄使用。無外部素材或新增費用。

### 2026-12-30 · 0.2.61 · 底棲鰩科
本專案原創，沿用專案資產授權。以 Blender 4.3.2、Python、NumPy、SciPy、Pillow 製作，來源為 tools/skate.py、tools/skates.py、tools/skates.json 及 src/skates.json。幾何、蒙皮、動作與表面貼圖均由本專案產生，未匯入外部美術。下列為圖鑑延伸閱讀，中文名為遊戲用名。

- [金斑鰩 Raja brachyura](https://en.wikipedia.org/wiki/Blonde_ray) · 較寬長鰭盤、邊緣深斑與淺色斑塊。園區與追蹤鏡頭使用 public/brachyura.glb、public/brachyura-mid.glb、public/brachyura-far.glb。
- [藍眼斑鰩 Raja miraletus](https://en.wikipedia.org/wiki/Brown_ray) · 較薄鰭盤、雙側藍色眼斑與金邊。園區與追蹤鏡頭使用 public/miraletus.glb、public/miraletus-mid.glb、public/miraletus-far.glb。

### 2026-12-30 · 0.2.68 · 魚龍

本專案原創，沿用專案資產授權。幾何、表皮、蒙皮、骨架與動作來自 tools/ichthyosaur.py、tools/ichthyosaurs.py、tools/pelagic.py、tools/ichthyosaurs.json 及 src/ichthyosaurs.json。以 Blender 4.3.2、Python、NumPy、SciPy、Pillow 生成，無外部美術或新增費用。以下為圖鑑延伸閱讀。中文為遊戲名稱，體型、軟組織和體色為推測復原。

- [細吻魚龍 Leptonectes tenuirostris](https://en.wikipedia.org/wiki/Leptonectes) · 長吻、窄胸鰭、較淺尾葉。園區與追蹤使用 public/leptonectes.glb、public/leptonectes-mid.glb、public/leptonectes-far.glb。
- [豪夫魚龍 Hauffiopteryx typicus](https://en.wikipedia.org/wiki/Hauffiopteryx) · 深腹、較大的眼眶、寬前肢。園區與追蹤使用 public/hauffiopteryx.glb、public/hauffiopteryx-mid.glb、public/hauffiopteryx-far.glb。

### 0.2.76 · 四鰭蛇頸龍

兩種均為本專案原創，沿用專案資產授權。Blender 4.3.2、Python、NumPy、SciPy、Pillow 依 tools/plesiosaur.py、tools/plesiosaurs.py、tools/pelagic.py 與 tools、src 的 plesiosaurs.json 製作幾何、骨架、蒙皮、動畫及表皮。無外部模型、貼圖或新增費用。連結為圖鑑延伸閱讀。中文採遊戲名稱，軟組織、配色與游姿為推測。

- [小鎖龍 Microcleidus homalospondylus](https://en.wikipedia.org/wiki/Microcleidus) · 長頸、小頭、細長前鰭。遊戲使用 public/microcleidus.glb、public/microcleidus-mid.glb、public/microcleidus-far.glb。
- [始蛇頸龍 Eoplesiosaurus antiquior](https://en.wikipedia.org/wiki/Eoplesiosaurus) · 頭骨未保存，依近親推測。遊戲使用 public/eoplesiosaurus.glb、public/eoplesiosaurus-mid.glb、public/eoplesiosaurus-far.glb。

### 0.2.79 · 山林鮮果攤

本專案原創，沿用專案資產授權。src/amenityView.ts 使用既有 Babylon.js 場景零件、木材與配色製作弧形條紋遮棚、櫃台、木箱、鮮果、吊燈和取餐指示燈。src/finishes.ts 沿用園區招牌畫布。由 src/view.ts 在鮮果攤地格載入，沒有外部模型、貼圖或新增費用。

### 0.2.80 · 果攤員

沿用專案原創員工模型與授權。src/visitor.ts 增加橘衣、深綠長褲配色，src/view.ts 重用員工步行與手臂動作，在鮮果攤接單時抬手。src/amenityView.ts 調整吊燈位置。沒有外部素材或付費服務。

### 0.2.104 · 2026-12-30 · 滄龍類擴充

下列兩種均為本專案原創，使用 Blender 4.3.2、Python、NumPy、SciPy、Pillow 和既有 tools/mosasaur.py、mosasaurs.py、pelagic.py、cavity.py。自製網格、蒙皮、動作及材質，內含於遊戲 public 目錄。無第三方圖像、模型、動作或音訊匯入，無新增第三方素材授權義務。圖鑑中的延伸閱讀僅為外部文字連結。中文展示名、體態、鱗色和生態數值屬遊戲復原設定。

- 阿氏海蜥 [Halisaurus arambourgi](https://en.wikipedia.org/wiki/Halisaurus)，public/halisaurus.glb、halisaurus-mid.glb、halisaurus-far.glb。獨立的腹深、眼眶、後槳與鱗斑。
- 長吻伸展龍 [Ectenosaurus clidastoides](https://en.wikipedia.org/wiki/Ectenosaurus)，public/ectenosaurus.glb、ectenosaurus-mid.glb、ectenosaurus-far.glb。獨立的長吻、胸槳、尾葉及條紋。皮膚研究延伸閱讀 [Lindgren 等，2011](https://doi.org/10.1371/journal.pone.0027343)。

docs/mosasaur-02104.jpg 為本專案 Chromium 實景拼圖。版本與逐檔雜湊見 docs/assets.json、docs/build-inputs.json。

## 0.2.107 · 獼猴與象的高齡外觀

臺灣獼猴、日本獼猴、獅尾獼猴、非洲草原象、亞洲象、長毛象各自沿用已登錄的原創三階模型與 PBR 材質。新增的局部頂點色遮罩為本專案原創（src/markings.ts），不含外部圖像、模型或新依賴。近鏡與家譜截圖為本遊戲 Chromium 渲染。長毛象毛色變化屬美術推想，所有物種的老年表現僅作遊戲提示。

### 0.2.110 · 2026-12-30 · 長尾翼龍

兩件均由《萬物紀元》專案以 tools/pterosaur.py、pterosaurs.py、patagium.py 及 pterosaurs.json 原創生成骨架、網格、材質與動作，Blender 4.3.2 匯出供園區、追蹤與圖鑑使用。沿用本專案權利，未複製外部模型、貼圖或動畫。下列網址為圖鑑延伸閱讀，沒有匯入頁面圖文。
- [掘頜龍](https://en.wikipedia.org/wiki/Scaphognathus) · public/scaphognathus{,-mid,-far}.glb，短高吻、疏齒、寬翼與三帶膜紋。
- [曲頜形翼龍](https://en.wikipedia.org/wiki/Campylognathoides) · public/campylognathoides{,-mid,-far}.glb，長翼指、窄翼與五帶膜紋。

### 2026-12-30 · 0.2.113 · 水龜

以下兩件由《萬物紀元》專案以 tools/terrapin.py、terrapins.py、scute.py、terrapins.json 原創製作。Blender 4.3.2 匯出模型、骨架、動作與 PBR 材質供園區、追蹤、圖鑑使用。沿用專案權利，無外部模型或貼圖。圖鑑提供 Animal Diversity Web 延伸閱讀，未匯入頁面內容。
- [北美地圖龜](https://animaldiversity.org/accounts/Graptemys_geographica/) · public/mapturtle{,-mid,-far}.glb。鋸齒狀後緣、細線盾片與眼後黃斑。
- [佛羅里達紅腹龜](https://animaldiversity.org/accounts/Pseudemys_nelsoni/) · public/redbelly{,-mid,-far}.glb。高圓甲、紅橙腹甲與側斑。使用既有植物飼料。

### 0.2.118 · 大型貓科銜魚

沿用專案虎、花豹、美洲獅、獵豹及雪豹三階模型與既有餌魚。src/felineMeal.ts 在播放時調整取食姿勢，未修改 GLB 或新增外部素材。docs/jaw-tiger-02118.jpg、docs/jaw-02118.jpg 為本專案本機遊戲渲染截圖排版，供回歸比較。

### 0.2.120 · 外援車

沿用本專案 src/visitor.ts 補給員和 src/circuitView.ts 巡迴車，分別實例化外援車與載貨箱。docs/courier-02120.jpg、courier-unload-02120.jpg、courier-meal-02120.jpg 為本機遊戲截圖。未引入第三方資產。

### 0.2.121 · 分倉調撥

沿用原創 src/visitor.ts、src/circuitView.ts，調整手臂、軀幹與推車相對位置。docs/cross-{before,ride,loaded,complete}-02121.jpg 由專案在本機渲染截取，沒有新增外部素材。

### 0.2.122
腹側觀察沿用既有原創 skate、catshark 八種 GLB 與遊戲內餌料材質。docs/ventral-02122.jpg 是本專案遊戲引擎在 Chromium 軟體渲染的分鏡，未引入外部資產或費用。

### 0.2.123
三區連查沿用本專案既有原創地圖、岩層剖面及介面。docs/three-{bay,valley,ridge,record}-02123.jpg 為本版 Chromium 觸控模擬截圖，無新增外部素材。

### 0.2.124
小園逐格沿用既有赤狐、設施與地景。docs/starter-{step0,step6,step25,fed}-02124.jpg 由本專案 Chromium 觸控模擬截取，無新增外部素材。

### 0.2.125 · 兩種底棲貓鯊

模型、蒙皮、五段動作、盾鱗材質及兩種花紋皆由本專案原創的 tools/catshark.py、catsharks.json、denticle.py 與 cavity.py 生成。Blender 4.3.2，圖鑑生態文字自行撰寫。下列連結只供物種事實參考，未取用來源圖像、模型、聲音或文字。資產沿用本專案權利聲明，沒有新增外部美術授權或費用。

- 大斑貓鯊 Scyliorhinus stellaris · [Nursehound](https://en.wikipedia.org/wiki/Nursehound) · public/nursehound{,-mid,-far}.glb。大小褐斑與細黑點、寬胸、較高背鰭，供大斑貓鯊池及玩家引進。
- 鏈紋貓鯊 Scyliorhinus retifer · [Chain catshark](https://en.wikipedia.org/wiki/Chain_catshark) · public/chaincat{,-mid,-far}.glb。交錯鏈紋、較大眼眶與偏後背鰭，供鏈紋貓鯊池及玩家引進。
- docs/reef-02125.jpg、reef-mouth-02125.jpg、reef-park-02125.jpg 來自本次 Chromium 遊戲畫布分鏡。

2026-12-30 · 0.2.126 · docs/guide-relief-02126.jpg、docs/vendor-relief-02126.jpg 為本專案示範園 Chromium SwiftShader 觸控測試擷取，沿用原資產與署名，僅作驗收紀錄，無新增外部素材。

2026-12-30 · 0.2.127 · src/podCare.ts 原創齒鯨母幼姿勢運算，沿用既有三種齒鯨 GLB 與動畫。docs/pod-{journal,care}-02127.jpg 為本專案 Chromium 實景截圖及同一事件五幀並排，無外部新增資產。

2026-12-30 · 0.2.128 · docs/guard-rescue-02128.jpg、docs/guard-report-02128.jpg 為本專案示範園 Chromium SwiftShader 驗收截圖。沿用既有資產與署名，無新增外部素材。

### 2026-12-30 · 0.2.129 · 鯉形魚

以下皆由本專案原創，沿用既有授權。以 Blender 4.3.2、Python、NumPy、SciPy 及 Pillow 離線製作。tools/cyprinids.json、cyprinids.py、koi.py、salmon_skin.py 生成模型、蒙皮、動作和材質。參考頁只供圖鑑延伸閱讀，未擷取模型、貼圖或音訊。

- 歐鯽 Carassius carassius · public/crucian.glb、crucian-mid.glb、crucian-far.glb。高背隆起、長背鰭、古銅鱗、幼體尾斑，供一般池、繁育池與玩家園區使用。[物種資料](https://en.wikipedia.org/wiki/Crucian_carp)
- 草魚 Ctenopharyngodon idella · public/grasscarp.glb、grasscarp-mid.glb、grasscarp-far.glb。短背鰭、深叉尾、橄欖色深緣鱗片，供一般池、繁育池與玩家園區使用。[物種資料](https://en.wikipedia.org/wiki/Grass_carp)
- docs/carp-02129.jpg、docs/carp-family-02129.jpg 為本專案觸控驗收畫面縮排合圖，無新增外部素材或費用。

### 2026-12-30 · 0.2.131 · 兩棲鱷形

- 密西西比短吻鱷 alligator、澳洲淡水鱷 freshie 各三階 public/{asset}{,-mid,-far}.glb。專案原創，沿用專案內灣鱷鱗片貼圖與骨架工具。tools/crocodilians.py、tools/crocodilians.json、tools/river.py 對各物種製作四段吻寬、下齒偏移、肌肉輪廓、體色、背甲、步幅與尾擺。Blender 4.3.2、tools/hide.py。製作來源與逐檔雜湊見 docs/build-inputs.json。
- 圖鑑延伸閱讀 [Alligator mississippiensis](https://animaldiversity.org/accounts/Alligator_mississippiensis/) 與 [Crocodylus johnstoni](https://animaldiversity.org/accounts/Crocodylus_johnstoni/)。未匯入其文字、照片或模型。docs/croc-02131.jpg 與 docs/croc-family-02131.jpg 為本專案測試截圖合併，沿用原資產授權。無新增付費服務。

### 2026-12-30 · 0.2.132
- 盧佩龍 public/lupeosaurus.glb、lupeosaurus-mid.glb、lupeosaurus-far.glb。專案原創模型、色帶、蒙皮與動作，沿用 tools/hide.py 生成的背帆合弓類材質，Blender 4.3.2。來源與變更見 tools/river.py、tools/permian.py、tools/permian.json 和 src/permian.json，各階雜湊見 docs/build-inputs.json。頭部、軟組織、色彩及植食設定屬推測，圖鑑延伸閱讀 https://en.wikipedia.org/wiki/Lupeosaurus 。無外部模型、圖像或新增授權條件。
- docs/sail-02132.jpg、docs/croc-02132.jpg、docs/swamp-02132.jpg 為專案 Chromium 觸控驗收截圖合併，沿用既有資產授權。新增支出 NT$0。

### 0.2.133 · 側翼與取食

本專案原創動作校正及遊戲分幀 docs/wing-02133.jpg、docs/shore-02133.jpg。沿用已登錄的模型與環境，沒有新外部素材。

### 0.2.134 · 猛禽老年羽色與預約照護

原創程序羽色與遊戲實景 docs/elder-02134.jpg、docs/plan-02134.jpg。沿用已登錄的三種猛禽與園區資產，無新增外部素材。

### 0.2.135 · 長尾翼龍與門店替班

五種長尾翼龍的高齡斑紋為本專案原創程序配色，沿用原 GLB。docs/cliff-02135.jpg、docs/team-02135.jpg 為遊戲畫面，無新增外部資產。

### 0.2.136 · 古巴鱷與馬來長吻鱷

- public/cuban.glb、cuban-mid.glb、cuban-far.glb。古巴鱷圖鑑生態資料參考 [Animal Diversity Web · Crocodylus rhombifer](https://animaldiversity.org/accounts/Crocodylus_rhombifer/)。
- public/tomistoma.glb、tomistoma-mid.glb、tomistoma-far.glb。馬來長吻鱷資料參考 [Animal Diversity Web · Tomistoma schlegelii](https://animaldiversity.org/accounts/Tomistoma_schlegelii/)。
- 以上造型與動作由本專案既有鱷類工廠及材質流程生成，沿用原有授權，未匯入外站模型、影像或原文。docs/marsh-02136.jpg、docs/shops-02136.jpg 為本遊戲分幀。

0.2.137 · 曬背石灘由本專案 src/baskingStone.ts 原創生成，分層岩面、周邊碎石、頂點色與 PBR 材質，共用實例，無外部模型、貼圖或新增費用。docs/bask-02137.jpg 為本作遊戲實景，沿用既有動物與地景授權。

0.2.138 · docs/repair-02138.jpg 為本專案 Chromium 實景與介面，沿用既有授權，無新增外部資產。

### 0.2.139 · 劍龍類新增成品

- 巨刺龍 Gigantspinosaurus sichuanensis，public/gigantspinosaurus{,-mid,-far}.glb。形態延伸閱讀 https://en.wikipedia.org/wiki/Gigantspinosaurus 。肩刺方向、色澤、甲列與步態為原創推估。
- 巴山龍 Bashanosaurus primitivus，public/bashanosaurus{,-mid,-far}.glb。形態延伸閱讀 https://en.wikipedia.org/wiki/Bashanosaurus 。以厚背板基部為辨識線索，完整甲列、體長、色澤與步態為原創推估。
- 兩者由本專案 tools/stegosaur.py、stegosaurs.py、pebble.py 與 cavity.py 產生模型、蒙皮、動作及材質。沿用既有專案授權，無引用外部模型、圖片或動作。docs/plates-02139.jpg、docs/site-species-02139.jpg 為本版遊戲取樣。無新增費用。

0.2.140 · docs/study-02140.jpg 由本專案 Chromium 截取，使用既有園區、赤狐及原創介面，無新增外部資源。

0.2.140 · docs/pages-02140.jpg 為本專案正式網址的巨刺龍跟拍截圖，沿用既有遊戲資產。

0.2.141 · docs/fox-course-02141.jpg 為本專案 Chromium 測試截圖拼版，沿用既有赤狐、北極狐模型及骨架資料，無新增外部素材。

0.2.142 · docs/course-02142.jpg 由本專案 Chromium 觸控測試畫面拼版，無新增外部素材。

0.2.143 · docs/reels-02143.jpg 來自本專案 Chromium 覓食至進食的 32 幀拼版，沿用現有模型與動畫。未引進外部素材。

0.2.144 · docs/shore-02144.jpg 與 shore-others-02144.jpg 由專案 0.2.143、0.2.144 Chromium 實景拼版，無外部新增資產。

0.2.145 · docs/tea-02145.jpg 為本專案 Chromium 茶屋調度橫直向實景拼版，未引入外部素材。
0.2.146 · docs/tea-study-02146.jpg 取自本專案 Chromium 測試，無新外部素材。

0.2.147 施工格線由專案程式繪製，原生林沿用既有素材。

0.2.148 林秋禾對話、交接本與章節腳本為專案原創。教學園、截圖取自專案內原有動物與設施。未新增第三方素材或付費服務。

0.2.149 茶屋三園日比較畫面由專案既有介面和試算產生，無外部新增素材。

## 0.2.150 · 2026-12-30
六種恐龍高齡斑紋為本專案原創程序配色（src/elderCrown.ts），沿用角龍、馳龍原模型與材質。docs/crowns-02150.jpg、docs/crown-care-02150.jpg 為遊戲實景紀錄，無新增外部素材。

## 0.2.151 · 2026-12-30
src/snowpack.ts 為本專案撰寫的 Babylon.js 積雪著色器，沿用原有草地及外圍林地紋理、法線與遮蔽，未新增外部素材。docs/snow-02151.jpg 為本版遊戲實景。

## 0.2.152 · 2026-12-30
本專案原創折葉幾何、飄落動作及樹冠積雪材質（src/leafFall.ts、leafView.ts、snowpack.ts），重用闊葉與針葉原紋理。docs/leaf-02152.jpg 為遊戲實景，無新增外部資產。

## 0.2.154 · 手機導覽
src/navigation.ts 的園舍、足跡、營運圖、葉片放大鏡與四格選單為本專案原創 SVG 路徑。無新增字型、素材套件或外部服務。

## 0.2.155 · 海生老年斑紋
src/marineAge.ts 為專案原創程序化 UV 斑紋，套用既有自製鯨豚、魚龍、蛇頸龍及滄龍類模型。未新增第三方素材。老年斑紋為遊戲美術設定，史前外觀屬推想。

## 0.2.156 · 門外園務區與後場
src/fieldStation.ts 和 src/view.ts 的研究站、檢疫室、木構後場與屋頂為專案原創，使用既有 Babylon.js 合批工具。底棲魚高齡色斑由 src/marineAge.ts 程序繪製，為美術設計。雙谷大園重用現有原創建材、物種與植被。未引入新第三方資產、服務或授權義務。

0.2.157 · 接駁候車亭由本專案在 src/view.ts 原創建模，木座、雙坡頂、護欄、鋪面和警戒線沿用引擎材質。docs/field-02157 為本專案遊戲實景。無新增外部素材與授權費。

0.2.158 · 候船廊木地板、護欄與帆布頂由 src/view.ts 原創建模。src/freshwaterAge.ts 為原創年齡辨識設計，套用既有 koi.py 製作的九種淡水魚 GLB。docs/field-02158 使用本專案畫面。未新增第三方資產或付費服務。

0.2.159 · 避難處沿用專案原創 src/shelterView.ts 棚架、座椅及燈號，新增 src/view.ts 路旁基座和入口標線。src/scuteAge.ts 使用既有 terrapin.py 與 river.py 製作的模型，原創年齡視覺設計，無新增外部素材或費用。docs/field-02159 為本專案實景。

0.2.160 · src/view.ts 備藥庫為本專案原創程序建模，含百葉、面向診療站的移交門及屋面標記。docs/field-02160 為本專案遊戲截圖。未引入外部資產及費用。

0.2.161 · docs/field-02161 為本專案赤狐示範園與冷熱照護面板實景，未新增外部素材或費用。

0.2.162 · docs/field-02162 為本專案赤狐示範園、安寧訪視及紀念簿實景。無新增外部資產或費用。

0.2.163 · src/cervical.ts 為原創程序骨架動作。歐羅巴龍、馬扎爾龍、阿馬加龍沿用 tools/sauropod.py 產製的三階 GLB 與材質。docs/field-02163 為本專案遊戲實景及骨架測量。未新增外部資產、授權或費用。

### 0.2.164 · 商店後場
雙扇卸貨門、門燈、把手、雨遮和踏板警示線為本專案原創，使用 src/view.ts 既有建築幾何與材質流程。無第三方素材、額外貼圖或費用。

### 0.2.166 · 象群送水
原創動作重用本專案 tools/elephant.py 的 Proboscis 動作資料與象群三階模型。混合程式位於 src/elephantDrink.ts，實景為遊戲引擎擷取。未引入其他來源、授權、貼圖或模型。
