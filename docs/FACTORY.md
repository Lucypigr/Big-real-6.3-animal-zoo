# 生物資產批次製作

## 鮭科
前置環境沿用 Blender 4.3.2、Node 24、Python、NumPy、SciPy 與 Pillow。執行 npm ci。調整 src/salmonids.json，保留已發行的物種名及資源鍵。長度單位為米，速度是每秒格數，stride 為擺尾週期的前進距離。背側、體側、腹側與斑點使用 sRGB 0–255，鰭色使用線性值。參數是代表個體和遊戲設計值。只適用於相同鰭配置、上下顎和泳姿的鮭科魚體。跨骨架家族先驗證關節與行為。

1. 執行 python3 tools/school.py。依固定種子產生色斑、法線及粗糙度。依物種重建截面、下顎、脂鰭、尾叉、胸鰭根與骨架尺寸。共用 20 骨和五段動作時序。三種 LOD 在暫存目錄完成後核對 GLB 結構、骨名、動畫、材質、尺寸及面數。失敗時保留 public 舊模型。檔案輸出及雜湊見 docs/assets.json。重建全庫使用 sh tools/export.sh。
2. npm test，npm run build。啟動本機靜態伺服器。URL 指建置網址，node tools/shoal.mjs 逐池檢查材質及游動。FISH=虹鱒 node tools/play.mjs 以觸控建園測消費、補料和重載。更換 FISH 可跑其他魚。原始畫面存於 /tmp。每批保留一組新舊輪廓和動作，集中修正，不為相同內容反覆錄影。
3. 正式驗收另查近景解剖、動作連續性、與水面和餌料的接觸、生命階段及手機實機。新增物種不可只改顏色。

## 鳥類
node tools/flight.mjs 離線解壓固定來源六段動作，嚴格比對節點、親緣和關節順序，再重編 GLB 存取索引。blender -b -t 1 --python-exit-code 1 -P tools/flight.py 生成 generated/flight.blend，移除匯入輔助網格。55 骨，前向為 Blender -Y。腳本 refit 以兩肩為固定點改變翼段長度，保留關節方向。逐幀檢查三組翼長。docs/flight.json 的 span 是兩翼尖骨頭間距。動作含髖部高度，後續飛行高度不可重複加入。需另製原創羽翼表面、驗證折翼、地面動作、圍網與起降。0.1.14 時尚未放入可引進清單，後續狀態見下。

## 取捨
- 重新查詢 Poly Haven 模型索引，animal、bird、fish 分類未找到合適模型。只保留既有授權地表。
- [Infinigen](https://github.com/princeton-vl/infinigen/tree/3a33ea7191a9cece395eb572ee6136643b3c2a80/src/infinigen/assets/objects/creatures) 有魚、鳥與身體曲線資料。主庫 BSD-3-Clause，僅檢查官方索引與授權，未匯入或宣稱其所有資產皆可用。已具備能直接接入既有食物與骨架系統的魚體，優先沿用。鳥類優先使用可離線取得起降動作的 Mesh2Motion。
- Mesh2Motion 基礎鳥模型 2,166 三角面與色票貼圖，未用於成品。只採用核對過的骨架與動作。變體另有各自授權，未使用。

## 0.1.15 統一入口

在專案根目錄執行以下命令。套件版本見 package-lock.json，模型以 Blender 4.3.2 匯出。

|命令|範圍|
|---|---|
|sh tools/export.sh --plan|顯示受影響物種，不產生模型|
|sh tools/export.sh|製作異動的物種，檢查全庫後替換有差異的 GLB|
|sh tools/export.sh --force --check|只在暫存目錄全量重建 GLB，比對現行 public。會更新 generated 中間檔和骨架檢查報告|
|sh tools/export.sh --family aviary|只製作異動的猛禽。其餘家族名為 school、koi、river|
|URL=http://127.0.0.1:3000 node tools/wings.mjs|透過示範園選單定位每種猛禽，以固定 tick 取樣。核對 55 骨、收翼變形、兩張 PBR 貼圖、翼尖高度變化|
|URL=http://127.0.0.1:3000 FISH=哈斯特鷹 node tools/play.mjs|從空地觸控建園到存讀，FISH 為相容舊腳本所留，可傳其他物種名|

tools/factory.py 追蹤產生器、個別造型參數、Blender 版本、鳥類動作來源和 GLB 實際內容。定價、速度和步幅由模擬處理，無須重建模型。更換 Python 數值套件或工具鏈環境後請使用 --force。暫存區使用同磁碟硬連結讀取未變更資產。全部結構檢查成功後才逐檔替換，並非跨檔原子交易。不要同時開啟兩個製作程序。docs/build-inputs.json 是製作快取，無法代表美術驗收。

鳥類已完成短飛接線。src/raptors.json 設置羽色、喙、翼弦、體型、足爪與尾叉。tools/raptor.py 建立分層飛羽、羽軸、鉤喙、腳趾及眼眶。待機時以每個頂點的混合蒙皮逆矩陣解出收翼形狀，再隨動畫展翼。tools/vane.py 生成羽枝法線與粗糙度。GLB 兩組動畫分別控制骨架及收翼，需同步取樣。原始影格 0–28 待機、30–40 行走、42–74 起飛、76–89 振翅、91–104 滑翔、106–146 降落、148–172 新增低頭動作。現階段限兩相鄰草地短飛，食臺採步行，不支援自由高空巡航或網室。

## 成長與換色
新增物種同步填 src/growth.ts 的 nursery 和 src/markings.ts 分齡規則。獨立進食至成年為遊戲時間 8–24 分鐘。每次動畫取樣後套用頭、尾、翼或胸鰭比例，依來源網格及階段重用頂點色，無需另外輸出幼體 GLB。換色分段，比例連續。鳥類輸出快取只追蹤實際使用的 meshoptimizer 鎖定資訊，更新遊戲版本不需重匯。
本機預覽開啟後執行 URL=http://localhost:4173 OUT=/tmp/ages node tools/growth.mjs，再用相同 URL 執行 node tools/nursery.mjs。核對不同年齡同園時成體不變色。

## 0.1.20 共用材質製程
在 Blender 建立網格與線性頂點色後，匯出前呼叫 tools/cavity.py 的 bake(mesh, color, reach, strength) 一次。以綁定姿勢每點 32 條短射線估算遮蔽，再沿邊濾波。半徑按匯出前的局部尺度調整，避免把腳、翼或下顎的陰影永久留在軀幹。改動共用烘焙會使八種快取失效。魚類花紋仍保留頂點色，錦鯉不需要基色貼圖。猛禽的羽軸和體羽共用圖集，縮小法線後重新正規化。

執行 sh tools/export.sh --plan 檢查影響，sh tools/export.sh --family aviary 單獨匯出猛禽，或 sh tools/export.sh 更新全部失效資產。node tools/lint.mjs 核對 GLB。改變天空時另用 Python、NumPy、Pillow 執行 python3 tools/skyprobe.py 及 python3 test/probe.py。靜態探針只隨天候改變亮度，不反射移動中的動物。

啟動建置預覽，設 URL 和 OUT 後執行 node tools/portraits.mjs 取得同機位近景、node tools/growth.mjs 檢查成長和 LOD、node tools/light.mjs 檢查觸控切換。前兩項在實驗入口固定模擬，最後一項從遊戲按鈕進入。按修改範圍選跑。

## 0.1.23 地面步態
- tools/river.py 的 skin() 在同一截面計算皮膚與鱗甲基底，保留口裂、牙齒與背帆的錨點。使用不同的胸廓、背部、肩胛、後腿和尾部曲線，沿用 18 骨與原有五段動作。
- tools/perch.py 在匯出階段重算共用鳥類動作庫的 0–28 待機和 30–40 步行。stride 是世界公尺，先除以骨架尺度，再計算支撐期反向平移與擺動期抬腳。髖位移與原本上腿姿態決定脛骨起點，兩節逆向運動學解出飛節，轉回父節點局部四元數。可達性或腳部正向驗算失敗會阻止整批替換。飛行和啄食的影格位置維持不變。
- 調整單一猛禽的 stride 只重建該物種三個 LOD，改共用 perch.py 重建三種猛禽。sh tools/export.sh --plan 後執行 sh tools/export.sh。python3 test/factory.py 驗快取，blender -b -t 2 --python-exit-code 1 -P test/avian_stride.py 和同命令換 tools/stance.py 回讀 GLB。設定 REPORT 可保存鳥類數據。RIG_DIR 僅供取得舊版基準，不執行新版漂移門檻。
- 預覽啟動後，URL 設為網址，OUT 設為輸出資料夾，node tools/steps.mjs 核對近景步行。BIRDS=1 僅驗猛禽。TRAY=1 node tools/wings.mjs 走示範園與追蹤按鈕驗證接近和進食。單格草地之間也能短飛，勿以沒有 passage 作為步行的唯一判準。

## 0.1.25 棲地與追蹤批次檢查
- 新物種在 src/habitat.ts 的 profiles 提供葉色、岩色、葉叢大小、相對起伏，使用 satisfies Record<Species,...> 在建置時檢查遺漏。美術參數不改變模擬。程式從最早入住的個體搜尋相連草地、水域和食臺，僅在同高圍欄內緣布置。沒有圍欄的空地不產生岩石帶。這是視覺分區，無法用來判斷封閉或混養福利。
- 每簇有近景與精簡三角形索引，兩者共用頂點與材質。以 16／20 公尺切換，避免邊界反覆切換。調整幾何時保留 ends 對每簇的對應和攝影機遮擋剔除。
- npm test、npm run build，靜態預覽後設定 URL、OUT。node tools/habitat.mjs 以固定全成體進度擷取五個鏡位，核對世界資料不變。node tools/roster.mjs 從存檔選八景園，以觸控循環檢查物種、近景骨架、貼圖和手動旋轉。兩者輸出分開存放。圖像須另行檢視。新增物種時需更新測試園的入住清單才能擴大覆蓋。

## 0.1.27 猛禽批次回讀
調整 src/raptors.json 的 streaks（頭頸縱紋）、barring（翼羽橫斑）、fringe（羽緣）和 fingers（翼尖延伸）。單一物種只重建其三個 LOD。共用羽片或圖集變更會重建整個鳥類家族。
- sh tools/export.sh --plan 檢查範圍。sh tools/export.sh 先在暫存區產生 GLB，通過結構檢查後由 test/mantle.py 同時播放骨架和 Mantle 形變，逐幀抽查收翼、滑翔寬度與各 LOD 落差。失敗時不替換 public。Blender 預設只會啟用其中一條動畫。
- MANTLE_REPORT=/tmp/widths.json sh tools/export.sh --check --force --family aviary 可在改工廠時檢查重建一致性。一般造型調整只需增量匯出。REPORT=/tmp/stride.json blender -b -t 2 --python-exit-code 1 -P test/avian_stride.py 另查足底。
- 設定 URL 為本機預覽。ONLY=kite,sea-eagle,haast OUT=/tmp/land node tools/portraits.mjs 取地面近景，加 SOAR=1 並換輸出目錄取飛行近景。node tools/wings.mjs 檢查玩家追蹤後的動作取樣。輪廓檢查無法判斷羽毛穿插和解剖可信度，仍需看實際畫面。

## 0.1.29 魚類共用輸出
- 使用 sh tools/export.sh --plan 與 sh tools/export.sh。tools/salmon_skin.py 現在也負責錦鯉，生成連續色彩、法線及金屬粗糙度圖集。tools/hide.py 只管兩種四足動物。個別重建可用 --family koi 或 --family school，共用腳本變動時請省略篩選，避免只更新其中一組。
- 魚類近距離圖集 1024×512，中距離 256×128，最右 32/1024 保留中性取樣，眼睛、鰭條和口部由頂點色處理。遠距離為頂點色。tools/lint.mjs 檢查三張圖與尺寸，test/factory.py 核對改動魚類圖集只重建三種。新物種須同步 src/care.ts 的照護提示及 src/growth.ts 的育成資料。
- URL 指向本機預覽，OUT 指定個別輸出目錄。ONLY=koi,rainbow,char node tools/portraits.mjs 及相同篩選的 node tools/growth.mjs。node tools/swim.mjs 依水生目錄逐種檢查擺尾、胸鰭、上浮和張口。每種取十二幀，其中三幀量測蒙皮後口部最近頂點與該個體浮料中心的距離。嘴型不同時同步檢查 src/feeding.ts 的定位與取樣範圍。node tools/care.mjs 跑橫直向照護及存讀流程。以上都沒有改變物種引進費用或取食扣庫存時機。

## 0.1.30 四足批次
改 tools/hide.py 僅重建 river、sail。REPORT=/tmp/soles.json sh tools/export.sh --check --force --family river 可重建比對並輸出分級數據。tools/factory.py 在替換前用 Blender 回讀三段 GLB。test/tetrapod.py 採 24 fps 的 48 幀步態，每兩幀取樣四足剛性掌底頂點，依物種步幅補償前進。支撐期中心包圍盒對角須小於 20 mm，全組最低點落在 −2 至 3 mm，四足各自最高抬升中的最小值落在 60 至 150 mm。進食幀 162 相對 150 的吻端垂直跨度增幅須在 80 至 160 mm，13 個姿勢三段外框最大差低於 15 mm。尺度為模型空間，非真實化石測量或遊戲地形 IK。以上時序與界限限此二種。
瀏覽器另跑 ONLY=river,sail URL=http://localhost:4173 OUT=/tmp/walk node tools/steps.mjs，同樣環境分別執行 portraits.mjs 與 growth.mjs，分開輸出目錄。

## 0.1.32 靜態封包
先 npm run build，再 python3 tools/package.py。讀取 package.json 版本，在 docs 產生完整 field-版本.zip。若 dist 已由本機 3000 埠提供，追加 --preview 逐檔比對回應。封裝前檢查所有分級 GLB 與 public 一致。固定檔案時間和順序，靜態素材放在經常變動的程式之前，同版建置可在相同環境重製比對。失敗時不替換既有 ZIP。

## 0.1.33 渲染回歸
- URL=http://localhost:4173 OUT=/tmp/park node tools/estate-cost.mjs 以暫停八景園、全園與兩個固定個體檢查完整渲染。每幀 draw calls 採 Babylon 前後計數差。groups 為可見 mesh 索引估計，含實例與 LOD 來源，不能直接相加作為實際提交數。
- URL=http://localhost:4173 OUT=/tmp/paired node tools/pass-pair.mjs 在同一 Chromium 交錯跑 0.1.32 和本次 dist。兩份靜態包除 era.js 外須相同。每個鏡位分別暖機，按 ABBA BAAB 跑，每組 5 幀，剔除第一幀。每次完整繪製後讀回 1 像素，同步等待該幀渲染完成。此為單幀渲染診斷，不能推算真機 FPS。
- URL=http://localhost:4173 OUT=/tmp/decks node tools/lookouts.mjs 驗證八座觀景臺各自保留一批木構、多色頂點、木紋和編號點選。使用軟體渲染時另可跑 tools/scenery.mjs 核對固定鏡位快取。

## 0.1.34 · 共用四足接合
tools/girdle.py 使用身軀截面站位、物種輪廓及左右側挖出四個開口。沿周長對齊不同密度的四肢截面，選擇距離平方和最小的起點，插值皮色與骨權重，僅對接合帶平滑。輸出前逐邊驗證反向配對。適用沿 +X、角度零在 +Y、前後肢各一對的河谷模板。其他科別需依體態重設開口位置、骨架標誌及觸地資料。
test/tetrapod.py 讀回後只在測試圖中合併座標相等的 UV 接縫點（五位小數），由一條小腿沿實際邊遍歷，檢查四條小腿的高權重點是否在同一連通分量。未檢查眼、爪、足墊等獨立構件整體水密性。檢查範例沿用 0.1.30 指令。另以 URL=http://localhost:4173 SWIM=1 SAMPLE=1 OUT=/tmp/wet node tools/limbs.mjs 檢查灣鱷水中姿態。

## 0.1.37 · 頭骨定位與魚類材質
- tools/koi.py 和 tools/salmon_skin.py 共用沿身長的鰓蓋弧線。改輪廓須同步檢查 UV 軸向、鰓蓋後緣與眼睛位置。魚類近／中景採幾何起伏、法線、色彩及粗糙度，鮭科嘴角位於臉部貼圖內。遠景移除側唇細管，保留前端上下唇與顎骨。
- 每個 GLB 的 skin 需有唯一 head，src/portrait.ts 以公尺為單位指定綁定姿勢頭部焦點，套用逆綁定矩陣、頭骨節點世界矩陣。新增家族須核對原點、軸向、尺寸和視角。npm test 逐級讀回 POSITION、JOINTS_0、WEIGHTS_0 確認焦點在頭部權重 ≥ 0.75 的頂點包圍盒內。現有匯出使用 8 位關節索引及 32 位浮點權重。
- npm run build 後指向候選靜態站。FACE=1 URL=http://127.0.0.1:3000 OUT=/tmp/faces node tools/roster.mjs 走八景園觸控與方向切換。先建立 OUT 目錄。FACE=1 URL=http://127.0.0.1:3000 OUT=/tmp/swim node tools/swim.mjs 檢查三種魚游動與取食。省略 FACE 可重用全身流程。

## 0.1.40 · 同種體色批次
1. src/pigment.ts 為每個物種定義三個標示和兩組非基礎體色。新增家族時按匯出後 GLB 的局部座標定義遮罩，別直接套用魚或鳥的長軸。錦鯉使用不對稱墨色鞍斑、鮭科保留魚腹與側線色階、四足類區分軀幹與背帆、鳥類依羽色明度調整翼面。這些屬遊戲美術變體，並非自然族群基因結論。
2. 引進個體由穩定 ID 決定兩個等位基因。園內出生者各取雙親一個，取樣僅依自身 ID、出生 tick，沿原家系回推，無需存入新欄位。雜合個體顯示既有基礎色。家譜和模型共用判讀。各齡遮罩在 src/markings.ts 先套用，體色在原始綁定姿勢計算，變形由同一套骨骼驅動。LOD、物種、年齡段與色型相同的活躍個體共用幾何。新組合仍需初次建立頂點與索引緩衝，沒有新增 GLB 或貼圖下載。
3. 執行 npm run build 並啟動靜態伺服器。設定 URL、OUT 暫存目錄後，PATTERNS=1 node tools/portraits.mjs 檢查三種成年體色，PATTERNS=1 node tools/growth.mjs 檢查非基礎色、骨骼比例和資源釋放。可用 ONLY 逗號分隔 asset。node tools/palette.mjs 驗證二疊紀園家譜、觸控、存讀與相機中心射線。比色應同組看構圖與色塊位置，個體動畫相位和水面遮色仍可能不同。

## 0.1.41 · 共用頂點資料
- src/markings.ts 的 paintedSurface 適用於常駐 AssetContainer 中的已綁骨 GLB。位置、法線、UV、骨架索引與權重由原模型持有，各體色只建立唯讀視圖。不得原地改寫或先卸載基礎資產。形變目標交由 Babylon 重新綁定。CPU 索引沿用原陣列，GPU 索引仍由各 Geometry 管理，以保留拾取、還原及釋放路徑。
- 近中距 GLB 是 RGBA16，遠距是 RGB 浮點。上色後統一儲存為正規化的四通道無號 16 位元，每頂點 8 bytes，遠距補不透明度。更換格式、引擎或串流策略須重新核對所有權、格式及釋放，不能讓仍在使用的視圖失去原緩衝。
- node tools/coat-budget.mjs 直接載入 24 個 GLB。每個檔案驗三色乘三齡扣除共用原樣成年組，共八個變體。核對索引、頂點、緩衝共用、逐頂點理論體色與釋放。輸出的 variantBytes 是每一種變體獨有靜態頂點和索引資料長度，排除共用資料、引擎管理物件、形變目標、貼圖與驅動配置。比較舊版用本腳本搭配 fea37ee 的 src/markings.ts 並設定 BASELINE=1，僅取消新版專屬共用檢查。

## 0.1.42 · 草地接觸與飛行追蹤
新四足骨架須對應四個 Foot 結尾的足部節點，現有鳥類使用 Foot_L、Foot_R 與胸部 spine_1。src/tread.ts 依草葉五個頂點、九個索引分段，調整草葉拓撲時須同步調整。每片草葉受力取最大值，依模擬 tick 回復。以 OUT 指定暫存目錄，node tools/tread.mjs 批次驗證各種起降、步行或水域樣本、根部與 GPU 頂點資料。ONLY 可傳入逗號分隔的 asset。node tools/tread-touch.mjs 操作哈斯特鷹園。改動遊戲輸入或鏡頭後應重測觸控路徑。

## 0.1.45 · 休息動作共用規格
- 猛禽沿用 spine_2、spine_3、head。姿勢在取樣原動作、套用幼體比例後，以身體座標系轉動三節，沿用原翅膀和足部動畫。轉向由個體 ID 決定。四足保留原休息姿勢。沒有眼瞼的三種魚保持睜眼。
- src/repose.ts 的眼眶定位依 tools/raptor.py、tools/river.py 的 bind space。猛禽依翼展與 skull 修正，四足依兩套頭型定位。新增不同頭型、骨架或具眼瞼的水生動物需另建定位規格。只在近景第一次閉眼時建立左右眼合批網格，與頭骨同步釋放。
- 啟動預覽後，URL=http://127.0.0.1:3000 OUT=/tmp/rest45 node tools/repose.mjs。以遊戲模擬自然進入休息後取樣 0、6、20、64、70 tick。可用 ONLY=kite,haast 限縮重驗。核對眼部遮蓋、翼頸交界及重繪漂移。另以 node tools/repose-touch.mjs 驗證匯入、追蹤與存讀。

## 0.1.46 · 猛禽進食
- src/peck.ts 依翼展、bill、skull 及成長比例計算上喙鉤端與口腔定位，依照 tools/raptor.py 的 GLB 綁定座標，使用 mouth_upper、mouth_lower、spine_0。新增鳥種若改喙型或骨架，需要重新核對定位。三種 LOD 均用同一套取樣。魚類及四足有各自的取食方式。
- 進食共 35 tick，從已扣除的 mealPortion 盤位取走動態餌魚。轉身、低頭、銜取、抬起、吞嚥、歸位都用進食倒數，讀檔不需新增欄位。盤位角度以步距、轉身量以及臺面邊界選擇。實際生效、補貨及扣料一律由 world.ts 處理。
- URL=http://127.0.0.1:3000 OUT=/tmp/peck46c node tools/talon.mjs 逐一檢查三種猛禽及幼鳥的足端高度、食物位置、喙端接觸和吞嚥後清除。PECK=1 node tools/repose-touch.mjs 透過匯入與甲槽重載進食中的哈斯特鷹園。

## 0.1.49 · 觀景臺回望
- src/attention.ts 在同一幀重用每臺可見名單。沿用遊客已看過的物種及興趣判斷，僅隊首觸發回望。巡遊或適應時依遊客站位、地勢與頭部方向計算，開始及結束依觀景臺服務進度。動物照護、同伴、購票、視線計次及存檔均沿用模擬結果。
- 沿用 head 關節與 GLB 軸向轉換。三種猛禽以 spine_3 及 head 分攤轉動，移動中限幅。水生動物只小幅側偏及抬頭，四足限制頸部扭轉。未增添資產、額外網格或外部授權。新骨架需核對頸椎及前向軸。
- OUT=/tmp/eyes49 URL=http://127.0.0.1:3000 node tools/attention.mjs 逐種從示範園前 2400 tick 找出有明顯轉動的樣本，對照組只將該臺服務時鐘歸零，檢查同姿勢頭骨轉角、暫停重繪、狀態不變與後續 6、12、18 tick。node tools/attention-touch.mjs 匯入黑鳶園第 264 tick 並從正常入口追蹤第二隻黑鳶，存甲、重載比對與繼續。畫面見 QUALITY.md。

## 0.1.50 · 動物亮部、特寫景深與模板生命週期
- src/lens.ts 將同一個 Babylon.js 9.40 KHR PBR Neutral 色調映射設定交給每次載入的動物材質，曝光 1.13，沿用環境探針、法線與粗糙度。一般地景使用原有設定。特寫按「景深」才建立後處理，焦距由頭部錨點到相機的距離決定。單次全螢幕處理取用原有場景深度，以 16 點螺旋取樣模糊遠景，排除前景樣本。WebGPU 或無深度貼圖時隱藏此開關。離開特寫釋放後處理，並恢復原本的場景快取路徑。
- 按「拍照」只重繪目前姿勢，不推進模擬。按原畫布比例將長邊提升到至少 1600 像素，已達該尺寸時維持原解析度。JPEG 品質 0.96，拍後還原畫布。手機下載行為仍需 Safari 實機驗證。
- 執行 OUT=/tmp/lens50 URL=http://127.0.0.1:3000 node tools/lens.mjs。相同腳本在舊版預覽取得基準，再執行 python3 tools/lens-check.py /tmp/lens50base /tmp/lens50。要求目前 832×496 固定取景下的背景與中心區域有內容，開景深後背景相鄰列亮度差小於原值七成，中心保留八成以上。這是固定機位故障檢查，調整物種比例後需重新核對取樣區域。手機流程用 node tools/lens-touch.mjs。
- 新增變形動畫時，保留 AssetContainer 原始管理器。src/detail.ts 的 ownMorphs 收集角色實例的複本，依管理器去重，在根節點釋放時清除。切換 LOD、換園、移除個體都走這條路徑。FILE=/tmp/retained50.json node tools/park-memory.mjs 查驗。測試瀏覽器回收垃圾僅用於分析存留量，遊戲不會強迫回收。

## 0.1.51 猛禽初級飛羽
同族新增物種沿用 Avian 骨架、飛行片段及 Mantle 收翼。src/raptors.json 的 primaries 為由內到外十組右側羽尖 [x,y]，使用綁定姿態座標，另一翼鏡射。x 介於 1 和 2，y 介於 -0.5 和 0.85，皆不含端點，y 必須嚴格遞減。調長度和後掠時一併核對翼展與折疊。python3 tools/factory.py --plan 先查輸入及影響，python3 tools/factory.py 執行增量生產。
- Blender 背景匯入輸出 GLB。test/mantle.py 取滑翔左右半翼長的 86.5%、89%、91.5%、94% 四截面，投影三角形並合併間隙小於等於半翼長 0.6% 的區段。每翼至少兩個截面應有兩段或以上。這能抓到翼展合格但翼尖黏成一片的退化。仍須看飛行實景及收翼狀態。
- 本機預覽後 URL=http://127.0.0.1:3000 node tools/remiges.mjs 輸出五姿，OUT 指定目錄。URL=http://127.0.0.1:3000 NO_SHOTS=1 node tools/wings.mjs 走觸控選園、追蹤並驗證指定模擬時刻，跳過重複截圖。

## 0.1.55 批次匯出與轉向驗收
- Blender 產物在 tools/factory.py 的暫存區由 tools/lint.mjs 呼叫 tools/skin-check.mjs，直接檢查每個 primitive 的 POSITION、NORMAL、JOINTS_0 和 WEIGHTS_0。支援現行 float 權重和法線、U8/U16 骨索引及交錯 stride。若將來引入量化或壓縮，先對應解碼再驗收。npm run lint:assets 可獨立檢查既有成品。node test/skin.mjs 在記憶體破壞四份副本，確保檢查有效。
- 共用動作、讀檔或新增物種時，在建置預覽執行 OUT=/tmp/turns URL=http://127.0.0.1:3000 node tools/turns.mjs。依 catalog 逐種從示範園找首次非食臺直角路線，以實際移動片段暖機、套用近景模型、觸控存讀後核對世界資料及根節點角度與位置。找不到路線即報錯，須為新移動域補代表案例。同步檢視 before / after 圖，不以位置相符推論全部關節正確。

## 0.1.56 批次診斷及飛行追蹤
- tools/lint.mjs 逐檔收集首個結構錯誤，並分別比較可讀取的近中、近遠景骨名、片段及面數。失敗時將檔名與診斷送 stderr，exit 1，不寫出部分清單。成功時 stdout 保持 docs/assets.json 格式。tools/factory.py 既有暫存驗證共用同一入口。
- 共用飛行或鏡頭修改後，啟動建置預覽，再執行 OUT=/tmp/flight-fit URL=http://127.0.0.1:3000 node tools/flight-fit.mjs。使用 390×844 視窗，依 src/raptors.json 遍歷三種猛禽。取示範園首段三格飛行的 13 個時點，從正前、側面和斜後方檢查近景蒙皮頂點投影界限。另核對側面中段畫寬至少四成，避免動物過小卻通過入鏡判斷。新鳥若改動航線、速度或體型需核對時點及構圖。輸出 report.json 與四姿影像。實際遊戲只需一次視角估算，逐頂點投影只在離線驗收執行。

## 0.1.58 · 猛禽頭頸與胸部的覆羽
- src/raptors.json 的 contour 是與原 55 骨 Avian 骨架共用的形態參數。length 為相對羽長（0.75–1.20），lift 為羽尖抬高倍率（0.55–1.35），shaft 控制中央深色條紋（0–0.85）。這些是美術參數。更改其中一種只重建該種三階。tools/raptor.py 共用表面變更才需要整批。
- 以相鄰身體截面的斜率插值頭、頸與胸肌，羽根與基底共用同一曲面。每片沿身體長軸分段套用相鄰關節權重。沿用 vane 圖集右側的羽軸紋理及身體材質，保留眼窩和收翼空間。近景 274 片，每片 12 個三角面。中景 69 片，每片 8 個三角面。遠景只保留主體色帶與曲線。
- python3 tools/factory.py --plan 檢查增量，MANTLE_REPORT=/tmp/plumage.json python3 tools/factory.py --family aviary 執行。test/mantle.py 以 UV (0.75,0.11) 識別羽根中心，從貼圖左半選取基底三角面。檢查十個姿勢的最近表面距離小於翼展 0.8%。只用 UV 識別採樣點，不會改寫材質。距離無正負號，不能獨立證明沒有穿插。增減羽片或更換圖集要同步核對映射與預期數量。
- python3 test/factory.py 驗證無效形態資料和雜湊範圍。建置後設定 URL 為本機預覽網址，OUT 為輸出目錄。ONLY=kite,sea-eagle,haast node tools/lens.mjs 檢查三種近景和景深，node tools/remiges.mjs 核對收翼、起飛、振翅、滑翔和落地。

### 0.1.59 四足家族
tools/river.py 依截面站點與環角展開軀幹和上下顎，腹側留縫，末端依周長減少重複。四肢、骨板與帆仍為投影。眼、牙、口腔與鼻孔取 tools/hide.py 同一色圖、法線與 ORM 的平滑小區域。新頭型需同步核對 test/tetrapod.py 的吻背取樣區，不能把無樣本視為通過。python3 tools/factory.py --family river 同批匯出兩種三級模型。

### 0.1.63 · 近景骨架投影
src/groundShadow.ts 使用三類骨架的關節名稱及體長比例。新增骨架時須核對各段起點、終點、兩端延伸比例、半寬與遮蔽強度，特別是翼尖、足爪、吻部和尾末。沿用各個體的 contact 網格、材質與銷毀流程，近景以外保留原單面片。SHADOW=1 OUT=/tmp/check URL=http://127.0.0.1:3000 node tools/portraits.mjs 批次核對八種骨架、貼圖、平面高度和索引數。加 SOAR=1 檢查三種猛禽的短飛姿勢。此模式使用平衡畫質與俯視鏡位。

### 0.1.64 · 量測追蹤構圖
建立輸出目錄，執行 URL=http://127.0.0.1:3000 OUT=/tmp/roster node tools/roster.mjs。橫向八景園會寫出 bounds.json，各個體一張代表圖（同種重複個體只拍首隻）。取骨架變形後的模型頂點，以當幀觀察及投影矩陣換算正規化座標，l、r、b、t 超出 ±1 表示有頂點出框。width、height 是螢幕寬高占比，不含遮擋或 UI 判斷，仍須看圖。新增猛禽另用 OUT=/tmp/flight WIDE=1 node tools/flight-fit.mjs 驗證橫向展翼，拿掉 WIDE 可查直向。

### 0.1.66 · 鮭科接入與帆形背鰭
同骨架新物種的製作資料集中在 src/salmonids.json，生活史與棲地在 src/school.ts。Name 直接取自 JSON，Record<Name, Entry> 要求每個物種提供成長、食性與提示、岸邊植物、土壤、孵化時間、福利空間、草葉和三組遺傳配色。型別檢查可抓漏欄。markings、pigment、配對測試與 cohorts 由家族辨識，不再逐個添加 switch 標籤。沿用 catalog 的動物引進、示範池與 GLB 載入。僅生活史調整不重建模型。既有 ID 不改名。新骨架、特殊解剖或運動仍要獨立製作和驗收。

北極茴魚的 sail 區塊供具帆形背鰭的形態使用。front、base、sweep 為未縮放魚體上的起點、基底長和後掠距離，rays 為鰭條數。tools/dorsal.py 依截面生成鰭膜、扇形鰭條與點紋。沿背線插值軀幹權重，沒有獨立收帆動作。tools/salmon_skin.py 生成體側金帶、細紋和前軀斑點。形態與色彩為代表個體的原創設計，不是測量值。只改 dorsal.py 時僅採用 sail 的魚體失效。

1. python3 tools/factory.py --plan，確認受影響物種。python3 tools/factory.py --family school 在暫存區匯出，若更動錦鯉共用程式則跑無過濾的 python3 tools/factory.py。
2. python3 test/factory.py 驗證依賴與範圍，npm test 與 npm run build 核對資料、舊檔及跨物種玩法。此批重建四種共 12 GLB，實際只增加北極茴魚三級。下次只改 sail.rays 時測得只需重建 grayling。
3. 設 URL 為本機建置網址，node tools/shoal.mjs 批次從存檔選單查看鮭科。FISH=北極茴魚 YOUNG=1 node tools/play.mjs 走空地建園。ONLY=grayling OUT=/tmp/swim66 node tools/swim-cycle.mjs 逐 tick 取樣 0–105，每秒十格，移除 ONLY 可跑全鮭科。這是固定模擬時間重播，速度不代表裝置幀率。FISH=北極茴魚 TRACK=1 DURATION=10000 node tools/measure.mjs 另測實時顯示。每次加種仍需核對來源、近景、動作及品質缺口。

### 0.1.67 · 依園區載入
- 新物種仍須提供三個檔案。啟動前解碼有效自動存檔，只要求現有物種的 asset-far.glb。初始載入最多四路。入園後同一模型鍵只保留一份，鏡頭接近時才要求 asset-mid.glb、asset.glb。物種鍵不可用 -mid、-far 作結尾。模型檔名與既有製作快取不變。
- src/rigPool.ts 管理載入、等待、失敗時間與 Babylon AssetContainer。撤除最後一隻或切園，先釋放個體再釋放已不用的模板。舊隊列移除，已送出的下載不強制中斷，完成時再判定有無需求。只要物種仍在園內，已取得的細節層保留供切換。這不是固定記憶體上限。首次必要模型失敗可用啟動畫面重載，遊戲中失敗可點選重試或於再次需要且經過 15 秒後自動要求。
- URL 設為靜態建置網址，OUT=/tmp/traffic.json node tools/rig-traffic.mjs 檢查冷啟動。node tools/rig-switch.mjs 驗證重試、換園、延遲、空園及同 ID 重載。node tools/stream.mjs 驗證中景失敗仍有骨架。HTTP 404 用於確認應用層錯誤，網路中斷可能先由 Babylon 自行補送。等待中不製作替代模型。離線重播工具使用 v.reset 後須等對應 actor 和貼圖就緒才能擷取畫面。

### 0.1.67 · 馬科動作匯入
1. node tools/equid.mjs 將 CC0 資料組裝為 generated/equid.glb。tools/rig-library.mjs 與鳥類共用，要求節點與 skin 關節清單相同，按骨數檢查通道覆蓋，合併 Meshopt 緩衝、accessor 和動畫。來源見 ASSET_CREDITS。
2. blender -b -t 2 --python-exit-code 1 -P tools/equid.py 產生 generated/equid.blend 與 [原始動作診斷](equid-0167.json)。Blender 4.3.2、面向 -Y、Z 向上。動作鍵在 30 fps 有整數終點，24 fps 的 walk 終點在第 22.4 格，若四捨五入會漏掉最後部分。此處保持原時長。
3. stance 用各蹄末端最低點上方 35 mm 以內作接地候選。相鄰候選的後向位移中位數乘間隔數估算每循環前進距離。Residual 是扣除該常速後的水平位移，含抬蹄過渡。seamMm 是四個末端各自首尾位置差的最大值。首尾可能相隔一個正常步進，不能直接判定畫面跳動。最終必須以實際蹄底、重心、坡面和步頻驗證。
4. 待製作代表馬科體型、鬃尾、PBR 和足部鎖定，先做行走與低頭接觸，核對轉身的局部朝向。此資料夾沒有遊戲註冊，避開了全庫預載。不得把動作庫算成可玩物種。

### 0.1.68 · 馬科首件接入
- Python 需 NumPy、SciPy、Pillow，工具沿用 Blender 4.3.2 和鎖定的 meshoptimizer。執行 `python3 tools/factory.py --family equid`。先組裝共用動作和骨架，產生可平鋪短毛圖集，再用截面生成及融合軀幹四肢。按輪廓分三級簡化後，以射線將眼周和鼻孔附著到該級頭部，加入鬃尾及短毛 PBR，遠景沿用頂點色。
- 行走每循環 1.296 公尺，依原步長 1.4396 公尺乘 0.9。共用 249 幀時間軸，第 2 段保留小跑，目前陸地行走只取第 1 段。動作由模擬時鐘或位移取樣。近、中景修正落蹄，近景用八段陰影、眼瞼及個體毛色。進食、飲水用不同幅度的低頭。
- 馬科骨架、動作、短毛生成、LOD 和匯出已可重跑。體型和姿勢仍以第一種驗證，未證明可直接套用到其他奇蹄類。增加下一個物種前先驗收肩頸、負重、低頭接觸。保留物種專屬輪廓、耳與鬃尾，不以換色擴編。
- `python3 test/factory.py` 包含馬科貼圖單獨失效、動作解碼相依變更和全批重建。每次工廠晉升前檢查全部 30 GLB。馬科另查 56 骨、蹄端、時間窗、尺寸和腹側誤綁腿骨。`ONLY=takhi OUT=/tmp/steppe node tools/swim-cycle.mjs` 重播試養園前 106 步。`LAND=普氏野馬 TRACK=1 DURATION=12000 node tools/measure.mjs` 短跑，URL 指向本機靜態站。
- `node tools/batch-index.mjs` 從遊戲目錄實際建立每個示範園，逐筆比對玩家入口、三段資產、工廠輸入清單、驗收清單與檔案 SHA-256。漏接、重複分配、殘留檔案紀錄或內容不同時中止。[本版批次盤點](batch-0168.json)只代表可引進及輸出一致，不提高美術等級。

### 0.1.69 · 同園巡覽與近景資源驗收
1. 建置後啟動本機靜態伺服器。建立空白截圖目錄，執行 `URL=http://127.0.0.1:3000 OUT=/tmp/tour.json SHOTS=/tmp/tour node tools/rig-tour.mjs`。SHOTS 可省略。工具從存檔按鈕切到八景園，暫停時間，以遊戲的特寫鏡頭巡覽八個物種、回全園、重看第一種、再回全園。每站檢查九隻動物、目標 LOD、場景就緒及錯誤，離開時比對完整模擬狀態。原始圖可併為一張檢查表，集中標記各物種缺口。
2. 比較舊版時用 BASE_DIR 指定已解壓的靜態包目錄，Playwright 透過該目錄提供所有檔案。BASELINE=1 僅用於尚無回收策略的舊版，不執行新版本專用的回全園數量上限。兩版均在全園以 Chromium 垃圾回收後的 Runtime.getHeapUsage 記錄可達資料量。此數據不包含完整驅動及 GPU 成本。
3. 遠景常駐，活躍實例、備援及鏡頭正在預取的檔案不回收。按閒置時間保留最近兩個近景和兩個中景，給成對追蹤和切回使用。只在替換實例與清理移除個體後回收舊容器，禁止用物種總數直接限制可見模型。超過保留數再重訪時有重新讀取和解碼的成本。換園及失敗降級另跑 node tools/rig-switch.mjs。

### 0.1.70 · 鮭科頭部、猛禽覆羽與動作抽樣
- 新增鮭科時以身長 0.789 公尺的標準座標設定 cranium。eye、height 與 radius 是眼球中心軸向座標、高度及半徑，gill、sweep、tilt 控制鰓蓋的後緣、弧深和傾斜，gape 是口裂後端，breadth、brow、rise 分別調整頰寬、吻部深度和高度，iris 是線性 RGB。口裂後端須在眼後。幾何及圖集依同組參數產生，攝影焦點按眼位和體長推算。先跑 python3 tools/factory.py --plan，再用 --family school 製作。變更單種參數只重建該種。更動共用魚身程式時，錦鯉也須經檢查。
- 工廠先拒絕不完整、型別或數值越界的頭部。對輸出檢查兩眼中心、頭骨權重及下顎樞軸。test/skin.mjs 用故意錯配的眼位和口裂驗證九個 GLB 均能被攔截。使用 test/factory.py 檢查失效範圍。
- KEYFRAMES=1 OUT=/tmp/pond node tools/swim-cycle.mjs 依初次取食事件選擇接近、咬餌、離開的關鍵步，逐步跑完 106 步，另存每個畫面對應的動作與倒數。適合批次篩查外觀，不據此判定連續性或幀率。省略 KEYFRAMES 可保留全部固定步。
- 猛禽沿用每側十枚初級飛羽，在次級飛羽上方調整覆羽軸向、內外羽瓣和羽枝紋理。工廠 test/mantle.py 驗證九個 GLB 在十個時間點的輪廓、羽根和收展，展翼另測翼尖空隙。URL 指向靜態建置，node tools/wings.mjs 在 844×390 的觸控頁面依序進入三座猛禽園，擷取測量當幀。UI=1 可保留完整介面，NO_SHOTS=1 則僅驗證動作。

### 0.1.71 · 按解剖與動作共用修正
- python3 tools/factory.py --family aviary 以 tools/perch.py 在 Flight 54–124 幀間漸入及解除跗蹠、足與趾旋轉，保留來源髖與飛行高度。test/mantle.py 回讀三段 GLB，80、96 幀以髖至尾根距離為尺度檢查左右足後收及趾端朝下。換骨架或動作剪輯先核對骨名、軸與時段。
- 魚類共用 src/surfaceFeed.ts，一個可更新網格包含 12 粒餌，局部 -X 朝前。依體長和個體大小縮放，沿用原本 35 tick 交易。ALL_PONDS=1 KEYFRAMES=1 OUT=/tmp/pond node tools/swim-cycle.mjs 含錦鯉。OUT=/tmp/contact node tools/swim.mjs 檢查變形後吻端、實際餌粒與攝食動作。以上瀏覽器腳本設 URL=http://127.0.0.1:3000。

### 0.1.72 · 親代回應
- 家譜由 src/family.ts 的 caregiver 判斷。普氏野馬、灣鱷由雌性親代照看，猛禽可由雙親照看。這是遊戲規則，史前動物的行為有推測成分。其他家族新增時需先確認親代照護依據及頭頸骨架。幼年結束後退出照看，保留血緣。
- 動作沿用現有頭骨和共用注視，依年齡、相對方向及接觸時間分配俯仰。沒有新增 clip。用 node tools/parent-care.mjs 重播五種實際繁育模擬，點選家譜和親子同框。ONLY=普氏野馬 可限縮檢查，OUT 指定畫面資料夾。

### 0.1.73 · 接入遊客觀察
共用 src/observation.ts 的 subject 選擇遊客關注的動物。新增家族沿用視線、個體 ID 和活動分類。雙方在完成觀景時都可見才能記下共同互動。新動作若需專屬顯示，更新活動白名單和存讀測試。tools/observations.mjs 驗證存讀及觸控同框。

## 0.1.74 · 馬科輪廓與地表掃描
沿用 56 骨和原有動作。tools/steppe.py 在原曲面加入肩胛、股部、頰部輪廓，毛流分軀幹與鬃毛處理，按細節層級生成尾毛。執行 python3 tools/factory.py --family equid 只更新 takhi 三檔，次跑沒有差異。近、中、遠三角面分別由 45936、19212、8124 變成 48952、20356、8436。近模增 112060 bytes。其他 27 個 GLB 未動。用 node tools/coat-budget.mjs 檢查各層變體。

五組地表掃描中選用 Leafy Grass。保留道路、光照 UV 與原材質取樣數，草皮重複間距 2.08 m。兩圖合計 2661443 bytes，平衡及輕量只請求基色，比原檔多 318810 bytes。test/skin.mjs 固定檔案 SHA256。URL 指向本地預覽後以 node tools/paving.mjs 檢查多次切換後的兩張法線名稱、數量和釋放。重拍對照可用 ONLY=takhi,kite,sail OUT=/tmp/portraits node tools/portraits.mjs。

## 0.1.75 · 猛禽岸邊動作的批次驗收
三種猛禽沿用同一套軀幹與喙骨。src/peck.ts 讓叼魚和飲水共用上喙定位，按翼展、喙長、頭骨比例和實際成長尺度求站位。src/view.ts 取岸邊三個實際網格水位，沿飲水方向內插。以胸椎為支點求喙尖與彎鉤接觸水面的俯角，限制修正幅度，保持腳掌支撐。沿用原有啄食動畫與三段 LOD，無須為六組另烘片段。

- 設 URL 為本機建置網址，OUT 為輸出目錄，執行 node tools/raptor-sip.mjs。依 catalog 篩選飛行類，成年與幼鳥分開取樣，用實際 GLB 變形頂點與池面三角形量測，避免以定位公式本身驗證。新增不同骨架的飛行家族時應另定喙部及趾爪篩選條件。再用 node tools/talon.mjs 查叼魚回歸。
- node tools/sideview.mjs 使用正常的觸控選單開啟特寫，暫停後只由外部推進世界時間。可用 ONLY=takhi,sail,kite,rainbow 選樣本。保留手動橫向旋轉，檢查退出全身。tools/swim-cycle.mjs 的固定拍攝方向仍可供對照，不能由該鏡位推論玩家鏡頭。

## 0.1.76 · 共用水岸量測和環境比較
- tools/surface-probe.mjs 將實際世界座標三角形按 1 m 方格索引。跨格三角形在兩邊都登記，保留共邊查詢的原順序。由 Playwright 測試頁載入，遊戲端不載入。猛禽和異齒龍共用同一套重心座標量測。
- URL 指向本機預覽，OUT 指向新的輸出目錄。MEASURE=1 node tools/raptor-sip.mjs 和 MEASURE=1 node tools/shore-contact.mjs 保留實際渲染、蒙皮、取樣與斷言，省略 JPEG 編碼及存檔。取消 MEASURE 即可保留原圖。異齒龍預設四方向，ONE=1 只跑一方向三種高差。
- OUT 指向新的輸出目錄，執行 node tools/horizon.mjs 比較晴天、暮色、暮雨、日雨及恢復，固定第一座觀景臺並俯仰到相同角度。node tools/tide.mjs 比較水岸和水面反射，SHORE=1 node tools/scope.mjs 用觸控進入三座魚池觀景臺。雲量只在建立場景時產生，切換天候沿用同一份資料重繪天空貼圖。動物和水面用預濾光照，不逐幀捕捉雲層。

## 0.1.77 · 魚類背鰭
以 python3 tools/factory.py 為增量入口。共用 tools/koi.py 改動會重建錦鯉及三種鮭科，專屬 tools/dorsal.py 只影響北極茴魚。近中遠距離沿用相同 7 個背鰭支點，按鰭基長度分布，局部軸沿鰭高。鰭膜與近景鰭條套用同一組權重，根部接軀幹，上方由鄰近支點控制，每點最多四骨。物種成長量在 src/school.ts 或 src/growth.ts 設定，取樣後依年齡重設絕對長度。

升版前 tools/lint.mjs 檢查骨名和旋轉通道。工廠只對受影響的魚執行 test/dorsal.py，以 Blender 回讀暫存 GLB，檢查蒙皮、兩段動作各五個時刻的變形高度、循環端點及三層偏差。全魚複驗可用 blender -b -t 2 --python-exit-code 1 -P test/dorsal.py。啟動 3000 埠預覽後，OUT=/tmp/fins node tools/fin-review.mjs 取得成幼魚側視，URL=http://127.0.0.1:3000 node tools/rig-swap.mjs 檢查暫停切換。測試機位固定，玩家鏡頭另以 ONLY=rainbow node tools/sideview.mjs 檢查。

## 0.1.78 · 新水生物種的取食回歸
node tools/channel-batch.mjs 自動選取 catalog 的水生物種。輸出各物種的配置總數、出現健康損失的組數及對應位元遮罩，最低位是第一格。合作讓位只適用同高、無岔路、具有兩端的水道。若新物種需要不同體長占格或能上下交錯，須另核對這項假設。URL 指向本機預覽，OUT 指向圖片目錄，node tools/channel.mjs 以錦鯉檢查巡查和選址的觸控操作。此測試不取代新物種的造型、動作及真機驗收。

## 0.1.79 · 園外樹冠
src/conifer.ts 的 stand 使用世界座標和林層分配外圍樹種，spray 使用獨立亂數產生一張 512² 透明針葉貼圖。whorls 依十個高度帶配置 56 枝，近遠共用分枝起訖，樹幹沿用 bole。src/view.ts 將兩種樹各分近遠兩個網格，以實例共用材質和陰影，22 m 切換。第一個針葉樹位直接放置來源模型。玩家種植的林木仍是原闊葉樹。外圈樹位、地面遮蔽、鏡頭剔除和場景重繪要一起核對。
- tools/forest.mjs 設定 URL 及 OUT 檔名前綴。以灣鱷示範園 tick 100、半徑 6 m、俯仰參數 1.31 檢查四個方位及全園。SHORT=1 每角暖機四幀、取樣四幀。同步讀回會阻塞，不當作實際遊玩 FPS。
- tools/sightline.mjs 設定 OUT 資料夾與 IDS=0,1,3 檢查全園、錦鯉、黑鳶和兩組樹冠。tools/horizon.mjs 對照四組天候與還原。tools/scope.mjs 從營運進入八座觀景臺，需可用 Chromium。

### 0.1.80 親子批次驗收
node tools/nursery-audit.mjs 比較五種三種子至幼年結束的接觸與健康。建置並供應 dist 後執行 ONLY=白腹海鵰 SEED=2917 HISTORY=1 OUT=/tmp/kin80 node tools/parent-care.mjs，驗證家譜、同框、重載和連續十步注視。新猛禽沿用 spine_3 與 head 的分段轉向，須另外實看頭頸朝向。

### 0.1.81 猛禽成對取景
1. 在專案根目錄執行 MANTLE_REPORT=$PWD/docs/mantle-0181.json python3 tools/factory.py --family aviary。後續批次請換報告檔名。以 node tools/batch-index.mjs 核對名冊與實際輸出，再建置與供應 dist。
2. URL=http://127.0.0.1:3000 WING_PAIR=1 OUT=/tmp/wing-review node tools/portraits.mjs。在同一個瀏覽器依名冊擷取所有飛行物種，或用 ONLY=kite,haast 縮小範圍。不與 SHADOW、PATTERNS 或 SOAR 混用。
3. 核對預覽 GLB 與 public 相同、近距離 PBR 貼圖與收翅權重。透過遊戲 tick 找出滑翔動作第 96 幀附近的世界狀態，找不到或模型未展開時停止。依 wings.json 記錄逐種目視兩種姿勢。這組比較只涵蓋兩個時點，動態仍依 tools/wings.mjs 及近景序列驗收。

### 0.1.82 猛禽育幼取食
三種猛禽共用現有啄食骨架、魚餌及食臺。留魚位於 traySlot(19)，存量包含留魚，獨立魚模型只在首次留食時初始化，取食後隱藏。後續物種若不同食性或育幼方式，先核實適用性。node tools/nursery-audit.mjs 逐步記錄健康最低值、親子接觸及幼鳥取食成功次數。建置、在 3000 供應 dist 後執行 OUT=/tmp/share82 node tools/share.mjs 驗證家譜入口、倒數、取用、重載及啄食。

### 0.1.83 軀幹成長形變
src/allometry.ts 使用 GLB 綁定姿勢的公尺座標，+X 朝吻端、+Y 朝上。物種曲線回傳高度和半寬倍率，連同鱗甲、帆膜等附屬面一起調整。法線用局部變換的逆轉置更新，保留原有 UV 接縫與平滑處理。顏色仍由 markings 管理。每個基底 Geometry 快取兩組 Float32 XYZ，僅在幼體需要該 LOD 時建立。每隻幼體有獨立 Babylon MorphTargetManager，成年或卸載時釋放。已有形變的猛禽不能直接套用。
- 新增同座標族群前先量測腹線、軀幹、眼口及足部，排除接觸區。test/skin.mjs 驗證實際三段 GLB、法線、同場共享和釋放。不能用成長曲線替代物種建模。
- 在 3000 供應 dist，URL=http://127.0.0.1:3000 OUT=/tmp/growth ONLY=river,sail,takhi node tools/growth.mjs 讀三階形變、體色及貼圖並擷取三個年齡。URL=http://127.0.0.1:3000 GROWTH=1 SPECIES=異齒龍 node tools/nursery.mjs 走正常觸控入口。

### 0.1.84 魚類共用育成曲線
tools/koi.py 的軸向單位是 789 mm，鮭科以 length 換回綁定座標。src/allometry.ts 的 fry 依序指定比例、腹深縮減、半寬縮減與肩部過渡位置。吻端、尾扇和背鰭鉸鏈高度維持原位。沿用原骨架與三階模型，不需另匯出幼體。新增鮭科會由型別檢查要求登記形狀，仍要核對顱部與鰭根位置。
- 在 dist 服務可用後 export URL=http://127.0.0.1:3000，再執行 OUT=/tmp/ages ONLY=koi,rainbow,char,grayling node tools/growth.mjs。
- YOUNG=1 OUT=/tmp/bites node tools/swim.mjs 讀取骨架及形變後頂點，核對游動與攝食。省略 YOUNG 仍測成體。
- mkdir -p /tmp/shoal 後執行 YOUNG=1 OUT=/tmp/shoal node tools/shoal.mjs，跨四個示範池點選追蹤。先驗近景材質，再查三尾獨立形變與恢復游動。截圖的遠近角度由測試固定。

### 0.1.85 水生接入驗收
在 dist 供應於 3000 時執行 node tools/school-touch.mjs。讀取 salmonids.json 和錦鯉，從各示範池實際進入三尾同框，確認觸控目標和單尾切回。新的同類示範池須保留可達水域與足夠同種個體。編號置於 DOM，不改 GLB、貼圖與骨架。

### 0.1.86 跨骨架水面接觸
- 四足用下顎定位，馬用實際 GLB 的頭部局部綁定點，鳥取喙尖與彎鉤最低點，魚用取食時經骨架調整的嘴部。新增物種時核對 GLB 匯出比例及朝向。不可把 Blender 匯出前尺寸直接當成 GLB 座標。
- 水格建置保留扭曲後的頂點與三角索引，waterSheet 依 Babylon 12×12 地面拓撲查詢高度。變更水格細分或索引順序時同步調整。每個近距離角色第一次接觸才建立一個 8×8 格網，沿用材質，角色卸載時釋放。共邊取樣可跨同高水格。
- 3000 埠供應 dist。OUT=/tmp/water node tools/water-contact.mjs 實際載入所有物種，以獨立三角面探針比較波紋與最終池面。可用 ONLY 指定資產。每種擷取四個時間點，另保留接觸期間的數值。DRINK=1 OUT=/tmp/sip node tools/repose-touch.mjs 以哈斯特鷹實際進入飲水、匯入局面、追蹤、特寫、存檔再讀、繼續及返回全園。

### 0.1.87 馬鬃與覆羽
- 馬科共用 crest 頸線與 mane 毛束高度，分離底層鬃脊和護毛。src/allometry.ts 依匯出倍率 0.9 縮短馬駒鬃毛，避開耳根與吻端。每個 LOD 都要檢查峰值和成年還原。
- 猛禽沿用 Vane 圖集，覆羽用物種的 fringe、相位和羽軸距離分配羽緣色。收翼遮住最末排，外露的次末排也需保留漸層。GLB 的 V 方向與 Blender 相反。右半張靠近 V=0 的羽端支援幼羽斑紋，UV (0.006,0.988) 用於眼、喙、趾等中性色，遺傳與育成皆不得覆蓋。三階皆保留 UV，即使遠距不載入圖片。tools/skin-check.mjs 在批次晉升前檢查 UV，test/skin.mjs 另外實載九份猛禽 GLB 驗證換色。
- MANTLE_REPORT=/tmp/mantle.json python3 tools/factory.py 依相依關係增量重建。以 3000 供應 dist 並 export URL=http://127.0.0.1:3000。WING_PAIR=1 OUT=/tmp/wing node tools/portraits.mjs 核對收翼及滑翔。ONLY=takhi,kite,sea-eagle,haast OUT=/tmp/age node tools/growth.mjs 核對三齡與三級模型，近景取景依物種長度和年齡調整。

### 0.1.88 同伴回望
- 依 src/encounters.ts 的接觸雙方和 since 計時。src/attention.ts 的 peerGaze 依移動域與停棲狀態分配角度。新資產需有 head，猛禽的 spine_3 與 head 分攤轉動，沿用親子專屬回望。骨架軸向須在正面、側面、背向分別實看。
- 以 3000 供應 dist，OUT=/tmp/greetings ONLY=kite,koi,takhi,sail node tools/greetings.mjs。測試以 demo + tick 找出一段至少 1.2 秒的互動，回放五個模擬時點。預設異齒龍在前 5000 tick 僅找到至多十 tick 的接觸，取樣另用 seed 4。每隻主角從清單檢查近景後進雙隻同框。雙隻時記錄自動景別，遠距不可當作近景。工具僅用於畫面檢查，未修改遊戲種子。

### 0.1.89 觀景驗收
新物種沿用 subject 的興趣、已看過物種與同時可見條件。互動紀錄僅保存時間、個體 ID 和活動，無模型引用。以 tools/observations.mjs 檢查單次與雙隻目擊及重載，以 tools/scope.mjs 核對既有觀景臺視角與換臺。

### 0.1.90 食臺通道檢查
- OUT=/tmp/clearance.json node tools/clearance.mjs 以各示範園 4000 tick 掃描移動軸向的投影範圍。這是找取樣點的近似，未套用轉身，非實際穿插次數。新家族需確認前後長度、食臺距離、移動域及翼展，不自動套用長尾轉身。
- 提供 dist 於 3000，OUT=/tmp/paths node tools/passing.mjs 由模擬狀態重播灣鱷與異齒龍。每幀從蒙皮後的頂點算世界座標，兩隻在相同 5 cm 水平格內的高度範圍相交時計一欄。LOD、視角與採樣時刻影響結果，須同時看畫面，細小穿插可能漏判。OUT=/tmp/inspect node tools/clearance-touch.mjs 由動物清單觸控切換至近景同框。
- src/trayClearance.ts 僅接入 river、sail。以同伴在後方一格的進度和成長比例調整轉角。空側須同高、可站立、未被別人佔用。進食保留原姿勢。轉身只影響表現，不得改變權威格位、配給或存檔。

### 0.1.91 四種魚的鰓蓋
- tools/koi.py 同時供錦鯉及鮭科使用，改共用來源要跑 python3 tools/factory.py。沿用鰓蓋後緣弧及魚頭站位，於 head 下新增左右 operculum，命名為 operculum1、operculum-1。開口與展鰓相差約四分之一週期，攝食時縮小展幅。骨架 18 → 20，五段動作、背鰭、顎關節和圖集不變。無新增網格或每幀 JS 計算。
- tools/lint.mjs 核對兩側旋轉軌。tools/skin-check.mjs 依 glTF 負 Z 對應 Blender 正 Y 檢查左右方向、眼眶界線與有效權重。test/dorsal.py 對每個 LOD 重新匯入，取權重大於 0.55 的兩組頂點，量測兩側形變後中心間距，核對下顎先達峰值、鰓蓋後開及收合。驗的是既定動畫設計，沒有推定生物實測頻率。
- 以 3000 供應 dist，OUT=/tmp/gills node tools/gills.mjs 從各示範園第一尾休息期間取五個時間點。URL=http://127.0.0.1:3000 node tools/rig-swap.mjs 核對 LOD 切換。換魚頭比例或接入新魚時重查鰓蓋前緣與眼眶，檢查成魚與幼魚的外觀及動作。

### 0.1.92 展區地面日照
- src/view.ts 在合批前由近景樹的每片枝葉保留三個角點。模型建好後不讀回 GPU。src/sunprint.ts 將貼圖透明度依實例朝向與實際日照投到同一遮罩。固定梁柱、圍欄沿用 box 尺寸，兩個太陽方向都朝 +X、+Z，改光源象限前需調整凸包。
- 只在重建、時段、天候或切換陰影模式時合成到 src/understory.ts 既有 UV2 貼圖。共用一張 512² 的畫布，未加地表材質取樣。新增物種不需另烘場景。動物自身投影仍依原有骨架處理。
- 以 3000 提供 dist。URL=http://127.0.0.1:3000 OUT=/tmp/sun node tools/sunlight.mjs 跑八景園，BASE=1 可測沒有本功能的舊版。SUNLIGHT=1 OUT=/tmp/deck node tools/scope.mjs 從第八座觀景臺檢查動物可讀性。

### 0.1.93 猛禽趾爪與接地
- src/raptors.json 的 shank 使用三個線性 RGB 分量，hook 控制爪弧，talon 控制趾展與長度。美術參數不代表實測生物尺寸。tools/raptor.py 以足墊為原點先產生趾節和角質鉤爪，再分配 Foot 與 Toes 權重。內趾單獨限制展幅，避免身軀寬度或骨權重切換再次縮放末節。
- python3 tools/factory.py --family aviary。test/mantle.py 自動回讀每種三個 LOD，從變形後蒙皮檢查第 0、35 幀左右腳未越過中線、足底高度與四個分開的著地趾尖。僅適用此四趾骨架與站姿。midline 為兩幀中最接近中線的足部頂點距離，單位為世界座標。舊版哈斯特鷹第 0 幀左足可重現越界。
- python3 test/factory.py 驗證比例及色彩錯誤、修改單隻鉤爪時只重建對應物種。以 URL=http://127.0.0.1:3000 OUT=/tmp/talon node tools/talon.mjs 核對三種成幼鳥啄食，BASELINE=1 僅取舊版第 17 個 tick。

### 0.1.94 食臺餌魚
- src/bait.ts 以 512×256 畫布生成側面貼圖，左右共用鰓蓋、鱗片、眼睛與側線，鰭條另取下緣區域。十個橫切面與三組鰭扇組成一份，共 239 三角面。這是餵食道具，未新增物種。
- src/provisions.ts 的 traySlot 決定每份位置、朝向與長寬，盤上二十份仍使用同一網格及連續索引。叼取、咬取、親鳥留食沿用同一模型和起始變換。新增取食動作須保持盤位並沿最短角轉向。魚飼料和乾草使用原本的無貼圖材質。
- npm test 用 Babylon NullEngine 逐頂點比較全部盤位的起始變換。另用 tools/rations.mjs、MEALS_ONLY=1 的 tools/bite.mjs 和 tools/talon.mjs 檢查場景。未設 MEALS_ONLY 時保留原有飲水測試。

### 0.1.95 共用四足取食
- src/feeding.ts 的 biteStance 使用 river 與 sail 共用的頸關節站位、吻部長度和頭部成長比例。先算可轉頭的範圍，剩餘距離由身體移動。第 8 至 26 tick 站穩，餌魚在第 8.75 tick 前維持原位與朝向。src/plant.ts 沿用雙節肢 IK，對角腳輪流移動，依腳踝相對臺緣位置調整落足高度。
- OUT=/tmp/meal.json node tools/meal-contact.mjs 以 Babylon NullEngine 回讀六個 GLB 的骨架及蒙皮。在第 8 tick 檢查 2 種 × 3 LOD × 3 成長比例 × 4 個進入方向 × 20 盤位。另取單一方向及盤位掃過全動作。檢查以吻部頂點及餌魚中心為基準，不驗逐齒碰撞或幼體體表形變。
- URL=http://127.0.0.1:3000 MEALS_ONLY=1 OUT=/tmp/meal node tools/bite.mjs 重播示範園的每一個取食 tick。另設 YOUNG=1 使用幼體。若換四足骨架，須重新量頸部及吻端站位，不可將轉角直接套至其他家族。

## 0.1.96 · 共用恢復反應
src/recovery.ts 依既有活動紀錄重建狀態，src/view.ts 在骨架取樣後疊加姿勢。魚用 head、waist、peduncle、caudal，鳥用 spine_3、head、tail_1，馬用 spine_6、head、雙耳，灣鱷與異齒龍用 head、mandible、tail3。新家族須先映射實際關節並核對轉軸。進食、飲水、休息、飛行等動作保留優先權。無須重匯 GLB。
以建置預覽網址設定 URL，另設 OUT 為輸出目錄。執行 RECOVERY=1 node tools/repose.mjs 批驗成年待機姿勢，ONLY 可指定逗號分隔的 asset。另執行 node tools/recovery-touch.mjs 驗證讀寫與觸控。姿勢樣本及限制見 QUALITY.md。

## 0.1.97 · 已能飛行的幼鳥
src/allometry.ts 的 profiles 用 Record 要求新增物種提供育成輪廓。猛禽沿用 tools/raptor.py 的 span / 3.5 還原座標，以 fledgling 校準胸骨下緣、胸寬。保留 GLB 的 Mantle 為索引 0，依其位移排除翼羽，再將 Juvenile 加入個體管理器。成年只移除 Juvenile，收翼繼續由動畫控制。三階表面按原始 geometry 快取，新引進的成年個體不建立額外目標。沒有重新匯出模型。
以 URL 指向建置預覽，各自指定 OUT 目錄。node tools/growth.mjs 驗證全部育成，ONLY=kite,sea-eagle,haast 可只跑猛禽。JUVENILE=1 node tools/wings.mjs 從含幼體示範園檢查飛行、鏡頭與著陸。省略 JUVENILE 保留原成鳥測試。

## 0.1.100 · 施工警戒
src/journal.ts 只在成功施工後記錄聲源格。src/startle.ts 在既有動畫取樣後，以聲源相對方位、個體、幼體權重及模擬時間計算瞬時姿勢。魚用 head、waist、peduncle、caudal、fan 做反向曲身。猛禽用 spine_3、head、tail_1，普氏野馬用 spine_6、head、雙耳、tail_1，灣鱷及異齒龍用 head、mandible、tail2、tail3。新家族要確認骨名、局部轉軸、形態與行為後再登錄。無須重製 GLB。
- node test/skin.mjs 實載全物種三階 LOD，確認動畫重採樣後警戒不累加，至少三個關節有反應且避開翼、腿、腳與趾骨。
- 設 URL 為建置預覽，各測試指定不同 OUT 目錄。ALERT=1 node tools/repose.mjs 以固定基底相位比較十種近景。SWIM_ALERT=1 node tools/repose.mjs 以幼魚實際遊戲時序檢查全身。node tools/startle-touch.mjs 操作地形、存讀、追蹤和活動紀錄。

## 0.1.101 · 鮭科繁殖外觀批次
沿用九份模型和原有貼圖。src/nuptial.ts 依繁育計畫建立親魚索引，按物種體長換算為 tools/koi.py 的截面座標。先混合遺傳色，再套用局部遮罩。markings 依親魚角色、年齡和遺傳型共享色彩緩衝，角色切換才重算，不隨展鰭更新頂點。北極茴魚沿現有七根 dorsal 關節遞增加長後緣，每次取樣使用絕對倍率。
新增同族魚時一併填 signals、核對遮罩及性別差異。npm test 以三階實載比對雙親和還原後的頂點色。建置後以 URL 指向本機服務執行 node tools/salmon-pair.mjs，輸出目錄由 OUT 指定。MOTION=1 只測北極茴魚連續姿態。驗收仍要查看實景和自然動作。

## 0.1.102 · 跨物種氣候反應
沿用 catalog 的移動域。飛行與陸地在相鄰同高林木的草地停留，兩棲優先使用避開食臺的水域，水生保留既有水下流程。新增特殊習性時核對 src/rain.ts 的通行與選位，以及 view.ts 的姿態分支。降雨和姿勢計時使用每秒十步的模擬時鐘。設定 URL 為建置服務，RAIN=1 OUT=/tmp/refuge node tools/repose.mjs 可批次取樣，RAIN=1 node tools/visitors.mjs 檢查雨具，node tools/rain-touch.mjs 驗收存讀與放晴。後兩者沿用既有 Chromium 環境。

## 0.1.104 · 猛禽起落的批次檢查
重用既有 55 骨與收翼形變。tools/landing.mjs 讀取每種三階 GLB，依翼展與綁定姿勢高度挑選兩腳頂點，以 Babylon NullEngine 逐腳核對 11 個動作時點。npm test 同時檢查一至四格航段的前進、接地、內部格界與動作時序。若換用其他骨架或來源動作，先核對雙足選點、原始影格和接觸區間，不能直接套用 50 與 126 的分界。

指定 URL 和已建立的 OUT 目錄。LANDING=1 node tools/wings.mjs 以遊戲跟拍量測實際變形後最低足點、模型中心距起落格中心的偏移、構圖和收翼。加 JUVENILE=1 PORTRAIT=1 檢查直向幼鳥。每種 19 個時點，含蹬地、跨格振翅、滑翔、觸地、收翼與食臺。預設示範路線改變時應重新辨識出發和落地格及時點。

## 四足移動坡面 · 0.1.105
同一骨架族沿用既有步態與 contactRig。軀幹取樣半距依體型設定，現有馬科 0.64 m，灣鱷、異齒龍 0.52 m，再乘成長比例。新家族先在平地找支撐骨點和觸地基準，再核對上坡、越頂、下坡。勿直接套用異種腳掌高度。無須為每級地勢重烘 GLB。啟動預覽後跑 OUT=/tmp/grade node tools/grade.mjs，URL 可指定預覽根網址，輸出 JPEG 與骨點 JSON。BASELINE=1 僅供舊版取樣，驗收須移除。量測以直線草坡為限。

## 0.1.106 · 共用覓食與飲水驗收
新物種在 catalog 登錄後，非水生雙成體可用 node tools/feeding-lanes.mjs 批次驗證。預設第 111 格可種樹、示範園已雇員工且有食水，每組 6,000 步。若新園布局不同，先調整相應測試的種樹點和資源入口。工具記下初次扣血時的需求、行為及各食臺庫存，發生同格衝突或健康下降時須查路線、庫存、照護排程。魚群、親代及幼體另走既有專項測試。通過不代表美術或物種正式驗收。

## 0.1.107 · 育成外觀與 UV 分區
- 新鮭科在 src/school.ts 的 parr 設定側斑個數、半寬、半高、濃度、縱向偏移與傾斜。半寬採斑距比例，半高和縱向偏移採原始 0.789 m 魚體座標。src/markings.ts 根據物種體長、鰓蓋及固定 seed 推算兩側圖樣。僅適用於同一基準魚形的分區，這些數值為美術設計。亞成體延用既有 44% 著色強度。
- src/atlas.ts 和 tools/skin-check.mjs 使用匯出後的 UV。馬科中性點為 (0.015, 0.03)，眼鼻之外的毛髮允許重複貼圖。魚類中性點為 (0.985, 0.5)，鰭、鬚、唇、眼睛不套用體側色，繁育期展色另計。猛禽保留原分區。遠距仍需 UV。現有馬科與魚形匯出規格要求中性與一般區各超過 300 頂點，重新拓撲須對照實際部位和 LOD 回看，不能以此數量判定美術合格。
- node tools/lint.mjs 檢查全部 GLB，node test/skin.mjs 驗證中性區、成長三階、遺傳三型、還原，以及故意破壞圖集的拒收。預覽時設 URL=http://127.0.0.1:3000，OUT=/tmp/age ONLY=takhi,koi,rainbow,char,grayling node tools/growth.mjs。實際入口另跑 SPECIES=普氏野馬 GROWTH=1 node tools/nursery.mjs 與 YOUNG=1 OUT=/tmp/age node tools/shoal.mjs。

### 0.1.108 · 在園區批次檢視
新增物種後正常引進，從營運開自然導覽。src/documentary.ts 只讀當前園區，同種多個體取首隻，先排不同主題。新復育物種若屬史前，記得核對 chapter 分類。既有不同體型的 trackingRadius 與 portrait 取景參數、頭部骨點及近景 LOD 都會被用到。空中抑制頭部推近。全園約 5.2 秒，每種約 13 秒，低幀率時會延長。

啟動建置版後執行 URL=http://127.0.0.1:3000 node tools/tour.mjs。八景園基準會輸出 /tmp/tour-{park,school,eye,flight,sail,bank}.jpg。抽樣核對視野與控制，其他個體、生命階段與連續動作仍依家族測試。素材未變時不必重建模型。

### 0.1.109 · 魚類鰭膜批次製作

- tools/koi.py 以尾、背、胸、腹等部位決定支撐紋間距。近景每個間距有五段，在曲面局部法線上製作褶皺。根部、邊緣與窄處限制起伏，頂點色沿同一曲面變化。中遠景保留外形與相同關節。這些間距為視覺參數，並非魚種鑑定用鰭條計數。
- 鮭科脂鰭以圓潤收束的橫截面建模並沿脊柱變形。北極茴魚展示鰭由 tools/dorsal.py 保留獨立輪廓、色斑和設定的支撐紋數量。
- python3 tools/factory.py --plan 預覽影響範圍。python3 tools/factory.py 會在替換前執行 test/dorsal.py，逐階重匯入，檢查七段背鰭、左右胸腹鰭的網格連通性及原有動作。只靠骨架名稱無法檢出游離細管。
- 建置預覽啟動後設定 URL，執行 COMPARE=1 OUT=/tmp/web node tools/fin-review.mjs，同一姿態取平衡與高畫質 PNG。另加 FULL=1 並改用不同 OUT 可觀察完整渲染路徑，記錄實際抗鋸齒狀態。兩路的背景快取與畫質設定亦有差異。未設 COMPARE 則沿用成幼魚四個動作取樣。模型版本間應取相同路徑、畫質、物種與模擬時點比較。

### 0.1.110 · 新猛禽的緩坡驗收
沿用既有短飛檢查時，另執行 OUT=/tmp/ridge110 node tools/ridge.mjs。腳本從 src/raptors.json 取得物種，使用各示範園的追蹤入口。第 83 格升一級後，三格直線應只起降一次。核對變形網格最低高度、坡頂淨空和近中距離陰影頂點。若新增物種採用不同示範園配置，需按實際路線設定測試地格。

### 0.1.111 · 動物與坡岸
草地高出相鄰池塘、圍欄或工作門一級時，外側 0.75 m 向下收坡。角色接地、投影、草根請取 src/terrain.ts 的 soil，避免只用地格中心。grade 仍指相鄰可行草坡，verge 只處理固定邊界，不授予穿欄或涉水能力。node tools/terrain-check.mjs 檢查網格朝向與取樣高度，操作案例見 QUALITY.md。

## 0.1.112 · 批次擴展與遊戲接入

以實際關節、步態與接觸面決定是否能共用骨架。以下 24 組按製作順序可交錯，規劃項不計入已製作。家族共用不代表每種已正式驗收。

|狀態|解剖母版或規劃|適配邊界|
|---|---|---|
|已有多種候選|單蹄馬科、脂鰭鮭形魚、鉤喙猛禽|蹄端支撐與鬃尾、鰭扇和尾叉、覆羽與抓握各自獨立|
|已有單種候選|鯉形魚、低伏鱷形、背帆合弓類|前兩種魚共用底層骨鏈，兩種四足也共用底層骨鏈，不重複計作獨立骨架|
|規劃中的陸生哺乳類|趾行貓科、長吻犬科、蹠行熊科、偶蹄牛科、長肢鹿科、長鼻象類、攀爬靈長類|肩胛滑動、跗節與足掌、角座、象鼻分節與抓握需分開驗證|
|規劃中的史前陸空類|雙足獸腳、長頸蜥腳、角龍、鴨嘴龍、甲龍、劍龍、膜翼翼龍|雙足平衡、長頸、頭盾、切換步態、尾錘、背板、翼膜分別驗證|
|規劃中的水域類|長頸四鰭海爬、尾推滄龍、魚龍、鯊形魚|四鰭相位、尾鰭方向、軀幹側擺與鰓部活動|

### 馬科第二批
1. src/equids.json v1 保存物種存檔名、拉丁名、資產鍵和移動資料。src/equids.ts 統一照護、食臺、牧地、妊娠、成長、色型與地表。舊檔仍使用中文物種鍵，普氏野馬沿用 takhi。遊戲不匯入製作端參數。既有動物佔格與離屏模擬不變。
2. tools/equid/zebras.json 每種一列。製作參數為雕塑控制量，並非生物測量。tools/steppe.py 保留關節錨點並改變胸腹、後軀、頸頰、耳、鬃、尾束及步態相位。tools/zebra.py 生成肩頸、腿、臀及面部條紋，沿用短毛法線、粗糙度與眼鼻保留區。遠景用同一圖集的線性取樣烘入頂點。側向投影的背腹接縫與遠景細紋仍須驗收。
3. 在固定 Blender 與 Python 環境執行 python3 tools/factory.py --plan，再執行 python3 tools/factory.py --family equid。工具核對版本、ID、參數和輸出。以單種參數計算指紋，貼圖程式只影響斑馬，共用蹄部或骨架變更才重建整族。暫存區通過全庫檢查才更新 public。python3 test/factory.py 在副本驗證快取及失敗隔離。無 Blender 的遊戲建置直接讀已提交 GLB。
4. npm test 與 npm run build 後，啟動 dist 靜態站於 3000。執行 node tools/herd.mjs。從觸控存檔入口切換三座園，確認兩隻同種，套用由正式模擬逐步產生的狀態，在切換動作前預留混合時間，檢查近景骨架及畫面。不能用抽樣取代連續動態與實機驗收。

本批選既有 CC0 Mesh2Motion 馬科動作和 Blender 變形。母版可直接對齊蹄端，沿用接地與成長，無新增網路執行依賴。現有 Infinigen 評估見前文，未取得可直接共用這套 56 骨接觸及動作契約的成套斑馬資產。本批未導入其他模型或生成服務。

## 0.1.113 · 雙背鰭家族

在上列 24 組之外新增雙背鰭鱸科，規劃合計 25 組。已有代表的七組形態母版不等於七套獨立骨架。鱸科使用 27 骨，共用原 20 骨魚形的前後軸和取食時間窗，腹鰭改由胸部支撐，另有七節後背鰭。鱸、鮭與鯉均保留原本的移動域、魚群讓道、池岸攝食和魚群同框。前棘與後軟鰭的收展、波相和幼體比例獨立。鰭面沿骨鏈混合，以頜和鰓蓋動作接觸浮餌。泳姿不需要蹄足 IK。

1. src/percids.json v1 登錄不變物種名、asset、學名、移動域、體長、速度、步幅和價格。src/school.ts 的 percidMap 要求每種填入照護、配色、福利、繁育、幼體體段參數及棲地。src/world.ts、growth、allometry 和 family 共享資料。高精度參數僅存在 tools/percids.json。tools/percids.py 檢驗鍵集合並合併規格。新增同體制物種不需修改核心狀態或存檔。
2. python3 tools/factory.py --family percid 重製異動物種，若修改 tools/koi.py 或 salmon_skin.py 共用程式，執行不帶篩選的 python3 tools/factory.py。python3 test/factory.py 檢查單列硬棘數變更、非法值及共用程式指紋。穩定狀態 --plan 應為空。tools/lint.mjs 驗收骨數、關節動畫及各階規格。test/dorsal.py 回匯檢查前後背鰭連通、有效權重、胸位腹鰭、收展與循環、鰓蓋及下顎。鮭科另驗獨立脂鰭連通元件，避免被高背鰭遮蔽的缺件漏驗。
3. 以 3000 埠提供 dist。執行 ONLY=perch,yellowperch,walleye OUT=/tmp/fins node tools/fin-review.mjs 與 ONLY=perch,yellowperch,walleye node tools/school-touch.mjs。前者由模擬狀態擷取成幼與取食實景，後者操作實際魚池與追蹤按鈕。node tools/pond-space.mjs 檢查一般池及繁育池的容量差異。測試與製作資料均不進入遊戲封包。

## 0.1.114 · 二疊紀四足批次
- 於背帆合弓類再分出獨立頸椎和可調齒列的低伏合弓類母版。四種共用 19 骨，同一根頸椎與下顎鏈。基龍的橫突和植物飼料是特化部件，沒有額外計為一套骨架。舊 18 骨異齒龍與灣鱷保持原契約。
- src/permian.json v1 登錄穩定鍵、體長、速度、步幅、顎和吻部映射、食性。src/permian.ts 統一照護與棲地、視角、眨眼、幼體與尺度，GLB 在四米標準座標製作，成年根節點套 length/4，幼體另有局部頭尾、背帆與體腔變形。工具端 tools/permian.json 負責脊高、橫突分布、四肢肌肉、尾、色帶及牙齒。口鼻、眼瞼、顎關節共用前端變換，手足維持四肢 IK 及接地鏈。
- python3 tools/factory.py --family permian 更新本族，變更共用 river.py 時執行全庫增量。python3 test/factory.py 驗證橫突變更只影響基龍，並驗證共用蒙皮改動。Blender 回匯使用 test/tetrapod.py。在頸部旋轉時固定平面會跨過相鄰唇環，新族改測同一對上下唇在第 150、162 幀的分離量，按顎長比例正規化。沿用開口、足滑、抬足、關節接縫、UV 與 LOD 標準。原兩種保持原測法。
- dist 本機 3000 埠。PERMIAN=1 node tools/herd.mjs 使用觸控開園及追蹤，由正式模擬產生四個狀態，核對頸椎和尺度。node tools/coal-forest.mjs 由空地分期建造，觸控聘僱、開園、存取。測試用 tick 加速一期等待，資金由實際營運取得。

本批由原背帆類分出新的頸椎鏈，因此路線圖由 25 增至 26 組。八組形態母版已有遊戲代表，其中五組已跨物種重用。獨立骨鏈數與物種正式驗收數另計。

## 0.1.115 · 共用頸椎與坡地
- src/feeding.ts 的 terraceStance、terraceNeck 只適用於上批獨立頸椎的四米標準骨架。取樣當下顎端與頸椎世界座標，求抬頭角。低岸草坡以 src/terrain.ts 的 soil 取前後支撐高度，由 src/view.ts 校正俯仰，再用實際頸部高度解算低頭角。原異齒龍及灣鱷不走此鏈。
- npm run build 後由本機 3000 埠提供 dist。執行 URL=http://127.0.0.1:3000 PERMIAN=1 ONE=1 OUT=/tmp/banks node tools/shore-contact.mjs。ONE 限 +N，去掉測四方向。RISE 可單選 -1、0、1。每案 30 步，使用獨立三角形取樣核對變形後的吻端、岸坡和水面。原版平地軀幹高度斷言不變，新增的低岸草坡則核對前後支撐面均高。此項不代表每個趾端都已通過 IK 驗收。
- node tools/shore-care.mjs 在觸控介面以低池為初始條件，操作整平、定位、存讀。node tools/compare-park.mjs /path/to/baseline 使用本機基準 checkout 的 src 和 package.json，兩端均需相同依賴。測試二期完工的同高四區園，一輪暖機，交換先後次序測五輪，每輪 5000 步並逐輪對照完整狀態。只比較模擬，不含繪製。

## 0.1.116 · 狐屬趾行母版
- 路線圖中長吻犬科的第一個分支。九組形態母版已有代表，六組跨物種，26 組規劃仍包含其他犬科及獨立貓科。這條 53 骨肩胛、腕、跗、足趾與四節尾鏈適用於體型相近的狐狸。貓科肩胛活動、爪與脊柱步態需獨立驗證。不套用馬蹄落腳點。
- 遊戲先讀 src/foxes.json v1 的穩定名稱和資產鍵，再由 src/foxes.ts 連接照護、植被、福利、妊娠、育成、體長和口鼻定位。每隻的狀態、基因、家譜、視角與導航沿用既有模組。個別物種的毛相與形態參數見 tools/fox/profiles.json。新增同類先核對 3.65 m 製作座標、嘴端與眼瞼。調整售價和移速不需要重烘 GLB。
- tools/fox.mjs 核對 CC0 骨架與五段動畫，tools/vulpes.py 在休息姿勢按肢段截面構形，體素重建後依距離減面，重建蒙皮和附著點。加入虹膜、鼻翼、眼周、唇線、耳殼和沿表面生長的護毛。近中景使用 1024×512 及 256×128 PBR，遠景用頂點色。每兩格取樣，共 25 個姿勢構成動作窗。低伏與咬合合成進食及飲水。步行由實際位移驅動，另保留小跑窗，並未加入獨立衝刺玩法。
- python3 tools/factory.py --family fox 只批次製作異動個體，通過共用 lint 與 test/vulpes.py 才提升到 public。python3 test/factory.py 檢查單種耳形與共用輸入失效。npm run build 可直接使用上一次通過的檔案。啟動 dist 於 3000 埠，FOX=1 node tools/herd.mjs 驗證兩種近景與狀態取樣，node tools/fox-park.mjs 走建造、營運、配對、重載、母幼同框。

## 0.1.117 · 製作與執行端共用登錄
- src/fauna.ts 將九組形態母版映射到物種、模型鍵、移動域、骨數與動畫順序。動物及存檔仍用原物種名稱，檔名保留近景原名和 -mid、-far。此處的九組包含共用骨鏈，骨數有七個級別。依實際關節名稱和父子關係分組，共九種組合，其中 20 骨魚有三種變體。異齒龍採 sail 母版，由 river 腳本製作。照護、成長、碰撞與姿勢演算仍在遊戲模組，沒有將 Blender、原始動作或離線材質資料包進前端。
- python3 tools/factory.py --plan 在建立快取計畫前交由 tools/contract.mjs 雙向比較，拒絕漏登、重複、錯掛和物種對調。tools/lint.mjs 由遊戲登錄列舉三階模型，保留蒙皮、形態、三階一致性及各族專屬條件。報表現在按遊戲選單排序，逐檔與先前清單比對完全相同，本次保留原報表順序。
- src/view.ts 載入時驗證動作順序再交付 RigPool，錯誤資產會釋放並顯示可用精度。URL=http://127.0.0.1:3000 WRONG_CLIP=1 node tools/stream.mjs 只在測試瀏覽器更換中景檔的動作名，不改 public。省略 WRONG_CLIP 則為既有 404 測試。
- 生產端依家族調用專用腳本，遊戲端獨立 npm run build。新增不同解剖仍須適配專用動作、接觸和行為。註冊通過只證明資料一致，逐種審查見 QUALITY_GAPS。

## 0.2.0 · 底棲貓鯊 · 2026-12-30
- 26 組規劃中鯊形魚的第一個分支。累計 10 組有實際代表的形態母版，其中 7 組跨物種，25 種候選、0 種正式。此母版適合小型、鈍吻、背鰭後置、卵生的貓鯊，其他高速巡航型鯊魚、魟及胎生類仍需另行適配。
- 製作資料由 tools/catsharks.py 比對 src/catsharks.json v1 和 tools/catsharks.json。各物種在單位體長下分別設定軀幹深寬、吻、眼、鼻鬚、雙背鰭位置和高度、胸腹鰭、尾葉、軸鏈擺幅與體表。tools/catshark.py 放樣連續歪尾與肉質鰭，tools/denticle.py 以週期紋理繪製盾鱗高低、粗糙度、腹背反蔭、斑點、縱紋及不規則環斑。近中景為 1024×512、256×128，遠景取樣同一貼圖烘焙頂點色。原始貼圖與工具留在製作端。
- BenthicAction 使用 27 個關節。八節軸鏈、頭、下顎、十片分別驅動的鰓裂與七個鰭部控制點。此骨數與鱸科相同，但鰓裂、尾鏈和鰭部構造不同。tools/lint.mjs 按家族檢查。由小斑貓鯊代表先做三階匯出和遊戲檢視，修正背鰭紋理拉伸後擴到兩種南非貓鯊。近中遠三角形數依序為小斑 39256、12493、4230，條紋與豹紋各為 39592、12733、4422。保留原有 66 筆資產清單及全數檔案內容，新附 9 筆。
- python3 tools/factory.py --family catshark 在暫存目錄批次匯出。test/catshark.py 重新讀取 GLB，逐一檢查雙側鰓裂權重、腹顎、七鰭、尾骨親緣及實際變形。相對體長的尾尖左右行程在小斑為 0.236–0.238、條紋 0.196–0.197、豹紋 0.216–0.218。閉合循環、進食張口及通氣旋轉皆通過。python3 test/factory.py 驗證變動小斑體寬只標記該種，設成 0 則拒收。python3 tools/factory.py --plan 最後 0/25 待建。
- 從「存檔」選各物種池，再按「追蹤」。一般池為三尾成體留 12 格。繁育池 19 格，可由「營運 → 繁育與家譜」選雌 1 與雄 2。最初慢速個體追逐舊位置，12,000 步未產卵。修正為雌體在兩格內且無迫切需求時短候，配偶每完成一格重新尋路。既有接觸、福利、孵化門檻和攝食優先序保留。node test/reef.ts 6 項通過，包含各 8 組種子、取消、讀檔、孵化、幼魚育成與四尾進食。每種預設種子另延長 7,000 步檢查補給和亞成年。
- 以本機建置啟動 HTTP 後執行 URL=http://127.0.0.1:3887 OUT=/tmp/reef node tools/reef.mjs。Chromium WebGL2 SwiftShader 832×496 觸控模擬，實際切換池與追蹤，以模擬取樣檢視俯視、兩個游動相位與岸邊攝食，[實景圖](catsharks-g2.jpg)於普通示範池補齊第三尾所需的三格水域前拍攝。未檢驗 iPhone 實機、逐點咬合、完整轉身或幼體特寫。詳見 QUALITY_GAPS.md。

## 0.2.1 · 長肢鹿科 · 2026-12-30

- 累計 11 組有代表物種的形態母版，8 組跨物種。28 種可玩候選、84 份 GLB、0 種正式。此母版適合長肢分趾、樹枝狀角的鹿。扁掌角、長鼻駝鹿和短腿麂的覆蓋尚未證實。
- Mesh2Motion 現有素材目錄缺鹿科專用動作，沿用專案已核對的 CC0 四足步態與姿態。tools/cervid.py 在 Blender 中以 56 骨為轉譯基礎，重置四節尾椎的位置及驅動，增加雙角控制與四足各兩個負重趾，輸出 66 骨 Cervid。另建胸腹、長肢、頸、吻及耳的截面與分支曲線，依物種調整角、耳、尾、頸、胸寬和節奏。tools/deercoat.py 將不等距斑列與梳毛合成，近、中景使用毛流法線與粗糙度，遠景烘入頂點色。
- src/cervids.json v1 保存穩定物種鍵、體長、速度和價格。src/equids.ts 保留馬科的獨立判定，放牧與草地照護共用 grazers。身長和成長量共同縮放步幅、取食點與陰影。雌幼鹿角收回顱內，雄性進入亞成年後才逐步展開，與親緣系統共用性別。src/allometry.ts 與 markings.ts 調整幼體腰腹和斑紋。
- 用 python3 tools/factory.py --family cervid 增量製作。tools/cervids.json 每個 key 只影響對應三階，含輪廓、角枝與毛色。修改共用動作、貼圖生成器或工具版本按依賴重新排程。test/cervid.py 在暫存區回讀九份 GLB，驗證分趾與角的掛點、權重、移步及低頭。近景 32,260–32,452 三角面、中景 14,304–14,440、遠景 6,420–6,514。python3 test/factory.py 以副本驗證只改梅花鹿頸寬時僅該一種失效。python3 tools/factory.py --plan 完成後回報 28 種無待製作。
- node test/cervids.ts 驗棲地拒收、食臺補料、手動配對和取消、妊娠中重載、生產、親子及財務。另以 Babylon NullEngine 重取樣所有九個實際骨架，比對公母及成長各期角長。node test/skin.mjs 驗三階與既有家族契約。
- 由本機 HTTP 提供建置版，執行 URL=http://127.0.0.1:3897 DEER=1 OUT=/tmp/deer node tools/herd.mjs。只複驗岸邊及首個移步樣本可加 SHORE=1。Chromium SwiftShader WebGL2，832×496 觸控模擬。由存檔選三座示範園再按追蹤，截取正常模擬時點並檢查實際公母角長、體長與載入骨數。[實景](cervids-g2.jpg) 由上而下為梅花鹿、印度花鹿、白尾鹿。四欄為低頭飲水、兩個覓食步態與食臺進食。首輪僅捕獲靠岸轉場，補驗時先保留第九步的低頭狀態再取第十五步。這些為動作採樣，尚未驗收全週期連續性及 iPhone 實機。

## 0.2.2 · 魚龍類 · 2026-12-30

- 31 種可玩候選，93 個 GLB，12 組已有代表物種的母版，9 組跨物種。正式合格仍為 0。此母版適合長吻、側向擺尾和四肢槳的魚龍類。蛇頸龍的長頸、四肢主推進和滄龍的肢帶需要另做驗證。
- 先以普通魚龍建立 19 骨 PelagicAction，再按狹翼魚龍的顱部與前肢寬度、混魚龍的腰部位置、尾段和低尾鰭調整。六段軸鏈接頭、齒骨、尾鰭上下葉、背鰭和四組各兩節的肢槳。尾部以垂直面左右推進，四肢近端與遠端有相位差。眼周、鼻孔、齒列、皮膚圖集與成長體型由參數控制。沿用現有 UV 保留區、柔性蒙皮、遮蔽烘焙與檔案合約，未拿活動鰓裂或單純換色的魚形當作魚龍。
- src/ichthyosaurs.json v1 存執行期鍵、學名、體長、運動及成本，tools/ichthyosaurs.py 核對製作檔 tools/ichthyosaurs.json 後逐種雜湊。python3 tools/factory.py --family ichthyosaur 重建失效物種，test/ichthyosaur.py 在暫存區回讀三階檢查肢槳、下顎、尾葉、變形權重及迴圈接縫。三種共用拓撲，各為近 38,396、中 14,003、遠 4,994 三角面。遠景以頂點色承載底色，近中景使用 PBR。python3 test/factory.py 已測單獨改混魚龍尾葉只影響該種。python3 tools/factory.py --plan 無待重製。
- src/ichthyosaurs.ts 定義生態、體態與育幼參數。換氣在 src/world.ts 的模擬中執行，等候水道或覓食結束後才上浮，不在攝影機外凍結。lastAir 記錄最近一次浮升起點。換氣中可保存與恢復，行為日誌可檢視。各物種有不同間隔，不模擬真實憋氣上限。進食位置依體長縮回岸邊，水面姿勢以鼻孔位置估計。繁育採妊娠與胎生，不顯示成產卵。普通與狹翼魚龍各需 5 格，常規池存三隻，繁育池多一格後可容納第四隻。
- node test/ichthyosaurs.ts 逐種從空地驗證發掘、考證、復育、檢疫、失敗安置、拒絕放歸和水池安置。另驗攝食、換氣中存檔與恢復、配對取消、妊娠中重載、親緣與收入。node test/skin.mjs 涵蓋全庫三階與骨架警戒反應。
- 以本機建置版執行 URL=http://127.0.0.1:3898 FOSSIL=1 OUT=/tmp/pelagic node tools/reef.mjs。Chromium WebGL2 SwiftShader，832×496 觸控模擬。從存檔按各池後追蹤，使用正常模擬時點取樣，檢查近景、PBR 及換氣時根節點相對深游上升超過 0.21 m。[三池實景](ichthyosaurs-g2.jpg) 由上而下為普通魚龍、狹翼魚龍、混魚龍。前三欄是覓食游姿，第四欄是進食，第五欄是上浮換氣。近景截圖已核對，尚未涵蓋連續的鼻孔水位接觸、完整動作和真機效能。
- 首次檢視發現長吻眼眶變數與截面高度重名，令左右眼及下顎軸移到吻尖。分離 orbit_u 後全批重製，回讀加入齒骨原點與雙眼保留區位置斷言。glTF 未保存末端骨的尾端長度，Blender 回讀會自行補值，因此以反綁定矩陣取實際下唇參考點測量張合，不將軟體推算的骨長當作下顎。全庫三階頭骨包圍盒測試也通過。原先手動取景以 789 mm 小型魚距離為準，大型個體提前切到中景，改為僅魚龍依實際體長正規化。

## 0.2.3 · 2026-12-30 · 長尾翼龍

- 本批 3 種史前飛行候選，合計 34 候選、102 GLB、13 組形態母版、10 組有跨物種成品、0 正式合格。只適用有齒、長尾、翼膜和延長第四指的四足步行復原型，短尾無齒、巨大長頸或不同起飛機制要另驗。
- src/pterosaurs.json v1 登錄翼展、吻長、體長、焦點、步幅與速度，src/pterosaurs.ts 指定草地、空間、照護、育幼與成長。tools/pterosaurs.json 及 tools/pterosaurs.py 控制胸腔、翼弦、後掠、尾長、尾葉、顱高、齒列、拍翼幅與色帶。tools/patagium.py 由種子製作毛被、翼膜張力線、血管與色帶的底色、法線和 ORM，眼與牙等共用中性區。
- tools/pterosaur.py 原生 49 骨，每側 7 段前緣含第四指、7 段翼膜後緣、獨立掌爪、後肢 4 骨。折翼時收至背後，以腕和對側足輪流支撐。PatagiumAction 以 24 fps 在 0–172 幀安排呼吸、步行、撐地、振翅、滑翔、收翼落地與俯身取食。沿用既有飛行通道預約與時相，依翼展及吻長調整食臺接近距離。三階分別為 39,380–43,236、17,184–20,464、7,132–9,740 三角形。
- 執行 python3 tools/factory.py --family pterosaur。test/pterosaur.py 回讀 9 GLB，逐階檢查翼膜與腕足權重、落地及收翼寬度、滑翔翼展誤差低於 4.8%、振翅高差大於翼展 10.3%。首批管線攔下材質中性區 UV 翻轉錯誤，修正後再製通過。python3 test/factory.py 已驗單改矛頜翼龍只排該種，未變更時 34 種均略過。
- node test/pterosaurs.ts 驗航道建造阻擋、飛行中重載、飲食、配對取消、孵化重載、幼體飲食與成年。喙嘴翼龍和真雙型齒翼龍園把額外食臺分別放在西側和南側，保留降落直線，減少親幼體共用同一取食點。
- 本機 Vite 建置，URL=http://127.0.0.1:3899 OUT=/tmp/cliff node tools/pterosaur.mjs。Chromium WebGL2 SwiftShader，832×496 觸控模擬。從存檔進三園並追蹤，取正常模擬快照，檢查近景掌骨、PBR、收翼寬度與滑翔翼展。[三園實景](pterosaurs-g2.jpg) 由上到下是喙嘴翼龍、矛頜翼龍、真雙型齒翼龍。六欄為岸邊收翼、起飛、振翅、滑翔、降落及進食。已檢視 18 個時點，尚未驗收連續腕足承重、飲水和食物精準接觸、幼體及 iPhone 實機。

## 0.2.4 · 2026-12-30 · 半水棲澤龜

- 本批 3 種現代候選，合計 37 候選、111 GLB、14 組有代表的形態母版、11 組已能跨物種製作、0 正式驗收。這組可覆蓋具硬甲和蹼趾、能陸行與交替划水的澤龜。海龜的長前鰭、陸龜負重柱狀腿及鱉的革質背甲不適用。
- src/terrapins.json v1 的 length 為鼻尖至尾端公尺數，並非背甲長。src/terrapins.ts 設定幼體比例、食性、孵化期、棲地與連通池需求。tools/terrapins.json 與 tools/terrapins.py 提供背甲高寬、前緣收窄、脊稜、頭寬、趾蹼和色素參數。tools/scute.py 製作盾片生長環、角質表面和粗糙度，近中兩階分別使用 1024×512 與 256×128 底色、法線、ORM，遠景將底色烘入頂點。
- tools/terrapin.py 採剛性背甲與腹甲、5 片椎盾、每側 4 片肋盾與 12 片緣盾。29 骨包含軀幹、三段伸縮頸、頭顱、下頜、三段尾椎，四肢各有兩段長骨、掌足與內外蹼趾控制。CarapaceAction 30 fps，0–248 幀。五個動作窗對應對角陸行、交替划水、觀察縮頸、俯身取食和飲水。近中遠各 32,792、13,748、5,930 三角形，三種共用網格分段數，不共用外形或成品。
- 執行 python3 tools/factory.py --family terrapin。test/terrapin.py 重新讀入 9 個 GLB，檢查蹼趾權重、游姿抬掌、落足、甲殼剛性及伸頸低頭。角質和甲型來源均為本專案製作，參考見 ASSET_CREDITS。首隻回讀發現蹼面同名權重覆蓋導致額外中性骨，修正後全批只有預定的 29 骨。
- node test/terrapins.ts 逐園測拆池缺水、拒絕繁殖、復原後覓食、飲水、划水重載與上岸。另測配對取消、孵化中存讀、親緣、幼體飲食至成年與營收。鑽紋龜在原兩處食臺的繁殖週期出現親代搶食失血，西岸增設第三食臺，保留正常需求和扣血規則。鑽紋龜野外多棲息半鹹水環境，本批沿用池塘，尚未模擬鹽度與潮汐。
- 首輪畫面顯示固定進食方向使後足超出食臺邊界。改為由盤中朝魚位轉身，以鼻尖和甲長決定身體落點。新增 3 種 × 20 魚位 × 2 體型 × 4 進入方向的幾何檢查，逐一核對穩定取食時的喙位與四足支撐點。這項檢查不代表走上食臺的連續動作已驗收。
- python3 test/factory.py 驗證只修改巴西龜甲寬時僅重排 slider。未修改時 37 種均略過。node test/skin.mjs 通過 21 項，包含全庫實載三階與警戒姿勢。node test/terrapins.ts 通過 7 項。
- Vite 本機建置，URL=http://127.0.0.1:3896 OUT=/tmp/marsh2 node tools/terrapin.mjs。Chromium WebGL2 SwiftShader，832×496 觸控模擬。由存檔進各龜園並追蹤，正常模擬取樣，檢查近景骨架、PBR 與入水深度。[三園實景](terrapins-g2.jpg) 由上至下為巴西龜、錦龜、鑽紋龜。六欄為陸行、進食、飲水、兩個划水時點與上岸。回看修正後的 18 幀已見龜足留在盤內。尚未覆蓋逐幀連續接觸、幼體近景及 iPhone 真機。

## 0.2.5 · 2026-12-30 · 小型四足角龍類

- 新增三種白堊紀候選，合計 40 種可玩候選、120 GLB、15 組有代表的母版、12 組跨物種量產，0 正式合格。此母版只覆蓋低速四足姿態的小型新角龍類，不能外推為大型角龍科的頭盾負重、奔跑、角鬥或幼體完整發育。
- src/ceratopsians.json v1 記錄體長、步幅、眼距、成本與陸地史前標記，src/ceratopsians.ts 控制棲地、群體偏好、孵化、幼體與食性。tools/ceratopsians.json、tools/ceratopsians.py 分開控制眉角、鼻突、頸盾高度與展寬、顴部、下頜深度、軀幹、腿長及尾剖面。tools/pebble.py 以週期性 Voronoi 細胞、色帶與水滴狀鱗紋生成法線與 PBR 圖集，遠景保留烘入色彩。
- tools/ceratopsian.py 以漸變截面建立連續軀幹，獨立下頜與顴突、帶厚度的雙側頸盾、喙、前足五趾與後足四趾。27 骨含軀幹、四段尾椎、兩段頸椎、頭顱、下頜、兩側盾緣、每肢四骨。CrownAction 30 fps 共 248 幀跨度，使用慢行、停駐、啃食和飲水時相。未使用水生移動。各級三角形 31,112–32,144、13,590–14,310、6,244–6,704。
- python3 tools/factory.py --family ceratopsian 僅重製三種。test/ceratopsian.py 回讀 9 GLB 檢查頸盾、尾端、指趾權重、對角觸地與肩頸旋轉後的喙尖高度。python3 test/factory.py 驗證未改動時全庫略過，修改祖尼角龍頸盾只重排該種。
- node test/ceratopsians.ts 9 項。從空地發掘、考證、重建、檢疫與安置，嘗試錯誤放歸和不合法水域，另驗草食共棲、食臺消耗、飲水、配對取消、孵化存讀、幼體獨立取食至成年、親緣與收入。祖尼角龍和原角龍原雙食臺有親幼體競爭，西側增加第三處食臺，保留動物的正常需求。
- 本機 Vite 建置搭配逐位元核對過的九個本批 GLB。URL=http://127.0.0.1:3894 OUT=/tmp/frill25b node tools/ceratopsian.mjs。Chromium WebGL2 SwiftShader 832×496 觸控模擬，從存檔進園追蹤，核對近景骨骼、PBR、飲水與進食低頭、行進抬頭。首輪跳讀模擬狀態時，第一幀仍保留前一動作的混合姿勢，取樣工具補入正常 4 tick 的過渡再測。[三園實景](ceratopsians-g2.jpg) 由上至下是祖尼角龍、原角龍和纖角龍。六欄為岸邊飲水、兩個覓食步態、啃食植物、兩個尋伴時點。已回看過渡修正後的 18 幀，尚待連續飲食接觸、群體轉向淨空、幼體和真機驗收。

## 0.2.6 · 2026-12-30 · 小型有羽馳龍類

- 本批新增三種史前陸生候選，合計 43 種可玩候選、129 GLB、16 組已有代表的母版、13 組已跨物種量產，0 正式合格。母版覆蓋小型、後肢趾行、第二趾鐮爪抬起、前肢有折翼與長尾的復原型。未涵蓋大型獸腳類、短尾飛鳥、抓握撲擊和高速跳躍。
- src/dromaeosaurs.json v1 登錄體長、眼距、步幅、速度與成本，src/dromaeosaurs.ts 管理水岸、育成、孵化、面積、食性與配色。tools/dromaeosaurs.json 及 tools/dromaeosaurs.py 另列吻端彎度、顱深、髖高、軀幹、鐮爪、前臂、飛羽、尾羽與色帶參數。tools/pennon.py 程序產生羽軸、羽枝、羽被細節及色帶的 PBR 圖集。前肢與尾緣各有獨立彎曲羽片，近中遠各 36,780、17,416、7,734 三角形。不同個體使用相同分段預算，輪廓與步幅由各自剖面和骨長決定。
- tools/dromaeosaur.py 共 34 骨。骨盆與胸、五段尾、三段頸、頭與下頜，兩側各五段前肢控制含翼羽、六段後肢控制含跖骨、承重趾與鐮爪。PlumeAction 採 30 fps、248 幀跨度。雙足交替單腳支撐，取食以骨盆與肩頸分段俯身，按顎端距離求解相對地面及食臺高度。src/plant.ts 對趾行足以脛、跖末段求接地，src/groundShadow.ts 使用軀幹、長尾與後肢關節投影。
- python3 tools/factory.py --family dromaeosaur 僅重製三種。首隻迅猛龍近景先驗，再整批生產和回讀三階。test/dromaeosaur.py 驗 9 GLB 的翼羽、跖骨、趾爪權重，左右腳交替支撐，第二趾與收翼淨空，飲水、進食低頭高度。各階皆通過。
- node test/dromaeosaurs.ts 每種 4 項，共 12 項。實測從空地研究、發掘、考證、復育、檢疫、拒絕放歸與安置。水岸和食臺、混養限制、飢餓後追逐與分流。配對取消、孵化重載、幼體獨立飲食至成年和親緣／營收。node test/mixing.ts 4 項同時回歸既有混養規則。
- 本批執行 test/factory.py 的快取與單種變更兩項。未變更時 43 種均略過，修改迅猛龍尾羽只重排 velociraptor。node --test-name-pattern='特寫焦點|全物種自動追蹤' test/sim.ts 通過 2 項，node --test-name-pattern='量產骨架實載|跨家族製作表|三階精度拒絕' test/skin.mjs 通過 3 項。整套回歸由整合階段另行執行。
- Vite 本機建置搭配已逐位元核對的九個 GLB，URL=http://127.0.0.1:3892 OUT=/tmp/fans26 node tools/dromaeosaur.mjs。Chromium WebGL2 SwiftShader 832×496 觸控模擬。由存檔進各園追蹤，使用正常模擬時點和動作混合過渡，確認近景骨架、PBR、飲水與攝食低頭、步行抬頭。[三園實景](dromaeosaurs-g2.jpg) 由上至下為迅猛龍、恐爪龍、振元龍。六欄為飲水、兩個覓食步態、取食及兩個離臺社交時點。已查閱 18 幀，未覆蓋連續步態、追逐接觸、幼體近景或 iPhone 真機。

### 0.2.6 跨物種批次核對
執行 `OUT=/tmp/results.json node tools/batch-park.mjs`，比對 [本版報告](park-batch-026.json)。每一種逐檔讀 GLB 的 skin.joints 及直接父骨，確認三階同名同父、單根和三角形遞減，並比對資產清冊與快取 SHA256。每種讀示範園 1800 tick，中途於 900 重載，再檢查移動、進食、適用的飲水、健康與實際觀賞。檢查例外列於 issues 並以非零狀態結束。此健康觀測值只用於示範園異常篩查。
- 16 組形態母版中 13 組已製作多物種。現代 25、史前 18。共有 17 種不同的具名父骨樹，與母版數分開。灣鱷與異齒龍同樹，北極茴魚背鰭第六節及狹翼魚龍兩側腹鰭的附著位置和同族第一種不同。三階均一致，未將變體計作新增母版。
- 後續依上方規劃，優先補長頸四鰭海爬、尾推滄龍、長頸蜥腳、鴨嘴龍、甲龍、劍龍、趾行貓科、蹠行熊科、偶蹄牛科、長鼻象類及攀爬靈長類。以關節和動作覆蓋決定是否拆分。長尾翼龍、馳龍、貓鯊只涵蓋其具體體態。

### 0.2.7 匯出前的父骨核對
tools/rig-tree.mjs 讀取 GLB 的單一蒙皮骨架，檢查具名關節、唯一父骨、單根及脫離主樹的循環。tools/lint.mjs 在工廠提升暫存檔之前逐種比對近、中、遠景的父骨映射。test/skin.mjs 將北極茴魚中景副本的 dorsal_6 從 peduncle 改接 waist，確認批次退回並同列其他出錯檔案。不同物種不強制相同附著點，三階共同出錯仍需解剖與動作驗收。

### 0.2.8 物種接入後的繁育回歸
在專案根目錄執行 `OUT=/tmp/births.json node tools/breeding-batch.mjs`。依 rigContracts 逐種進入示範園。原有配對需擴池時先驗證拒絕，再用 edit 支付各次地形施工。從實際接觸判定開始孕育，重新載入，在出生時計算雙親中值及每項變異，核對父母與性狀，讀回再推進 900 tick。測試保留逐種異常並以非零狀態結束。

[結果](breeding-028.json)的 expanded 為付費改成水域的格號，laid 和 born 為相對於開園的模擬 tick。estimate 是雙親平均，actual 為出生值，health 為觀測終點，meals 只計當時活動日誌內的進食紀錄。覆蓋有三階成品的 43 種候選，包含 11 園擴池。此證據屬模擬與資料相容性，動態與幼體品質仍需逐種驗收。

## 0.2.9 · 2026-12-30 · 長頸四鰭海爬類

- 46 種可玩候選、138 個 GLB、17 個已有代表的解剖母版、14 個已跨種量產，0 正式合格。新母版適用於頭小至中等、頸延長、四鰭同步或錯相划動的海生爬行類。大型短頸掠食型及超長頸型的轉身、近岸接觸和骨鏈密度仍需單獨驗證。
- src/plesiosaurs.json v1 登錄物種、體長、速度、步幅與成本。src/plesiosaurs.ts 提供三種的育成、食性、換氣深度、棲地和色彩參數。共用海爬類介面 isMarineReptile 和 pelagicMap 涵蓋原魚龍與本批三種，舊魚龍登錄和識別函式保留。加入浮升倒數、復育、圖鑑、存讀和親緣驗證，幼體除頭尾與軀幹外前後四肢同步發育。長頸和四鰭分別投影，驚嚇與復原姿勢將轉向分散到六段頸椎。
- tools/plesiosaurs.json 的頭長、肩髖位置、喉徑、軀幹深寬、前後鰭長、翼弦、後掠及尾緣決定剖面和關節座標。tools/plesiosaur.py 共 25 骨，六段頸、頭和下頜、胸腹與三段尾、四肢各三段。HydrofoilAction 於 24 fps 分五段，左右成對抬落、前後錯相，沿長軸翻轉，腕與末端延遲。近中景有色彩、法線和粗糙度貼圖，遠景烘入頂點。蛇頸龍和絲萊龍各 37,428／14,784／6,012 三角形，海洋龍 37,312／14,784／5,968。
- 先單獨生成蛇頸龍，三階匯回及五幀實景檢查後執行 python3 tools/factory.py --family plesiosaur。僅變更九個 GLB。test/plesiosaur.py 匯回每一階，逐骨檢查蒙皮、頸部親子鏈、四肢對稱和前後相位、顎角變化與動作循環。九檔均通過。
- node test/plesiosaurs.ts 及 node test/ichthyosaurs.ts 以 test/diving.ts 共用檢查，兩組各 9 項通過，含發掘、考證、復育、檢疫、拒絕放歸、安置、進食、浮升與存讀、取消配對、妊娠、親緣、四性狀遺傳與金流。test/sim.ts 另驗全物種配對至幼體自主育成、特寫頭骨包圍盒及追蹤構圖三項。
- test/factory.py 的基準快取和單種變更兩項通過，46 種未變更時全部略過，調整絲萊龍槳肢後掠只重排 seeleyosaurus。test/skin.mjs 的三階骨架實載、跨家族製作表和錯誤動畫拒收三項通過。
- Vite 本機建置與正式放入 public 的九個 GLB 已逐位元比對，URL=http://127.0.0.1:3985 PADDLE=1 OUT=/tmp/allflips29 node tools/reef.mjs。Chromium WebGL2 SwiftShader 832×496 觸控模擬，存檔選池、追蹤並核對近景骨鏈、三種材質貼圖、前槳垂向變化和換氣升高。[三池實景](plesiosaurs-g2.jpg) 由上至下為蛇頸龍、海洋龍和絲萊龍。每列前三欄是覓食游動，末兩欄是取食及浮升。檢視過全部 15 幀，岸草會遮住局部鰭面，仍缺長時間游動、鼻孔與水面接觸、幼體近景及 iPhone 真機。

## 0.2.10 · 2026-12-30 · 尾推滄龍類

- 新母版適用於身形細長、四肢為槳、尾軸向下彎的中小型海生有鱗類。未涵蓋大型重顱、巨齒、肢骨仍可陸行或近岸半水棲的早期形態。
- src/mosasaurs.json v1 和 src/mosasaurs.ts 設定體長、巡游、換氣、食性、成長、需求與繁殖。沿用 isMarineReptile、pelagicMap 與胎生照護。針對幼體的頭、腹、尾、前後槳分別調整。投影按頭頸、軀幹、尾根、尾葉和槳尖獨立追蹤。
- tools/mosasaurs.json 獨立設定吻寬、眼眶、顱長、肩髖位置、體寬與腹深、前後槳、齒列與鈍尖、尾葉和推力。tools/mosasaurs.py 在原海生基底以錯列鱗脊擾動色彩、法線和粗糙度，近中景保留三圖，遠景轉頂點色。tools/mosasaur.py 使用 27 骨，軀幹與主尾軸八段、頸兩段、頭與下顎、四肢各三段、上葉與下葉三段。ScullingAction 以 24 fps 分五段動作，前半身限制擺幅，尾根到尾端傳遞側向波。
- 先在硬椎龍實際遊戲池檢視游動、岸邊攝食和浮升。初版硬椎龍近景重新匯入，尾端側向峰對峰位移僅體長的 8.47%，未達 test/mosasaur.py 的 14% 下限。相鄰尾段相位差由 0.712 調成 0.468 弧度，同時重排尾葉延遲，近景回讀為 26.00%。保留原測試，按相同骨鏈拋棄初版中遠景並整族重製。數值為遊戲姿勢差，非物種生物力學實測。
- python3 tools/factory.py --family mosasaur 僅重製九檔，累計 49 種可玩候選、147 GLB、18 組母版、15 組跨種量產、0 種正式驗收。近景三角形數依序為硬椎龍 41,900、龍骨齒龍 41,388、磷酸鹽龍 41,644。中景各 16,112，遠景各 6,308。九檔 Blender 回讀蒙皮、尾葉方向、側向傳動、頸部穩定、四槳、開顎及動作循環通過。test/factory.py 基準快取全數略過，改動龍骨齒龍尾尖只重排 carinodens。
- node test/mosasaurs.ts 共 9 項通過。涵蓋復育至安置、放歸限制、攝食、浮升、換氣倒數存讀、取消配對、妊娠、親緣及性狀繼承與營收。test/sim.ts 另驗全物種配對至獨立成年、特寫頭骨包圍盒和追蹤構圖三項。
- test/skin.mjs 三階骨架實載、跨家族製作表和錯誤動作拒收三項通過。共用工作樹首次型別檢查報 world.ts 的 cart 欄位，物流整合後 tsc --noEmit 重跑通過。資產檢視使用獨立 Vite 產物，與 public 中本批九個 GLB 逐檔位元比對相同。完整遊戲回歸由整合階段另記。
- URL=http://127.0.0.1:3807 MOSA=1 OUT=/tmp/fullm210 node tools/reef.mjs。Chromium WebGL2 SwiftShader 832×496 觸控模擬。存檔選池、追蹤後核對三圖、尾下葉相對身體的位移及上浮高度。[三池實景](mosasaurs-g2.jpg) 自上而下為硬椎龍、龍骨齒龍、磷酸鹽龍。每列前三欄覓食游動，接續進食與浮升換氣。已查看 15 幀，未覆蓋連續追捕、鼻孔接觸、幼體特寫與 iPhone 真機。

## 0.2.11 · 2026-12-30 · 現代小型齒鯨

- 覆蓋具有短鈍吻、圓隆額部、單一呼吸孔和水平雙尾葉的現代水生哺乳類。未驗證長吻型、大型鯨類、躍水和母幼哺乳姿勢。
- src/cetaceans.json v1 與 src/cetaceans.ts 管理圖鑑、體長、需求和成長參數。isAirBreather 代表需要浮升換氣的水生物種，isMarineReptile 仍只辨識魚龍、蛇頸龍與滄龍三類。幼體以較暗底色和暫時性側面皺褶表現。驚嚇及恢復改用上下尾擺。呼吸孔高度依頭頂修正，接地投影獨立追蹤兩側尾葉與胸鰭。兩種矮海豚設同種同伴需求，港灣鼠海豚可獨居。
- tools/cetaceans.json 設定額隆、吻長、眼、鼻、肩、胸鰭、背鰭、尾葉、體寬和推力。tools/cetacean.py 共 21 骨，頭、顎、呼吸孔、背鰭、軀幹與尾軸七段、每側胸鰭三段及尾葉兩段。FlukingAction 以 24 fps 分五段姿態。tools/cetaceans.py 按體表座標分布細斑、黑白邊界、腹帶及胸鰭側帶，近中景使用色彩、法線與粗糙度，遠景烘入頂點色。
- 港灣鼠海豚先導池已看過五幀覓食、進食及浮升姿勢。Blender 回讀近景發現尾葉末端上下位移峰對峰僅體長 10.83%，未達測試下限 11%。保留原門檻，相鄰軀幹相位差從 0.681 改為 0.515 弧度，重排尾葉延遲後整族製作。數值用來檢查動畫幅度，不代表實際野生動物量測。
- node test/cetaceans.ts 9 項通過。三種均核對現代分類、救援、檢疫、放歸後禁止重複領點、乾地安置失敗後恢復、同伴福利、攝食、浮升倒數存讀、取消配對、胎生、親緣與性狀及營收。
- python3 tools/factory.py --family cetacean 只重製本批九檔，近中遠各 44,430、15,417、5,982 三角形。test/cetacean.py 檢查所有關節權重、親子鏈、頭部穩定、下顎與胸鰭活動、尾葉對稱和循環。三階回讀通過，尾端上下位移依序為港灣鼠海豚 20.75%、黑白海豚 22.98%、赫氏矮海豚 23.84%。累計 52 種可玩候選、156 個 GLB、19 個形態母版、16 組已跨種量產，0 種正式驗收。
- test/factory.py 三項局部驗證通過。無變更時 52 種全略過，僅調整赫氏矮海豚背鰭時重排 hector，共用 cavity.py 變更時重排完整 52 種。tsc --noEmit、獨立 Vite 建置、test/sim.ts 的配對至成年、特寫焦點和全物種追蹤三項，test/skin.mjs 的量產骨架實載、跨家族製作表、三階精度拒收三項均通過。整體回歸由整合階段另記。
- URL=http://127.0.0.1:3809 CETACEAN=1 OUT=/tmp/fullc211 node tools/reef.mjs。獨立 Vite 產物的九個 GLB 與 public 逐位元比對相同。Chromium WebGL2 SwiftShader 832×496 觸控模擬。存檔選池、追蹤後驗近景 PBR、尾葉高度變化及上浮。[三池實景](cetaceans-g2.jpg) 由上而下為港灣鼠海豚、黑白海豚、赫氏矮海豚。每列依序三個覓食姿勢、進食和浮升。已查看 15 幀，赫氏矮海豚背鰭側視頂端仍顯尖。連續動態、呼吸孔水面貼合、幼體特寫與 iPhone 真機待驗。

## 0.2.12 · 2026-12-30 · 趾行長尾貓科

- 新母版涵蓋圓耳短吻、有鬚墊、長尾、肩帶發達的獨居大型貓科。沿用 Mesh2Motion CC0 四肢繫結空間及來源動作，與狐共用趾行接地、成長、休息和照護介面。鹿、馬等蹄行動物仍採原母版。現階段不涵蓋短尾猞猁、獅鬃、獵豹高速奔跑或蹠行熊。
- tools/felid.py 重新雕製連續軀幹、肩胛、四足、面頰、短吻及唇線。53 骨來源的尾部延展為 8 節，增兩側鬚墊而成 59 骨。Stalk 動作重排步相、頸顎和尾部，鬚墊隨低頭調整。tools/felids.json 控制體厚、頰寬、頸毛、耳吻、足部、尾長和彎度、步態及毛色。虎有寬足與分叉條紋，花豹較輕、尾最長且具玫瑰環斑，美洲獅尾端暗色、幼體有暫時性斑點。近中景程序毛流、法線與粗糙度，遠景頂點色。
- src/felids.json v1 登錄體長、步幅與移速。src/felids.ts 設定場地、妊娠、幼體成長、外觀遺傳及照護。三者在混養中具獵食風險。node test/felids.ts 共 12 項通過，涵蓋選址、喝水和進食、危險混養的追逃及分流、存讀、取消配對、妊娠、幼體獨立攝食和成長、救援與檢疫後放歸或安置。最初沿用小型獸腳類的觸發時間過早，分別觀察至 68–74 tick 進入第二格，改在第 80 tick 驗證雙方行動。
- 虎先導園已看過六幀後，python3 tools/factory.py --family felid 僅重製本批九檔。虎近中遠各 63,844／26,234／9,160 三角形，花豹 64,045／26,237／9,160，美洲獅 63,935／26,273／9,160。九檔均通過 test/felid.py 的 Blender 再匯入，涵蓋頭顎、鬚墊和四足權重，步態支撐與抬足，尾鏈、離地及循環，待機、進食、飲水三種嘴端高度和跨階尺度。Blender 環境無 Draco，沿用既有匯出格式。累計 55 種可玩候選、165 GLB、20 組母版、17 組跨種量產、0 種正式驗收。
- test/factory.py 局部六項通過。未變更或僅更改套件鎖根版本時均無重排，改動花豹尾彎只重排 leopard。改 dun.py、meshoptimizer、cavity.py 各重排 12、15、55 種。tsc --noEmit、獨立 Vite 建置、test/sim.ts 的全物種特寫焦點及追蹤構圖均通過。完整回歸由整合階段另記。
- test/skin.mjs 三階骨架實載、跨家族製作表及精度拒收三項通過。URL=http://127.0.0.1:3811 OUT=/tmp/sf212 node tools/felid.mjs 可重現三園，SPECIES 可填逗號分隔中文名。獨立 Vite 產物的九個 GLB 和 public 逐位元相同。Chromium WebGL2 SwiftShader 832×496 觸控模擬，從存檔選園及追蹤後驗近景 PBR 與頭部升降。[三園實景](felids-g2.jpg) 由上而下為虎、花豹、美洲獅。每列依序飲水、兩個覓食姿勢、進食、社交及巡遊。已檢視 18 幀，進食時口端與食臺邊緣可見間距，仍須連續近拍確認食物移到嘴邊的過程。坡上尾尖、幼體、追逃及 iPhone 真機亦待驗。

## 0.2.13 · 2026-12-30 · 底棲卵生鰩科

- 新母版限定菱形鰭盤、以雙側胸鰭傳遞波動的鰩科。胎生魟、有毒尾棘和大型蝠鱝的振翅式游動仍待另做。src/skates.json v1、src/skates.ts 設置圖鑑、池區需求、鰭盤成長及卵生參數。isBenthos 將鰩與貓鯊接入底棲照護和配對排程。鰩採獨立腹口位置、較深取食點與俯視特寫。
- tools/skate.py 的 RajiformAction 共 43 骨。左右各七組雙段胸鰭支條形成前後相位差，另有雙葉腹鰭、眼後噴水孔、五對腹鰓、腹口下顎、七節身尾鏈、近尾端雙背鰭。tools/skates.json 管理頭吻、眼位、鰭盤半寬、最寬處、後緣曲線、體高、棘刺取樣及動作相位。tools/skates.py 產背面平面圖集、凹凸及粗糙度，遠階取色到頂點。棘背鰩帶多列背棘與橫帶尾，波紋鰩的後緣較圓，斑點鰩的散斑不延伸到翼尖。
- 先看棘背鰩四幀，再執行 python3 tools/factory.py --family skate，變更九檔。近中遠三角形依序為棘背鰩 72,508／25,412／8,415，波紋鰩 69,648／23,592／7,375，斑點鰩 69,472／23,480／7,311。test/skate.py 回讀全數通過。檢查上下表面、父子鏈、開顎、噴水孔、胸鰭變形左右對稱及前後波與循環。近階胸鰭中段末端權重區的垂向峰對峰分別為體長 12.42%、13.03%、12.42%。三階均通過。累計 58 種候選、174 個 GLB、21 組母版、18 組跨種、0 種正式驗收。
- node test/skates.ts 通過 9 項。每種八種子配對、取消、產卵、重載與親緣，並驗證救援檢疫、放歸、乾地拒收、補料、幼體進食至成年和營收。棘背鰩原兩站長期讓道未配對，繁育示範池增設西側食臺。全物種舊測試未擴池，整合端已接入鰩科擴建。另將普通池擴至繁育池後，棘背鰩第 7,054 tick、斑點鰩第 5,722 tick 有成體因東岸缺貨飢餓。示範園增設東工作門後，三池共十二隻在預設種子幼體成年時健康均為 100。未變更既有存檔。
- test/factory.py 局部核對共三項。基準無重排，單改波紋鰩的鰭盤最寬位置只重排 undulata，共用 cavity.py 重排 58 種。test/skin.mjs 三階實載、跨家族製作表與錯誤動作拒收，test/sim.ts 全物種追蹤及頭骨焦點均通過。整體回歸由整合端另記。
- URL=http://127.0.0.1:3814 OUT=/tmp/sh213 node tools/skate.mjs。Chromium WebGL2 SwiftShader 832×496 觸控模擬，從存檔進各池並追蹤，以正常模擬時點檢查近階三張 PBR 圖、胸鰭垂向變化與進食升高。[三池畫面](skates-g2.jpg) 自上而下為棘背鰩、波紋鰩、斑點鰩。每列三個覓食姿勢及進食，共看 12 幀。獨立 Vite 建置的九個 GLB 與 public 逐位元相同。畫面拍於調整工作門前，未覆蓋後續配送動線、連續動態、腹口近拍、幼體特寫及 iPhone 真機。

### 綜合驗收索引
完成家族增量匯出與各園檢查後，依序執行 node tools/batch-park.mjs、node tools/breeding-batch.mjs、node tools/migration-batch.mjs、node tools/coverage.mjs。最後一步依 package.json 版號匹配三份紀錄、遊戲登錄、三階模型 SHA-256 與逐種缺口表，生成 [COVERAGE.md](COVERAGE.md)。若物種、家族、數量、實景路徑或檔案不符，先修正原始資料與測試。這只核對已記錄的驗收範圍，不能認定動作、美術或裝置驗收通過。

## 0.2.14 · 2026-12-30 · 雙列骨板劍龍類

- 新母版適用約四公尺、雙列小型背板及尾刺的四足植食類。沒有套用到背板大幅交錯的巨型劍龍或甲龍。src/stegosaurs.json v1、src/stegosaurs.ts 定義體長、眼位、育成與生態。isBeakedGrazer 讓劍龍類與小型角龍共用低位啃食的喙端定位、同高飲水、混養與植食照護。幼體縮低背板並收窄尾刺，眼瞼、頭部特寫與橫向追蹤另按劍龍比例調整。
- tools/stegosaur.py 產生 31 骨 ArmorAction。肩胛雙側關節、三段頸椎、四肢與趾部、七段尾鏈和喙顎獨立控制，骨板隨對應脊椎轉動。tools/stegosaurs.json、tools/stegosaurs.py 設定前後肢高差、胸腹、板寬與高度、成刺位置、肩刺、尾刺對數與張角、眼位、步幅和體色。釘狀龍由小板轉長棘，華陽龍前肢相對長，重慶龍的板中央加厚，尾端多一對向外後方伸的棘刺。近中階使用共用 pebble.py 的鱗片底色、法線與粗糙度，遠景烘入頂點色。
- 先導釘狀龍首次手動拉遠時中景模型取代了近景，舊網格的骨架已釋放。現在只對追蹤中的劍龍類按體長換算 LOD 距離，避免取景相同時大型個體過早失去細節。重看六幀後降低腕跗並縮窄足墊，再批次重製。未改其他物種的 LOD 門檻。
- node test/stegosaurs.ts 的九項均通過。三種各驗空地起步的發掘、考證、復育、檢疫、安置與禁止放歸，水域拒放、飲水與食臺、限制及允許混養、取消配對、孵育存讀、雙親、成長到成年、健康與營收。共用工作樹最初 workzonePanel.ts 及導覽欄位尚未接線，整合後 tsc --noEmit 及獨立 Vite 建置已通過。
- python3 tools/factory.py --family stegosaur 首批重慶龍三階因尾刺後伸超長而被驗證器拒收。固定兩側伸展量並減少末對尾刺向後分量，保留原長度差 0.15 m 限制，增加實際值診斷。重製後重慶龍近階包圍盒長 3.845 m，體長設定 3.78 m。只有新九檔進入 public。近中遠三角形各為釘狀龍 56,964／21,848／9,380，華陽龍 58,996／22,632／9,652，重慶龍 58,016／22,152／9,420。test/stegosaur.py 九檔回讀，檢核肩胛、頸椎及足趾權重、尾骨鏈與尾尖橫移、雙側尖刺、背高、前後肢交替、食臺和飲水高度，全部通過。累計 61 候選、183 個 GLB、22 組母版、19 組跨種、0 正式驗收。
- test/factory.py 局部五項通過。無變更全略過，更動華陽龍板高或重慶龍步幅只重排單一物種，更動共用 pebble.py 或 cavity.py 分別重排 6 或 61 種。test/sim.ts 全物種特寫焦點和追蹤構圖亦通過。
- test/skin.mjs 三階骨架實載、跨家族製作表與錯誤動作拒收三項通過。URL=http://127.0.0.1:3818 OUT=/tmp/end214 node tools/stegosaur.mjs 從存檔選示範園追蹤，核對 PBR 三圖、尾骨、取食和飲水時頭部降低。Chromium WebGL2 SwiftShader 832×496 觸控模擬，獨立 Vite 建置所用九個 GLB 與 public 逐位元相同。[三園畫面](stegosaurs-g2.jpg) 由上至下為釘狀龍、華陽龍、重慶龍。各列飲水、兩個覓食姿勢、進食及兩個社交時點。已看 18 幀，部分側景尾刺與觀景臺欄杆重疊，尚待多視角檢查淨空、連續轉向、幼體及 iPhone 真機。全回歸由整合階段另記。

### 0.2.14 批次驗證入口
完成單族匯出、登錄、實景和逐種缺口後，在專案根目錄執行 `npm run test:parks`。依序跑全物種示範園、繁育、遷園、模型雜湊與覆蓋表、代表性生命週期、雙狐園聯合值勤。tools/evidence.mjs 讀 package.json 的版本自動分檔，不需逐個改測試檔名。任一步失敗時停止，已寫入的報表不代表整批通過。個別重測仍可直接執行各腳本。這個入口不會啟動 Blender 或變更 public。

### 0.2.15 偶蹄牛科 · 2026-12-30

- 在原 26 組規劃中的偶蹄牛科先涵蓋長角羚。沿用鹿科的截面雕形、權重混合和眼鼻投影方法，改造胸肩、鬐甲和四肢。56 骨基礎上加左右永久角、四肢各 2 枚主蹄與 2 枚副蹄，尾鏈由四延長為六，合計 76 骨。原有 CC0 馬科動作重採樣，加入趾屈伸、尾帚與不同步頻曲線。這組不適用於厚頸、水牛角座或特殊跳躍步態。
- src/bovids.json 存物種鍵及體長、步幅、速度與費用，src/bovids.ts 接草食動物、生態色、妊娠及成長。tools/bovids.json 控制胸深、耳長、尾帚、蹄幅、頸鬃與角鞘長度和曲率。tools/bovid.py 依弧長及扭轉位移生成角心曲線，垂直切面漸縮，近中景有環紋。三種分別驗高直角、長後彎與螺旋外展。額斑、胸色和腿紋配合毛流 PBR，遠景烘入頂點色。雌雄均保留角，幼體逐步長角及褪去赭黃幼毛。
- 先導南非劍羚三階在 Chromium 追蹤視角實看飲水、兩個覓食時點和進食後，同族加入彎角劍羚與旋角羚。首次採樣時尾骨名稱前綴也選中非編號節點，改為只解算 1–6 節。先導近距構圖角尖貼近頂緣，僅對牛科調高追蹤中心。第一批彎角劍羚的弧角最高點 2.308 m 未過 2.31 m 下限，未寫入 public。保留曲度與門檻，按角鞘弧長修正至 1.382 個建模單位，近景最高點 2.321 m。
- python3 tools/factory.py --family bovid 重製成功，只有新九檔進 public。三種各為近 38,168、中 16,884、遠 7,554 三角形。test/bovid.py 在 Blender 4.3.2 回讀九檔，核對角根、主副趾與尾鏈的權重和父節點、行走抬足與低頭進食。累計 64 候選、192 GLB、23 組母版（原規劃 20 組、擴充 3 組）、20 組跨物種、0 正式驗收。
- node test/bovids.ts 十項通過。涵蓋空地救援、檢疫、放歸或安置、食臺補料、求偶取消、孕期存讀、親子、健康成長與營收。Babylon.js NullEngine 實載九檔，檢查角高、後彎、外展及雙性長角縮放。test/sim.ts 特寫焦點及全物種自動追蹤均通過。
- URL=http://127.0.0.1:3820 OUT=/tmp/bvfull215 node tools/bovid.mjs 經觸控開啟存檔及示範園，從實際遊戲模擬取得動作時點並在追蹤視角取樣，核對 76 骨、雌雄角及 PBR 三圖。彎角劍羚修正後以 SPECIES=彎角劍羚 在 3821 埠重跑。獨立 Vite 建置中九檔和 public 逐位元相同。[三園實景](bovids-g2.jpg) 由上至下為南非劍羚、彎角劍羚、旋角羚，每列飲水、兩幀覓食、進食。已看 Chromium WebGL2 SwiftShader 832×496 觸控模擬十二幀，側面角尖與林木容易疊色，另待連續轉身的淨空、幼體與 iPhone 真機驗收。
- test/skin.mjs 的 192 個三階骨架實載與警戒姿態、跨家族錯掛、動畫拒收三項通過。test/factory.py 局部六項通過。未變更和只改專案版本均零重排，改旋角羚扭轉幅度只重排 addax，改 dun.py、meshoptimizer、cavity.py 分別重排 15、18、64 種。完整回歸由整合階段另記。

tools/family-plan.mjs 由 tools/coverage.mjs 輸出原 26 組及額外形態覆蓋。未歸類的母版會中止彙整。npm run test:parks 末項加入 tools/quiet-study.mjs，三種羚羊各自以相同起始園況跑主題行銷、噪音與存讀三組對照，詳細限制見 QUALITY.md。

### 0.2.16 甲龍科尾槌型 · 2026-12-30

- 在原 26 組規劃的甲龍類，先涵蓋有骨質尾槌的低身四足家族。無尾槌的結節龍類需要不同末端。src/ankylosaurs.json 提供體長、步幅、速度、眼位和費用，src/ankylosaurs.ts 接照護、幼體及孵育，沿用角龍與劍龍的草食鳥臀類取食、低食臺和配對介面。遊戲內史前生物依推測重建，數值為代表個體及遊戲設定。
- tools/ankylosaurs.py 核對控制值，tools/ankylosaurs.json 設胸寬、尾槌長寬、顱角、骨甲高度與排數、側刺和尾柄骨突。tools/ankylosaur.py 延用截面曲線和眼鼻、喙部定位方法，改設低寬身軀、拉開肘距，甲片沿不同截面法線起伏。34 骨包含雙頸環定位、兩側顱角和肩胛、四節可彎尾基、尾柄和尾槌。槌體與尾柄剛性連動，依尾基左右擺動。pebble.py 產生鱗紋、法線和粗糙度，cavity.py 烘入局部陰影。遠景轉頂點色。
- 先做甲龍三階，進遊戲觀察六個時點。依畫面改成交錯骨甲、加寬肢體，為寬胸和尾柄、尾槌補接地陰影。靜立時尾槌仍然擺動，原世界中心線不能當作槌心。改用柄的局部橫軸量測左右展幅，保留兩側各大於體長 4% 的門檻。步態回讀發現前肢第 0 和 24 幀的趾尖高度差只有體長 2.22%，低於 2.7%。調整落腳相位及抬足高度後通過。
- python3 tools/factory.py --family ankylosaur 完成新九個 GLB。甲龍近中遠各 60,232／25,016／12,668 三角形，包頭龍 61,872／25,776／13,108，祖魯龍 58,592／24,256／12,228。test/ankylosaur.py 在 Blender 4.3.2 回讀九檔，核對關節權重、尾柄剛性、尾槌橫移、足趾支撐及喙尖抵達水面與食臺。累計 67 個候選、201 GLB、24 組母版（原規劃 21 組、擴充 3 組）、21 組跨物種、0 種正式驗收。
- node test/ankylosaurs.ts 十項通過。三種各驗空地開始發掘、考證、復育、檢疫、安置和禁止放歸，池塘拒放、混養與供食、配對取消、跨存檔孵育至成年及營收。NullEngine 實載三階模型，核對各物種尾槌相對寬度、幼體形變與成年釋放。test/sim.ts 全物種特寫焦點與自動追蹤通過。
- test/skin.mjs 的 201 份骨架實載和警戒、跨家族掛載及錯誤動畫拒收三項通過。test/factory.py 局部五項通過。無變更為零重排，改祖魯龍尾柄側棘或包頭龍步幅僅各重排該種，pebble.py、cavity.py 異動分別重排 9、67 種。
- URL=http://127.0.0.1:3823 OUT=/tmp/ankfinal216 node tools/ankylosaur.mjs 可重測。按 SPECIES 選擇單一中文名稱逐園檢查，從存檔、示範園、追蹤取得實際模擬時點，核對尾槌骨、三張 PBR 貼圖和頭部起伏。Chromium WebGL2 SwiftShader 832×496 觸控模擬，獨立 Vite 建置中的九個 GLB 與 public 逐位元相同。[三園實景](ankylosaurs-g2.jpg) 由上至下為甲龍、包頭龍、祖魯龍。每列飲水、覓食兩幀、進食與社交兩幀。已檢視 18 幀。飲水及部分側視角的尾槌和觀景臺欄杆重疊，需多角度核對實際淨空。骨甲仍偏規律，幼體連續轉向、接地及 iPhone 真機亦待驗。全回歸由整合階段記錄。

### 0.2.17 鴨嘴龍科 · 2026-12-30

- src/hadrosaurs.json 與 src/hadrosaurs.ts 定義三種群居植食候選的個體體長、速度、步幅、眼位、照護、配對及孵育。沿用有喙植食動物的飲水和食臺接點。tools/hadrosaurs.json 與 tools/hadrosaurs.py 分別控制顱冠類型及尺寸、喙寬、肩臀高差、背脊、腰身、姿態、尾擺與斑紋，並驗證每種頭冠的尺寸範圍。具喙低位取食與靜止時短暫抬前肢屬推測動作，本批未涵蓋高速雙足奔跑。
- tools/hadrosaur.py 共 38 骨。臀高於肩，九節長尾、肩胛、可動的前肢第五指、承重的聯合三指、後肢跗關節與三趾。鱗紋跨背脊及尾基，喙緣與齒骨分離，頸部和顎骨共同控制進食與飲水。幼體依成長調整冠長、頸部及腰身。長尾和遠視角由專用接地投影與追蹤距離適配。
- 首次匯出後足跗關節建立順序造成 KeyError，改為先建立關節再接父子。副櫛龍初版費用 1,288 使既有 6,000 元示範園只能安置單隻，經核對園舍及雇員支出後改為 1,195，保留既有福利、園舍開銷和其他物種費用。先導三階回讀、六幀遊戲實景後提高行走頭姿、調整足墊和背脊。進食時前方屋簷遮擋，後續改變取樣角度，原鏡頭遮擋列入待驗。
- Blender 4.3.2 執行 `python3 tools/factory.py --family hadrosaur`，三種各為近中遠 50,048／16,083／6,068 三角形。test/hadrosaur.py 回讀九檔，核對骨架、冠形、足趾支撐、飲水及食臺高度。相同拓撲和骨名讓成長與姿態可共用。累計 70 種候選、210 GLB、25 組母版（原規劃 22 組、擴充 3 組）、22 組跨物種，正式驗收仍為 0。
- 批量驗收時副櫛龍背向食臺。成年個體的喙尖離軀幹超過一格，提前扣除完整身長偏移使最後一段路徑反向。src/view.ts 以 billApproach 將最後一段的偏移限制在格距 92% 內，抵達後用原本的 biteStance 補足實際喙長，不改權威位置、耗糧或動畫時序。
- `node test/hadrosaurs.ts` 11 項通過。三種分別從空地研究、發掘、復育、檢疫、安置、阻止放歸，檢查池塘拒放、共棲及領域、照護、配對取消、跨存檔孵育、幼體自主飲食至成年及營運。NullEngine 載入九檔核對後伸長冠、拱冠和寬喙的相對尺寸，以及各階幼體與成體形變釋放。另驗兩種比例從四方向接近食臺，取食姿勢的喙尖水平誤差在 10 公分以內，尚非逐幀足部滑移測量。
- tsc --noEmit、test/sim.ts 全物種特寫焦點及自動追蹤兩項通過。test/skin.mjs 三階警戒骨架實載、製作表和錯誤動畫拒收三項通過。test/factory.py 局部五項通過，無變更為 0，修改副櫛龍冠參數或埃德蒙頓龍步幅僅該物種重排。pebble.py、cavity.py 異動分別影響 12、70 種。
- 以 `URL=http://127.0.0.1:3826 OUT=/tmp/hadfix217 node tools/hadrosaur.mjs` 重測，可用 SPECIES 指定中文名稱。獨立 Vite 建置的九檔和 public 逐位元相同，Chromium WebGL2 SwiftShader 832×496 觸控模擬，按存檔、示範園和追蹤，以權威模擬狀態取樣，核對近階、頭冠骨、三張 PBR 貼圖及頭部起伏。[三座示範園](hadrosaurs-g2.jpg) 依序為副櫛龍、冠龍、埃德蒙頓龍。每列飲水、覓食兩幀、進食、社交兩幀。已檢視 18 幀，三者均朝向有飼料的食臺低頭。尾端與觀景台及屋簷在側面與飲水視角仍有重疊，待多角度檢查淨空，亦需驗證尾擺轉向、幼體接地、坡地接觸、連續幀及 iPhone 真機表現。

### 0.2.18 蹠行熊科 · 2026-12-30

- src/bears.json 設定體長、步幅、速度、價格及史前標記，src/bears.ts 提供照護、獨居空間、妊娠、育幼及毛色。src/foxes.ts 增設 isDenMammal，讓三種熊與犬貓共用哺乳、育幼和眼瞼、耳部警戒介面，isDigitigrade 仍只辨認趾行動物。棕熊在風險管理混養時可追逐鹿類，亞洲黑熊及洞熊使用植物食臺並與異種隔離。棕熊與亞洲黑熊走救援路線，洞熊需發掘、考證及復育，不可放歸。
- tools/bears.json 控制腰圍、肩隆、前額、耳廓、吻部、頸毛、掌寬、爪長、毛色、護毛長度與落足相位。tools/bear.py 獨立建立 51 骨。脊柱帶動頸部、雙耳、短尾、口鼻。各肢由肩帶或骨盆帶、上下肢、跟、掌及五個可動趾構成。在骨架空間計算支撐期、抬足期的位移與角度，反算局部變換。沿用 248 幀動作時間軸，含兩種步態、待機、銜食與飲水。共用毛流貼圖與原創守護毛幾何，遠階保留頂點色。這組骨架尚未處理後足站立、攀樹、掘土或冬眠動作。
- 先做棕熊三階。初次回讀用第 0 幀當週期起點，實際 GLB 第 1 幀才開始，首尾比較改依 1–49 和 51–99 幀。遊戲初次出現 Missing shadow joint body，補入頸肩及四掌接地投影，依蹠骨位置接入落足支撐。先導六個時點可見肩峰過尖及吻部偏亮，批次輸出前加密肩部截面，調整眼、耳、爪、毛色和低頭前伸量，烘入環境遮蔽。
- 早測亞洲黑熊幼體成年前健康降為 0，洞熊預留成年空間時少一格。亞洲黑熊示範園在西側加水岸和第二方向的供食點，洞熊示範園縮小池塘東界。維持成長、健康及空間門檻。調整後三種幼體可自行飲食至成年，終值健康 100。
- `python3 tools/factory.py --family bear` 在 Blender 4.3.2 只重建三種。近中遠三角形分別為棕熊 51,585／20,646／9,186，亞洲黑熊 51,749／20,657／9,186，洞熊 51,219／20,554／9,186。tools/lint.mjs 核對 51 骨、每趾動作及 PBR，test/bear.py 回讀九檔驗證全掌及前趾接地、兩種步態抬足與循環、吻部飲水與進食落點。近階、中階和遠階骨骼與動作相同。累計 73 候選、219 GLB、26 組形態母版（原規劃 23 組、額外 3 組）、23 組跨物種，正式驗收 0。
- Vite 獨立建置並比對測試站與 public 九份 GLB 位元相符。node test/bears.ts 共 11 項通過，驗證異種隔離、棕熊與鹿追逐及分流、照護、扣料、取消配對、跨存檔妊娠及育幼至成年、營運、救援和史前復育路線。NullEngine 實際載入三階模型，比較五趾接地、耳高、吻長、高額和淺色胸斑、頭尾年齡縮放與幼獸體型還原。test/sim.ts 特寫焦點與自動追蹤兩項通過。
- test/factory.py 局部四項通過。無變更為零重排，改動亞洲黑熊耳廓僅該種重排。dun.py 異動重排 18 種共用毛流動物，cavity.py 異動重排 73 種。test/skin.mjs 三階警戒骨架實載、跨家族契約及錯誤動畫拒收共三項通過。
- `URL=http://127.0.0.1:3829 OUT=/tmp/bear218 node tools/bear.mjs` 可重測，用 SPECIES 指定中文名稱逐園操作。Chromium WebGL2 SwiftShader 832×496 觸控模擬，經存檔、示範園、追蹤，讀取權威時點並逐一核對近階趾骨、三張 PBR 貼圖、飲水時低頭、行走抬頭及進食頭位。[已檢視三園 18 幀](bears-g2.jpg)，由上至下為棕熊、亞洲黑熊、洞熊。各列依序為飲水、覓食兩幀、進食、社交兩幀。可見亞洲黑熊的大耳和淺色胸斑、棕熊魚餌及另兩種的植物食臺。側面低頭時頸肩折線、遠階毛流與轉向滑移仍待改善及連續動態驗證。尚未驗證 iPhone 真機。

### 0.2.18 · 指定物種與批次回復

- `python3 tools/factory.py --plan --species 棕熊 --species leopard` 接受中文登錄名或資產鍵，多次指定同一種只排一次。家族和物種同時指定時須匹配，未知名稱拒收。使用 `--force` 忽略所選物種的快取，加 `--check` 僅在暫存區重建比對。本次強制重建棕熊的三階模型，輸出檔案差異為零。
- 保留全登錄契約，限定家族／物種時只對指定輸出做過期檢查。同一次計畫共用來源摘要，製作後重新讀入來源。實際發布前仍對組合後的完整候選庫執行 lint。
- tools/promotion.py 先備妥新清單與每個被取代檔案的硬連結備份。若另一批已改清單則拒絕覆蓋。寫入報錯時依相反順序回復已取代檔案，移除本批新建檔案。test/promotion.py 驗證成功、並行修改與最後一份清單寫入失敗。每檔分別替換，無整庫瞬間切換保證。
- 作業系統突然終止時可能留下 .factory-recovery。下一批會停止寫入，應先核對 targets.json、原檔備份、兩份清單和實際雜湊。確認沒有進行中的製作並完成回復後，再將回復目錄移出專案。需支援同檔案系統的硬連結。
- 亞洲黑熊混齡園完整回歸發現收入不足，約 11,000 tick 三臺皆空。沿用既有展區做法，在北側步道增加觀景臺供實際遊客觀賞，重新驗證 13,200 tick，兩隻健康 100，結餘 $3,118。先導圖攝於增設側臺前。

### 0.2.19 長鼻目 · 2026-12-30

- src/elephants.json 保留三種體長、步幅、速度、價格及史前標記。src/elephants.ts 接上群居草食系統，獨立指定棲地面積、岸邊、育幼、妊娠、林草、毛色與食性。棕熊與其他掠食者的可追逐清單排除這批大型象。長毛象使用生物研究所發掘、考證及復育流程。示範園計入側觀景臺、外加食臺和西岸水格。首次配對長毛象預留成年空間少兩格，改以三象園實際可用面積推算南界，保留原福利及經濟門檻。
- tools/elephants.json 控制肩隆、背線、額頂、耳廓、牙長、彎度、皮毛、腳掌、趾甲數量和步態相位。tools/elephant.py 以體素融合建立軀幹、柱狀四肢和頭顱。50 骨含鼻根與十二節可動象鼻、兩段耳骨、左右象牙與四節尾。獨立鼻節依取食時點沿下垂曲線與上捲弧線移動，從食臺取料後捲向下唇，喝水時鼻端留在水面。生長中抵銷頭部放大對長鼻觸地距離的影響。牙長依性別和成長改變，亞洲母象只保留短牙根。
- 現代象用 tools/wrinkles.py 的週期性細紋和皺褶貼圖，長毛象用 tools/dun.py 毛流貼圖與幾何毛束。全族再由 tools/cavity.py 烘入局部遮蔽。兩條貼圖路線分開計算來源雜湊。體長、甲片、色素和育幼數值為代表體態和遊戲設定，未模擬全部地域亞型。
- 先製作非洲草原象並在遊戲追蹤實測。首次改變近景角度時模型在一般草食獸的距離門檻切到較遠 LOD，調整 src/view.ts 的長鼻象載入距離使其隨體長變化。檢視代表照後修正耳殼厚度及表面方向。重製此族用 python3 tools/factory.py --family elephant，單種可用 --species asian-elephant。Blender 4.3.2 的 test/elephant.py 回讀 GLB 檢查兩種步態、四掌著地、鼻端落差、骨鏈、蒙皮和 LOD 尺寸。另跑 node test/elephants.ts 檢查引進、檢疫、放歸條件、補料、妊娠、存讀、成長、親緣、收入及不同年齡和性別的長牙。

### 異常中斷後重用匯出草稿
選用 `python3 tools/factory.py --family elephant --resume`。首輪也須加 --resume。每個物種每個 LOD 僅在 generated/drafts 留一份本機草稿，匯出結束先重算輸入簽章。恢復僅適用已完成匯出的檔案，不能救回中斷時尚未寫入的產物。若材質、生成器、物種參數或 Blender 版號使物種簽章改變，或草稿不完整，重新匯出。--force 和 --check 都略過草稿讀取。草稿限本機信任的工作區，不匯入外來快取。
草稿不會直接進 public。恢復後仍核對全庫、重匯對應骨架、驗證動作和輸入、檢查並行變更後才整批寫入。無需隨遊戲發布 generated。用 `python3 test/draft_cache.py` 查核截斷及輸入異動，用 `python3 test/retry_batch.py` 在隔離副本故意讓 Blender 重匯測試中止，再從同一份來源復原。
- 首批長毛象的遠近寬差 0.130 超出 0.121 的家族資產門檻，工廠拒絕寫入。降低護毛偏離皮面的角度，寬差降至 0.089。三種九檔回讀通過。近中遠三角形分別為非洲草原象 69,317／30,299／12,580、亞洲象 72,576／32,177／13,432、長毛象 78,631／33,583／13,432。跨期存讀、成體與幼體同園至成年三項通過。累計 76 個可玩候選、228 GLB、27 組形態母版（原規劃 24 組及額外 3 組）、24 組跨物種、0 種正式驗收。
- 長鼻象專項 10/10、全物種特寫及橫直向追蹤 2/2。test/factory.py 局部五項通過。未改動排程為零，修改亞洲象輪廓只重製一種，修改皺紋貼圖重製兩種，修改 dun.py 重排 19 種，修改 cavity.py 重排 76 種。
- URL=http://127.0.0.1:3832 OUT=/tmp/elephants node tools/elephant.mjs，在 Chromium WebGL2 SwiftShader 832×496 觸控模擬，透過存檔、示範園、追蹤取樣。可設 SPECIES 逐種執行。核對近景、材質載入、鼻端高度與升降，九個 GLB 和 public 逐位元一致。[三園實景](elephants-g2.jpg) 由上至下為非洲草原象、亞洲象及長毛象，各取飲水、覓食兩幀、取料、捲鼻及社交。已檢視 18 幀，可見耳廓、背線、象牙和毛色差異。長毛象及非洲草原象的牙在部分角度遮擋鼻端，近景耳根和腿肩線仍偏圓。這些實景是模擬時點快照。食物接觸的連續軌跡、幼體動作、斜坡足掌、近身象牙淨空及 iPhone 真機待驗。

### 0.2.20 長頸蜥腳 · 2026-12-30

- src/sauropods.json 提供三種史前復育資料、體長、步幅、抬頸高度及取食距離。tools/sauropods.py 驗證與 tools/sauropods.json 的對應，為每種產生有獨立種子與條帶密度的鱗紋。tools/sauropod.py 重用象類體素融合及柱狀四足的控制方法，另建前掌、爪、軀幹、頸部、頭顱及尾部。有 55 個變形骨，含 12 頸節及 16 尾節，骨節為動畫分段。高肩長頸的歐羅巴龍、寬身的馬扎爾龍及低頸雙列神經棘的阿馬加龍分別設定前後足相位、臀肩差、尾長、顱頂和暖冷斑紋。俯身用曲線重排頸節、保留下頜動作，吃料及飲水使用不同吻端高度，警戒旋轉分散至頸部與尾根。
- 先以歐羅巴龍回讀。尾部下垂超出原本依高度劃分的臀部蒙皮，造成後段尾節沒有權重，改以後肢後緣外的尾軸判斷。首次量測飲水吻端高度達 1.131，發現行走循環的足部抬升變數覆寫頸高。分開後重製，三階休息、進食與飲水的吻端高度約 4.291、0.112 和 0.031，單位為模型本地座標。變更製作來源後終止先前試作批次，以 python3 tools/factory.py --family sauropod --resume 接續。單種可指定 --species magyarosaurus。
- 用 test/sauropods.ts 測從空地發掘、復育、檢疫、入園、補給、求偶、孵育、重載、家譜、收入和成長。阿馬加龍初版第 10,238 tick 仍有餘款 3,482、三臺均有存料，幼體在西岸附近覓食時飢餓達 90.026。依既有示範園的支線食臺配置於西岸增設一臺，保持健康與營運數值規則不變，幼體至成年健康 100。三園混齡跨期與存讀 3/3 通過。家譜將長頸蜥腳獨立標示為孵育，守護行為為遊戲推測。
- Blender 4.3.2 回讀九檔，核對頸尾骨蒙皮、頸節父子鏈、兩段步態、四掌、吻端落點和 LOD 尺寸。歐羅巴龍近中遠三角形 65,688／28,108／12,496，馬扎爾龍 65,296／27,920／12,404，阿馬加龍 73,080／31,852／14,416。共用 lint 覆核 237 GLB。累計 79 個可玩候選、28 組形態母版（原規劃 25 組及額外 3 組）、25 組跨物種、0 種正式驗收。長頸蜥腳專項 10/10。test/factory.py 局部 4 項通過，未更動無重排、只改馬扎爾龍尾長僅重排該種、修改 cavity.py 重排 79 種、修改 pebble.py 重排共用鱗紋的 15 種。
- 橫向自動追蹤原本在長身阿馬加龍上縮放過快，歐羅巴龍初版手動近拍也發現成體仍按原始 11 單位長度呈現。修正 src/view.ts 對成年個體的場景縮放及步幅換算，追蹤距離以成年體長及成長比例計算。src/portrait.ts 設定長頸蜥腳的橫向最小距離。全物種特寫及自動追蹤 2/2 通過。tools/sauropod.mjs 同步檢查場景縮放；社交起點先播放 4 tick 前置動作，防止跳接後讀到進食姿勢。
- URL=http://127.0.0.1:44812 OUT=/tmp/sau220final node tools/sauropod.mjs。以 Chromium WebGL2 SwiftShader 832×496 觸控模擬從存檔進入示範園、追蹤，使用模擬狀態取樣，核對場景縮放、近階骨架、三種材質貼圖及頸部升降。測試網站使用獨立 Vite 建置，九個 GLB 與 public 逐位元一致。[三園實景](sauropods-g2.jpg) 由上而下為歐羅巴龍、馬扎爾龍、阿馬加龍。每列飲水一幀、覓食兩幀、進食兩幀、社交一幀，已檢視 18 幀。可見歐羅巴龍的高頸俯至水岸及食臺、馬扎爾龍的寬厚軀幹及斑紋、阿馬加龍成列頸棘和長尾。部分觀察角度可見尾部與欄杆投影重疊。連續轉向、長尾淨空、幼體細節、實際吻端取料軌跡與 iPhone 真機待驗。
- 全庫繁育批次原本在第 2,670 刻才觀測到阿馬加龍進入孵育，晚於 test/sim.ts 的 2,000 刻要求。實測六個草地引進點，兩點在育成期末有親獸受損。將新示範園雄獸引進點由食臺交會處移到南岸，與雌獸分岸，未改舊檔、配對規則或動物數值。第 1,006 刻孵育，第 2,246 刻出生。test/sauropods.ts 同步收緊至 2,000 刻，讓小批測試即可抓到延誤。

### 0.2.21 攀爬靈長類 · 2026-12-30

- src/primates.json 登錄現代候選臺灣獼猴、日本獼猴及獅尾獼猴。src/primates.ts 接上陸地群居、照護和育幼資料。沿用草食展區的共用植食臺、林草和補給，照護顯示雜食。每個物種示範園依一般建造流程在西南岸 141 格設置攀架，計入建造支出。test/primates.ts 測從空地救援、檢疫、放歸資格、無架拒收、設架後安置、補料、妊娠、存讀、親子、收入與幼體長成。三種模擬 9/9。
- tools/primates.json 的個別參數包含顱面長度、體圍、耳寬、尾長、臉色、頰鬃、掌寬、護毛長度和前後肢步態相位。tools/primate.py 取用原創蹠行四足的骨鏈及體素製法，另建猴體、眼眶、顴部、頰鬃、五指掌和八節尾。58 骨 Scansorial 含兩段移動、待機、取食、飲水及向上攀爬。每圈上升 0.51 公尺，下降逆播，著力段手足與上升位移互相抵銷。柱面離角色根點 0.32 公尺，掌心軸向距離約 0.291 公尺。前後肢對側抓握，掌指放鬆後抬升。肘膝朝不同方向彎曲。
- 先輸出臺灣獼猴近階，在 Blender 4.3.2 回讀。test/primate.py 檢查 20 指、尾節及腳掌權重、步態循環、攀爬至少兩處掌部支撐、抓握時垂直位移、頭胯高差及吻端落點。執行 python3 tools/factory.py --family primate --resume 重製。單種可改用 --species japanese-macaque。從第一次遊戲取樣發現俯身時頸背拉長和尾端局部紅色，第二批同步屈肩、屈肘、降低軀幹及縮短吻端前伸，將尾毛與臀部的材質分開。修正時的 Python 縮排錯誤被匯出器拒絕，保留第一批成品，調整後再製。
- Blender 4.3.2 最終回讀 9 份三階成品，近 51,258–51,370、中 19,725–19,764、遠 8,302 三角。test/factory.py 定向驗證未變更、僅日獼尾長、共用動物生成工具、全域依賴四例，分別需要重建 0、1、22、82 種。全庫 246 GLB、82 種可玩候選，原訂 26 類各有代表，另 3 類擴充，合計 29 類中 26 類有跨種成品，0 種完成正式驗收。
- 初次 Babylon NullEngine 量到攀爬首尾掌位差約 0.036 公尺。GLB 首個採樣在 1/30 秒，Babylon 從零計時。src/view.ts 和 test/primates.ts 以 `clip.to * (key + 1) / 299` 取樣 Scansorial，其他動作庫的時序不變。三種三階首尾掌差均小於 0.003 公尺，並驗證指節父子、尾椎、幼年頭尾比例。test/primates.ts 共 10 例通過。test/sim.ts 抽驗三種幼體長成、全庫頭骨特寫及橫直向追蹤，5/5。
- [實景三列](primates-g2.jpg)依次為臺灣、日本、獅尾獼猴。靜態站啟動後執行 `URL=http://127.0.0.1:44829 OUT=/tmp/prim221c node tools/primate.mjs`，可加 `SPECIES=臺灣獼猴` 選單種。Chromium 832×496、觸控模擬、WebGL2 SwiftShader，從存檔選物種園再追蹤。依正常模擬取得飲水、覓食、進食、兩次上攀、高臺觀望、下攀、落地移動共 24 格。檢查成年比例、三張 PBR 貼圖、抬頭、至少兩個掌位伸向立柱、上升和落地。取樣站與最終 9 GLB 逐檔相符。回看第二批，俯身時頸部拉伸減輕，長尾恢復毛色。立柱會擋住遠側指尖，仍須連續檢查每次交替抓握、胸腹與柱面、轉臺及幼體淨空。此處僅記動作抽樣，連續畫面與 iPhone 實機另驗。

### 0.2.22 · 長尾貓科的收腹、寬掌和長尾 · 2026-12-30

- 按 GDD 現代貓科規劃，沿用 Stalk 趾行四足母版 59 骨，先在 tools/felids.json 給定比率與斑型。tools/felid.py 在保持背線下改變腰腹截面，前足與後足分別保留掌墊與趾列。獵豹有緊腹、較細的四肢、黑色淚線、實斑與較平舉的尾根。雪豹的厚頸、寬足、蓬尾和護毛對應山地體態，體側破環在腿部轉為小斑。兩者的步相、步幅、尾椎彎曲和擺動各自設定。雪豹的綁定全長取 4 公尺，縮放和鏡頭跟隨同步使用這個長度。tools/lint.mjs 檢查其三階全長誤差小於 0.06 公尺，其他貓科沿用舊尺度。
- src/felids.ts 及 src/felids.json 共用趾行掠食者照護、遺傳、幼體、食臺、居地與捕食系統。圖鑑可閱讀兩種動物的適應差異。node --test-name-pattern='獵豹|雪豹' test/felids.ts 8/8，包含池塘拒收、飲水與進食、領域與捕食、分流、妊娠重載、親子與成年、空地開始救援檢疫、放歸與安置。
- `python3 tools/factory.py --family felid --resume` 以 Blender 4.3.2 產出五種三階。第一輪雪豹遠階尾巴前段近乎等徑，減面後尾椎 tail_3 沒有權重大於 0.15 的頂點，test/felid.py 中止寫入。調整雪豹尾毛截面增厚係數 1.927 → 1.712 後，12 份暫存命中，只重做 3 份。回讀 15 份均通過步態、尾椎、足部、取食和飲水驗證。原有 9 份逐位元相同，新增近／中／遠階獵豹 64,135／26,322／9,160、雪豹 63,884／26,251／9,160 三角。全庫 84 種候選，252 GLB，正式驗收 0 種。
- test/factory.py 定向驗證 4 例。未改動、花豹尾彎、雪豹尾徑、共用 felid.py 變更時分別排入 0、1、1、5 種。單種可用 `python3 tools/factory.py --resume --species snow-leopard`。test/felidShape.ts 在 Babylon NullEngine 讀取 6 份新模型，驗證尾長、尾徑、掌寬、腰腹和步相都有差異。test/sim.ts 定向跑兩種幼體長成、全庫頭骨特寫和自動追蹤，4/4。
- `URL=http://127.0.0.1:44840 SPECIES=獵豹,雪豹 OUT=/tmp/felids222 node tools/felid.mjs`，以 Chromium 832×496、SwiftShader WebGL2、觸控模擬，經存檔、物種園、追蹤，在同一模擬擷取飲水、兩個覓食步相、進食和兩個社交／巡遊步相。[首列獵豹，次列雪豹](felids-0222.jpg)。兩者近階 PBR 三張貼圖、抬頭與俯身檢查通過，兩組成品與實景站逐檔一致。回看可辨腰線、足掌、實斑與環斑、粗尾和跨步差異。進食時嘴靠食臺邊緣，仍需補食物到口的過程、近距離顱面、奔跑追獵和坡面落足連續驗收。抽樣無法判定 iPhone 效能。

## 0.2.26 · Stalk 第六段
保留前五段。src/felids.json 的 gallop 表示母版座標每循環的前進距離（2.5–3.25），會影響個別物種快取、足端反解及顯示端步相。調整單一物種後以 python3 tools/factory.py --plan 核對範圍，再用 python3 tools/factory.py --family felid --resume 匯出三階及更新雜湊紀錄。修改共用曲線須重驗全族。更換已發布動畫時同步更新 src/view.ts 的 gait 查詢版本以避免舊快取。
執行 python3 test/factory.py 核對增量失效範圍、node tools/gallop-check.mjs 核對三階動作，按 [實景程序](gallop-0226.md) 觀察追逐。骨端位移檢查不能替代掌墊接地目視。

### 0.2.54 · 鹿科與北極狐的季節層
保留三階 antler_l／antler_r 角根及 neutralUV.equid 中性材質取樣，季節不另匯出模型。src/moult.ts 從園區時鐘與護照來源編號推導角長和毛色，src/markings.ts 將季節加入既有幾何快取索引，沿用骨架和 UV。鹿科母版變更後跑 node test/cervids.ts，永久角對照用 node test/bovids.ts。製作與設備限制見 [驗證紀錄](moult-0254.md)。

### 0.2.61 · 底棲鰩科擴至五種

沿用 43 骨母版。src/skates.json 管物種鍵和游速，tools/skates.json 管幾何、背棘、振幅與種子，tools/skates.py 管背面圖案。src/skates.ts 和 src/fieldGuide.ts 分別接入繁育照護和辨識。執行 node test/skates.ts 檢查鍵值、學名、相對鰭盤比例與玩家流程。比例檢查可抓出只縮放、改色或誤用同一份參數，實際形態仍需回看。

共用表皮演算法變更用 sh tools/export.sh --family skate --resume。這次五種回匯，三種既有成品逐位相同，只新增六檔。再次執行 sh tools/export.sh --family skate --plan 為空。單種資料調整可用 sh tools/export.sh --species brachyura --plan 確認範圍，再改用 --resume。建置後啟動 vite preview，用 URL 指向該站，執行 FISH=金斑鰩,藍眼斑鰩 node tools/skate.mjs。

### 0.2.68 · 魚龍擴至五種

用 src/ichthyosaurs.json 的 asset 串接 tools/ichthyosaurs.json 形態參數，src/ichthyosaurs.ts 登錄換氣、眼鼻位置、成長與福利，src/fieldGuide.ts 登錄圖鑑。用 python3 tools/factory.py --species leptonectes --species hauffiopteryx 產出六檔，重跑 --plan 核對快取。node test/ichthyosaurs.ts 逐組比對五項形態比例、推進參數與眼鼻定位，避免只改尺寸或顏色。[實景與繁育驗證](ichthyosaurs-0268.md)。

### 0.2.71 · 量產清單與發布版本

完成增量匯出後同步 docs/build-inputs.json 與 public 中異動的 GLB。工具 tools/rig-urls.mjs 要求每筆有近、中、遠三個輸出。npm run build 逐檔驗證 SHA256，將相對路徑與摘要前 16 碼寫入 era.js，取代 0.2.26 貓科手動 gait 參數。更改工廠腳本但輸出位元組相同時沿用原網址。日常建置不呼叫 Blender。重新匯出後重啟 Vite 開發伺服器以更新對照表。

執行 node tools/verify-static.mjs 核對 dist，再以 node tools/rig-cache.mjs 驗證子路徑與重開園區。清單與 GLB 不符時先恢復同批輸出或重做受影響物種，避免只為通過檢查而覆寫摘要。[驗收紀錄](rig-cache-0271.md)

### 0.2.76 · 四鰭母版擴至五種

python3 tools/factory.py --species microcleidus --species eoplesiosaurus 僅更新兩種的三階成品。以 python3 tools/factory.py --plan 核對快取。node test/plesiosaurs.ts 檢查頭骨對應的眼鼻定位、肩胯、軀幹、前後鰭比例與拍動相位差。node tools/batch-park.mjs 現在也檢查每種一般園及繁育園的開局預算、雇用與引進數量，避免因引進費或造價超出預算，只有部分動物入園卻未報錯。[實景和經營](paddles-0276.md)

## 0.2.93 · 坡地足掌檢查

象、熊與蜥腳類保留 Blender 局部 +Z 足底朝上、前後肢 Upper → Lower → Heel → Foot 的原始關節與權重。src/plant.ts 在既有足鎖後使用體型縮放後的掌半徑取樣地形，按腳掌高度釋放傾角校正。其他骨架須先確認局部座標、承重關節、腳掌尺寸與骨架節點，勿只靠物種名稱套用。更改體型或重定向後可用 [量測程序](stance-0293.md) 重跑，記錄最深穿地與整體離地，並另核對象鼻、尾端、膝蓋及踏步動態。

## 0.2.96 · 關節原點與動作過渡

六組恐龍匯出的骨骼有局部位置軌，重定向須同時保留平移和四元數。近、中、遠三階同名關節須有一致的局部座標與父子關係。新骨架採用前檢查 src/plant.ts 中 translatedRig 的節點辨識、三階切換與停步後接續進食，勿將飛行翼膜或其他有專屬時序的家族直接納入。[18 種契約及六種實景](transition-0296.md)

## 0.2.104 · 2026-12-30 · 第二批尾推滄龍類

[製程與實景](mosasaur-02104.md)。使用 --species halisaurus --species ectenosaurus 只生成六檔，沿用既有 27 骨、ScullingAction 與材質製程，未改母版。src/mosasaurs.json、tools/mosasaurs.json 與 src/mosasaurs.ts 分別保留執行資料、解剖及材質來源、生命週期及照護。src/fauna.ts 和 tools/contract.mjs 沿用家族登錄。test/mosasaurs.ts 新增跨物種的形態參數去重及頭部定位檢查。tools/reef.mjs 可使用逗號分隔 FISH 批次，拒絕空值項、重複和不在所選家族的名稱。Blender 回讀和遊戲實景仍須獨立驗證。

### 0.2.107 · 高齡材質回歸

近中遠 LOD 共用綁定姿勢的區域遮罩。讀 Geometry 的 position 緩衝，這兩族的前方向是 +X、高度 +Y，側向為 Z 軸，與套用根節點變換後的方向不同。獼猴還原至雕塑座標時乘 4，象使用原尺度。中性 UV 不參與染色。新增家族時核對 tools/silver-check.mjs 的局部範圍、個體隔離與快取釋放，另跑 tools/coat-budget.mjs 檢查基底和幼體。見 [六種近鏡](elder-02107.md)。

### 0.2.110 · 長尾翼龍 3 → 5

沿用 49 骨母版。src/pterosaurs.json 控制遊戲尺度和移動，tools/pterosaurs.json 控制翼弦、尾長、齒列、色帶及振翅。src/pterosaurs.ts 登錄育幼資料，src/fieldGuide.ts 補充推想範圍。先用 python3 tools/factory.py --plan 核對，再以 --species scaphognathus --species campylognathoides 指定兩種，只有六個 GLB 變更。node test/pterosaurs.ts 比對各階長度、翼展與相對翼展的吻尾及翼膜骨長，防止誤用同模型或遠景比例跳變。實景工具可傳 SPECIES=掘頜龍,曲頜形翼龍 篩選。見[實測](cliff-02110.md)。

### 0.2.111 · 飛行動物的食臺接觸

先跑 node tools/wing-meal.mjs。讀取實際三階骨架和動畫，分成體、半成長與幼體檢查餌魚網格最低點和抬升，不需要啟動瀏覽器。再把 URL 指到建置預覽、OUT 設為輸出目錄，執行 node tools/talon.mjs（叼魚）或 node tools/raptor-sip.mjs（飲水）。可用 ONLY=scaphognathus,campylognathoides 指定局部回歸，共用變更不設 ONLY。tools/pterosaur.mjs 的第一張改取飲水第 14 步。見[實測](wing-meal-02111.md)。

### 0.2.113 · 短頸澤龜 3 → 5

tools/terrapin.py 為北美地圖龜和佛羅里達紅腹龜加入甲緣、頭紋、盾片與腹色分支。python3 tools/factory.py --species mapturtle --species redbelly 生成六檔。因共用腳本變更，另以 --family terrapin 補驗三種既有成品，九檔內容未變。--plan 回報 96 種無待建。node test/terrapins.ts 新增三階模型的相對體高及足展差異驗證。SPECIES=北美地圖龜,佛羅里達紅腹龜 可篩選 tools/terrapin.mjs 取樣。[實景與限制](marsh-02113.md)。

### 0.2.115 · 加強餐登錄

src/trayMenu.ts 的 meals 依 rigContract 的 family 給預設配方。跨食性的熊、澤龜及二疊紀母版設為 null，逐種在 individual 指定。新增物種時核對 src/care.ts 的食性說明及 feedFor 的飼料類別。tools/contract.mjs 在 python3 tools/factory.py --plan 時核對登錄、配方與價格。程式無法判定食性研究正確與否，需個別核對。node test/rounds.ts 逐種驗收取食與照護入帳。本輪輸出 Rebuild: [] of 96，配方調整不牽動 GLB。

### 大型貓科食臺接觸 · 0.2.118

Stalk 家族使用 spine_4、head、mouth 與物種 lip。異動比例或動畫時，先跑 `node tools/jaw-study.mjs`，對三階 GLB 的幼年、中間比例與成年檢查 20 盤位四方向。檢查餌魚從盤位到顎間的交接，另核對前掌支撐高度。可在本機 Vite preview 設定 URL、OUT 後跑 `node tools/jaw-touch.mjs`，SPECIES 可用逗號分隔繁中物種名，省略則測整族。辨識餌魚以 recipient 對應動物，避免同園其他個體混入。詳見[取食分鏡與限制](jaw-02118.md)。

### 0.2.122 · 腹側嘴部
鰩取 skate.py 的 lip 內圈中心，跟隨 dentary。貓鯊取 catshark.py 的 q=0 上下唇截面，分別跟隨 head 與 dentary。benthic 中座標以全長正規化。改輪廓或重匯出時執行 node tools/ventral-study.mjs，確認三階網格唇環取樣數和偏差，再用 tools/ventral-touch.mjs 批次查示範池。[對照](ventral-02122.md)

### 0.2.125 · 貓鯊 3 → 5

src/catsharks.json 和 tools/catsharks.json 以 asset 對應。tools/denticle.py 新增 mottle 兩尺度斑塊及 chain 周向週期鏈紋。共用生成器有變更，所以 python3 tools/factory.py --family catshark 重跑五種三階，Blender 回讀檢查尾擺、下顎、鰓裂、各鰭權重與 27 骨親緣。原三種九檔內容相同，僅提升兩種新物種六檔。Blender 報 Draco 庫不可用及共用取樣器警告，沿用原 GLB 匯出與近中遠分級。遊戲近景驗證三張材質貼圖可載入。二次 --plan 為 0/98。後續單種改參數可用 --species chaincat。新增物種在 ventral-study 沒有歷史參照時保留 old=null，仍驗證實際唇環位置。[實測](reef-02125.md)

### 0.2.129 · 鯉形魚 1 → 3

- [歐鯽與草魚實景](carp-02129.md)。錦鯉保留原有輸出。src/cyprinids.json 放資源鍵、學名、速度、步幅、體長、價格及移動域。tools/cyprinids.json 只供離線雕形、骨架與材質使用。tools/cyprinids.py 依資源鍵合併，拒收重複欄位、奇數鱗列、超出脊椎範圍的背鰭根部。
- tools/koi.py 依肩背拱高、頭骨、鰓蓋位置、背鰭基底及鰭條、尾叉、骨盆位置與擺尾增益變形。兩種皆無觸鬚及脂鰭。歐鯽與原母版的骨骼父子關係相同，草魚較短背鰭的 dorsal_2、dorsal_5、dorsal_6 改掛 waist。tools/salmon_skin.py 以交錯鱗列控制鱗緣色差、微法線及粗糙度。
- python3 tools/factory.py --species grasscarp 可單獨製作。共用程式異動先用 python3 tools/factory.py --plan 查範圍，再用 python3 tools/factory.py --resume 重建待處理檔。Blender 4.3.2 三階回讀測試見 test/dorsal.py，包含鰓蓋、下顎、鰭膜和七關節背鰭。Blender 報告環境缺少 Draco，沿用既有未啟用 Draco 的 GLB 匯出設定。
- 新增近景歐鯽 27,168、草魚 25,968 三角形。既有七種受影響的魚各三檔重建後內容不變。兩個新物種各有三階，合計全庫 300 GLB。詳見[全庫製作對照](COVERAGE.md)。單一物種參數、程式相依與損壞檔檢查用 python3 test/factory.py。

### 0.2.130 · 低伏四足動作共用範圍

tools/river.py 以解剖軸向烘焙 SpineAction。灣鱷與異齒龍各有 18 骨，頭直接掛在軀幹，游泳時前者收肢、後者使用抬肢求解。楔齒龍等四種 permian 在頭與軀幹間插入 cervical，俯首量由頸、頭分配。新增物種應依目標骨長及軸向重算四足 IK，保留獨立的步幅、尾擺和頭頸輪廓。共用骨名不能證明動作可直接互換。

tools/lint.mjs 在工廠換檔前呼叫 tools/spine-action.mjs，核對關節父子、每秒 24 幀共 249 幀的旋轉軌、五段首尾、步行四肢、游泳尾鏈、咬合與飲水。node --test --test-isolation=none --test-name-pattern=低伏四足 test/skin.mjs 比對每種三階關節旋轉，並用記憶體副本模擬錯接與下顎停動。動作時間表若改版須同步更新匯出與驗證。這些條件無法判斷足底滑移、穿模與動作自然度。

### 0.2.131 · 低伏鱷形跨種

src/crocodilians.json 定義遊戲體長與四公尺母版步幅。tools/crocodilians.json 只放製作端造型，tools/crocodilians.py 依資產鍵配對並核對範圍。river.py 的上顎、下顎、口腔、齒列及鼻孔共用吻部截面。保留灣鱷原參數與 river 檔名。渲染端按體長除以四調整尺寸，同步進食讓路、追蹤與步頻。產製工具無需隨遊戲部署。

共用程式有變動時用 python3 tools/factory.py --resume。單筆造型改變先用 --plan 檢查。test/factory.py 調整 freshie 背甲只重建 freshie。tools/lint.mjs 從輸出的四個吻部截面核對半寬，test/skin.mjs 交換兩種規格應遭拒絕。新增兩種仍計同一個 river 母版，共用 18 骨，沒有新增父子樹。詳見[兩種實景與測試](croc-02131.md)。

### 0.2.132 · 背帆合弓類第二種

盧佩龍以 tools/permian.py 的參數與頭骨轉換進入 tools/river.py。directHead 使用異齒龍的 18 骨拓撲，頭直接掛在身體，頭顎共同調整樞軸。其餘四種仍採 19 骨、頸頭分配俯角。盧佩龍用 20 組背脊起伏，沒有基龍的長橫突，胸廓與尾根、腿部肌肉、顎幅、齒列、尾擺振幅和步幅另定。冒用同族肉餐會造成照護文字與庫存不符，故背帆類須明定每種餐名。src/fauna.ts 註冊 sail，tools/contract.mjs 分辨原始 river 和新參數來源 permian。

共用匯出變更用 python3 tools/factory.py --resume，重驗九種，僅三個新增 GLB 有差異。test/factory.py 本次執行相關五項增量檢查，變更帆傾角只重建 lupeosaurus，變更基龍背棘只重建 edaphosaurus，變更貼圖或肢帶工具各重建九種。重建後 --plan 無待建。29 組形態母版均已跨種，與 31 組具名關節樹分開統計。

### 0.2.136 · 同批製作兩種現代鱷類

python3 tools/factory.py --species cuban --species tomistoma 從 105 筆挑兩筆，僅六個 GLB 改變。使用既有 river.py、hide.py 與 18 骨 SpineAction，四段吻寬、牙數、背甲高度、胸圍、四肢比例、色帶、步幅和擺尾分別設定。src/crocodilians.json 只放遊戲參數，tools/crocodilians.json 保留雕形資料。完成後 --plan 為空。抽跑 test/factory.py 的來源與鱷類失效案例，改動 hide.py 或 girdle.py 觸發十一種，獨立調整 freshie、cuban、tomistoma 背甲僅觸發該種。詳見[兩種鱷類實景](marsh-02136.md)。

### 0.2.139 · 劍龍類肩刺與背板

製作端 tools/stegosaurs.json 新增可選肩刺後伸距離 scapularReach、基部半徑 rootWidth 及背板基部厚度增量 keel。長度以母版體長為單位。前兩者控制肩胛局部曲線與錐度，後者往板端按平方衰減，不改關節拓撲。共用腳本改動用 python3 tools/factory.py --family stegosaur --resume。五種重驗，只有巨刺龍與巴山龍六個 GLB 有差異。test/factory.py 在副本分別調低後伸與厚度，只重建對應物種。test/stegosaur.py 從三階成品回讀肩胛權重頂點，量測左右刺端相對位置，保留趾端、尾鏈與攝食接觸檢查。

### 0.2.143 · 動作時間軸

src/fauna.ts 的 masters 末欄須登錄原始 [首幀, 尾幀, 幀率]，相同時序可共用。用 node tools/lint.mjs 檢查批次，node test/skin.mjs 比對實際時間資料。新家族若採用不同週期或飛行混合，另驗證動作段落與接觸點。參見[時間軸](reels-02143.md)。

## 0.2.155 · 海生動物老年斑紋
鯨豚、魚龍、蛇頸龍及滄龍類共用軀幹 UV。U 由吻端沿身軀延伸，V 自腹側繞背再回腹面。三階皆保留 (0.985, 0.5) 的中性色樣。新增物種若不符合此契約，必須另外定義遮罩。海生體色由 src/marineAge.ts 決定分布，src/markings.ts 於切換年齡、配色或 LOD 時使用既有快取。執行 node test/skin.mjs 與 tools/elder-look.mjs --marine 核對。詳見[同鏡頭對照](pair-02155.md)。

## 0.2.159 · 盾片與骨板

src/scuteAge.ts 區分淡水龜每片盾片的局部 UV 和鱷類統一四公尺綁定座標。換色不修改源 GLB。變更源模型後執行 node test/skin.mjs，檢查高齡色和基準表型之間的保護區通道，特別注意高於 1 的高光；以本機預覽 URL 和獨立 OUT 執行 node tools/elder-look.mjs --scutes --swim 做對位分格。

## 0.2.163 · 蜥腳類休息與回望

tools/sauropod.py 的 11 單位綁定座標採 -Y 向前、Z 向上。三階保留 neck_0 至 neck_11 和 head。src/cervical.ts 在原動畫取樣後，依 src/sauropods.json 的 neck 與頸根到頭部的水平距離 2.77 分配俯仰。視線角度的 70% 分配到頸部，30% 留給頭部。眼睛高度依原始眼瞼位置、物種長度與成長比例換算。新物種若改變軸向、頸骨命名、眼睛位置或頸長，必須一併調整。執行 node test/cervical.mjs 驗證三階骨架、足部矩陣與回望方向，再依 [實景重現](field-02163/README.md) 核對姿態。

## 0.2.166 · 象鼻送水

沿用 tools/elephant.py 的 Proboscis 1–249 影格。近中遠版保留 trunk0 至 trunk11、mouth 及原有位置與旋轉軌道。src/elephantDrink.ts 從進食段第 187 格取出捲鼻目標，每個顯示實例初次送水時才讀取一次。飲水第 15–22 刻逐步抬起，第 22–24 刻停留，第 24–30 刻放下。從當下的絕對飲水姿勢混合，不能累加前一幀。更動母版或影格編排時一併跑 test/elephants.ts 與 tools/sip-touch.mjs，檢查鼻尖、下顎、耳、頭與象牙。
