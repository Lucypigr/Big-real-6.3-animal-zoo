import { catalog, type Species } from "./fauna.ts";
import { extinct } from "./institute.ts";
const zebra = "https://animals.sandiegozoo.org/animals/zebra";
const alaska = "https://www.adfg.alaska.gov/index.cfm?adfg=";
const adw = "https://animaldiversity.org/accounts/";
const wiki = "https://en.wikipedia.org/wiki/";
// Sources are optional external reading. The game never fetches images or
// requires a connection for the original short descriptions.
const plates: Record<string, [string, string, string?]> = {
  velociraptor: [
    "迅猛龍的顱骨低而狹長，吻端微微上翹。尺骨上曾發現附著羽毛的痕跡。",
    wiki + "Velociraptor",
  ],
  deinonychus: [
    "恐爪龍後足第二趾有大型彎爪。行走時主要由另外兩趾承重，長尾協助維持平衡。",
    wiki + "Deinonychus",
  ],
  zhenyuanlong: [
    "振元龍前肢較短，化石卻保留大型翼羽及長尾羽。牠的飛行能力仍不確定，園內採陸行復原。",
    wiki + "Zhenyuanlong",
  ],
  parasaurolophus: ["副櫛龍的管狀頭冠向後彎曲。中空的氣道可能使牠的叫聲產生共鳴。", wiki+"Parasaurolophus"],
  corythosaurus: ["冠龍的頭冠像側面隆起的頭盔。較年幼的個體尚未發育出完整的冠。", wiki+"Corythosaurus"],
  edmontosaurus: ["埃德蒙頓龍具有寬闊的喙。有標本保留了肉質頭冠的印痕，和中空骨冠不同。", wiki+"Edmontosaurus"],
  ankylosaurus: ["甲龍的頭骨低而寬，頭後有上下兩對突角。頸部半環骨甲和尾槌的形態由化石推測。", wiki+"Ankylosaurus"],
  euoplocephalus: ["包頭龍有兩道頸部護甲。從上方看，尾槌兩側的骨板呈圓弧形。", wiki+"Euoplocephalus"],
  zuul: ["祖魯龍的化石留下完整尾巴。尾槌前方的長柄兩旁排列著尖突的骨甲。", wiki+"Zuul"],
  kentrosaurus: ["釘狀龍的頸背小板往後逐漸變成尖刺。肩刺與尾刺的方向是依化石推測。",wiki+"Kentrosaurus"],
  huayangosaurus: ["華陽龍的前後肢長度差異較小，頸背有成對骨板，尾端長出兩對長刺。",wiki+"Huayangosaurus"],
  gigantspinosaurus: ["巨刺龍生活在晚侏羅世的四川。肩部兩側有大型棘刺，與較小的背板形成對比。棘刺的角度與顏色為遊戲復原。",wiki+"Gigantspinosaurus"],
  bashanosaurus: ["巴山龍發現於重慶，是早期劍龍類之一。背板基部厚實，化石未保存完整的甲列，成年體長及排列為遊戲推估。",wiki+"Bashanosaurus"],
  chungkingosaurus: ["重慶龍背板中央較厚。尾刺參照歸入此屬的 CV 00208 標本，最末一對長刺後伸。",wiki+"Chungkingosaurus"],
  zuniceratops: [
    "祖尼角龍出土於美國新墨西哥州。牠有一對突出的眉角，沒有大型鼻角。",
    wiki + "Zuniceratops",
  ],
  protoceratops: [
    "原角龍有寬大的頸盾、短而有力的頸部和喙。成年個體主要四足行走。",
    wiki + "Protoceratops",
  ],
  leptoceratops: [
    "纖角龍的頸盾較短，沒有大型角。牠有深厚的下頜與強健四肢，可能在快速移動時改用兩足。",
    wiki + "Leptoceratops",
  ],
  slider: [
    "巴西龜又稱紅耳龜，眼後有紅帶，善於游水，也常爬上木頭或岸邊曬背。不可任意棄養或野放。",
    adw + "Trachemys_scripta/",
  ],
  painted: [
    "錦龜背甲低而平滑，深色甲緣可見紅黃斑紋。牠們常在淺水間覓食。",
    adw + "Chrysemys_picta/",
  ],
  mapturtle: [
    "北美地圖龜背甲細線像地圖上的等高線，眼後有黃斑。成體雌龜比雄龜大，善於咬碎螺貝。",
    adw + "Graptemys_geographica/",
  ],
  redbelly: [
    "佛羅里達紅腹龜常在水草豐富的淡水中活動。可留意背甲兩側的紅色斑帶與橙紅色腹甲。",
    adw + "Pseudemys_nelsoni/",
  ],
  diamondback: [
    "鑽紋龜棲息北美沿海潮沼。甲背較高，具有結節狀脊稜，淺色皮膚上常見黑斑。",
    adw + "Malaclemys_terrapin/",
  ],
  cheetah: [
    "獵豹的黑色淚線從眼角向下延伸。跑動時，柔韌的脊柱協助伸展四肢，長尾幫助轉向。",
    "https://animals.sandiegozoo.org/animals/cheetah",
  ],
  "snow-leopard": [
    "雪豹生活在亞洲高山。寬大、多毛的足掌分散踩雪時的壓力，粗長的尾巴讓牠在岩壁上保持平衡。",
    "https://animals.sandiegozoo.org/animals/snow-leopard",
  ],
  tiger: [
    "虎通常獨自行動，濃密植被能掩護牠伏擊獵物。每隻虎的黑色條紋排列都不同。",
    adw + "Panthera_tigris/",
  ],
  leopard: [
    "花豹常將獵物拖到樹上保存。身側的黑色環斑像玫瑰花，形成斷續的輪廓。",
    adw + "Panthera_pardus/",
  ],
  "formosan-macaque": ["臺灣特有的獼猴，臉部裸露，毛色帶橄欖灰。群體可在樹冠與林下往返，長尾協助平衡，不能像手般捲握。",wiki+"Formosan_rock_macaque"],
  "japanese-macaque": ["日本獼猴有短尾和裸露紅臉，北方族群的冬毛可以保暖。部分群體會利用溫泉。",wiki+"Japanese_macaque"],
  "lion-tailed-macaque": ["獅尾獼猴的銀白鬃毛環繞黑臉，尾端有簇毛。牠們生活在印度西高止山脈的森林，經常在樹冠層尋找果實。",wiki+"Lion-tailed_macaque"],
  "europasaurus": ["歐羅巴龍的骨骼生長紋顯示，這群小型蜥腳類包含成體。島嶼資源有限可能促成體型縮小。",wiki+"Europasaurus"],
  "magyarosaurus": ["馬扎爾龍生活在白堊紀晚期的島嶼。骨組織研究支持其成體依然較小。頭部與低矮背甲細節是近親推測。",wiki+"Magyarosaurus"],
  "amargasaurus": ["阿馬加龍的頸椎有兩列高聳神經棘。棘上覆蓋的軟組織與確切用途仍待研究。",wiki+"Amargasaurus"],
  "savanna-elephant": ["非洲草原象的寬大耳廓能協助散熱。鼻端有兩個指狀突起，可夾取細小食物。",wiki+"African_bush_elephant"],
  "asian-elephant": ["亞洲象的前額有兩個隆起，鼻端有一個指狀突起，常用鼻尖捲握植物。",wiki+"Asian_elephant"],
  "woolly-mammoth": ["長毛象的小耳、長毛和脂肪層有助禦寒。彎曲的長牙隨成長加長，部分個體牙尖相交。",wiki+"Woolly_mammoth"],
  "brown-bear": ["棕熊以整個腳掌著地。肩部隆起的肌群和前爪有助掘土，取食根莖及其他食物。",wiki+"Brown_bear"],
  "moon-bear": ["亞洲黑熊耳廓較大，胸口常帶一彎淺色月形斑。牠們善於攀樹，也會到地面覓食。",wiki+"Asian_black_bear"],
  "cave-bear": ["洞熊前額高隆，許多骨骼出土於洞穴。部分化石顯示以植物為主，不同地區的食譜可能有差異。",wiki+"Cave_bear"],
  cougar: [
    "美洲獅的後肢強健，長尾協助跳躍和轉身時維持平衡。幼獸的斑點會隨成長消退。",
    adw + "Puma_concolor/",
  ],
  phocoena: [
    "港灣鼠海豚常在北半球的沿岸淺海出現。牠吻部短鈍，背鰭近三角形，靠頭頂單一呼吸孔換氣。",
    wiki + "Harbour_porpoise",
  ],
  commerson: [
    "黑白海豚的黑頭、白色軀幹和暗色尾部形成鮮明對比。南美洲南端與凱爾蓋朗群島各有分隔的族群。",
    wiki + "Commerson%27s_dolphin",
  ],
  hector: [
    "赫氏矮海豚是紐西蘭特有種，背鰭頂端呈圓弧。沿岸漁網纏繞是牠們面臨的威脅之一。",
    wiki + "Hector%27s_dolphin",
  ],
  clidastes: [
    "硬椎龍有長吻、細長軀幹與發達的尾部。白堊紀晚期的北美內海曾是牠的棲地。",
    wiki + "Clidastes",
  ],
  carinodens: [
    "龍骨齒龍有圓鈍的後齒，可能用來壓碎帶殼獵物。許多化石只有牙齒，身形採近親比較復原。",
    wiki + "Carinodens",
  ],
  phosphorosaurus: [
    "北海道出土的磷酸鹽龍眼眶很大，左右視野在前方重疊，可能有助於判斷獵物的距離。",
    wiki + "Phosphorosaurus",
  ],
  halisaurus: [
    "阿氏海蜥的化石出自摩洛哥的磷酸鹽礦層。牠用肺呼吸，觀察牠如何把吻端探出水面。",
    wiki + "Halisaurus",
  ],
  ectenosaurus: [
    "長吻伸展龍有狹長的顎。堪薩斯出土的皮膚化石保存著鱗片及交錯纖維，可能有助於穩定軀幹。",
    wiki + "Ectenosaurus",
  ],
  plesiosaurus: [
    "蛇頸龍有小頭、細頸、寬闊軀幹及兩對槳肢。安寧於英格蘭海岸發現著名的完整骨架。",
    wiki + "Plesiosaurus",
  ],
  thalassiodracon: [
    "英格蘭薩默塞特出土的海洋龍，頭部相對較大，頸部比後來許多蛇頸龍類短。",
    wiki + "Thalassiodracon",
  ],
  seeleyosaurus: [
    "絲萊龍正模出土於德國，曾保存軟組織痕跡。尾端輪廓及身體色帶採推測復原。",
    wiki + "Seeleyosaurus",
  ],
  microcleidus: [
    "小鎖龍生活在早侏羅世的海洋。牠以四肢划水，長頸前端的小頭可探向魚群。橫帶是推測配色。",
    wiki + "Microcleidus",
  ],
  eoplesiosaurus: [
    "始蛇頸龍出自英國早侏羅世地層。化石保留長頸和軀幹，頭骨缺失，遊戲中的頭形依近親推測。",
    wiki + "Eoplesiosaurus",
  ],
  ichthyosaurus: [
    "魚龍是以肺呼吸的海生爬行動物。寬闊的前肢由多列指骨支撐，尾鰭左右擺動。",
    wiki + "Ichthyosaurus",
  ],
  stenopterygius: [
    "狹翼魚龍的頭骨相對較小，前肢較狹長。帶有胚胎的化石為胎生提供了證據。",
    wiki + "Stenopterygius",
  ],
  leptonectes: [
    "細吻魚龍的長吻與大眼眶非常醒目。觀察牠側身轉彎時，吻端和胸鰭掃過的範圍。",
    wiki + "Leptonectes",
  ],
  hauffiopteryx: [
    "豪夫魚龍生活於早侏羅世。復原時以骨骼推估身體輪廓，皮膚的細斑和配色屬藝術想像。",
    wiki + "Hauffiopteryx",
  ],
  mixosaurus: [
    "三疊紀的混魚龍有較長的尾段與低矮的尾鰭，外形與後來的侏羅紀魚龍不同。",
    wiki + "Mixosaurus",
  ],
  rhamphorhynchus: [
    "細長的前傾牙齒適合捕魚，長尾由韌帶加強，尾端有葉狀軟組織。翼膜由特別長的第四指支撐。",
    wiki + "Rhamphorhynchus",
  ],
  dorygnathus: [
    "矛頜翼龍的吻端有突出長牙，閉口時上下交錯。頜後牙齒較小而直。",
    wiki + "Dorygnathus",
  ],
  scaphognathus: [
    "晚侏羅紀的掘頜龍有短而高的吻部，頜部的牙齒較為稀疏。翼膜色帶與尾葉輪廓是遊戲推想。",
    wiki + "Scaphognathus",
  ],
  campylognathoides: [
    "早侏羅紀的曲頜形翼龍有長翼指與長尾。翼膜的輪廓與色彩依骨架推想，實際食性仍有爭議。",
    wiki + "Campylognathoides",
  ],
  eudimorphodon: [
    "三疊紀的真雙型齒翼龍具有不同形狀的牙齒，頜後的多尖齒與前端長牙形成對比。",
    wiki + "Eudimorphodon",
  ],
  alligator: [
    "吻部寬圓，閉嘴時上顎蓋住大部分下齒。幼體的黃色橫帶會隨成長逐漸淡化。",
    adw + "Alligator_mississippiensis/", "Alligator mississippiensis",
  ],
  cuban: [
    "古巴的淡水沼澤是牠的棲地。強健四肢利於上岸，眼後可見隆起的骨脊。",
    adw + "Crocodylus_rhombifer/", "Crocodylus rhombifer",
  ],
  tomistoma: [
    "東南亞的泥炭沼澤林與河道是牠的棲地。細長的吻能捕魚，也會捕捉其他脊椎動物。",
    adw + "Tomistoma_schlegelii/", "Tomistoma schlegelii",
  ],
  freshie: [
    "細長的吻與尖齒適合捕捉魚類。分布於澳洲北部的河川、溪流和水潭。",
    adw + "Crocodylus_johnstoni/", "Crocodylus johnstoni",
  ],
  river: [
    "眼、耳和鼻孔位於頭頂附近，露出一小部分頭部就能留意水面。",
    adw + "Crocodylus_porosus/",
    "Crocodylus porosus",
  ],
  sail: [
    "異齒龍是合弓類，生活年代早於恐龍。背帆的功能仍有爭議。",
    "https://www.britannica.com/animal/Dimetrodon",
    "Dimetrodon sp.",
  ],
  crucian: ["歐鯽的背部高拱，嘴角沒有觸鬚。幼魚的尾柄有暗斑，長大後逐漸消退。", wiki+"Crucian_carp"],
  grasscarp: ["草魚身體修長，鱗緣深色，尾鰭分叉。成魚大量取食水草，引入新水域可能改變當地生態。", wiki+"Grass_carp"],
  koi: [
    "錦鯉是經選育的觀賞鯉，嘴角有觸鬚。不可將觀賞魚放進野外水域。",
    wiki + "Koi",
    "Cyprinus spp. · 觀賞品系",
  ],
  kite: [
    "滑翔時留意稍向內凹的尾緣。黑鳶常利用上升氣流盤旋。",
    adw + "Milvus_migrans/",
  ],
  "sea-eagle": [
    "成鳥的白色頭部、腹部與深色飛羽形成對比。牠常在海岸與大型水域覓食。",
    "https://australian.museum/learn/animals/birds/white-bellied-sea-eagle/",
  ],
  haast: [
    "紐西蘭已滅絕的猛禽。粗壯的腿與大爪是辨識重點，羽色是美術推測。",
    "https://www.nzbirdsonline.org.nz/species/haasts-eagle",
  ],
  rainbow: [
    "體側的粉紅色帶在部分繁殖期個體上更明顯。",
    alaska + "steelhead.main",
  ],
  char: [
    "辨認深色底上的淺斑。繁殖時腹部可能轉為橙紅色。",
    alaska + "arcticchar.main",
  ],
  grayling: [
    "高聳的大背鰭像一把扇子，邊緣與鰭膜上有多種色帶。",
    alaska + "arcticgrayling.main",
  ],
  perch: [
    "兩枚背鰭前後排列。前背鰭後緣常有明顯黑斑。",
    "https://canalrivertrust.org.uk/things-to-do/fishing/caring-for-our-fish/freshwater-fish-species/perch",
  ],
  yellowperch: [
    "金黃色體側有深色直帶。前背鰭為硬棘，後方以軟條為主。",
    adw + "Perca_flavescens/",
  ],
  walleye: [
    "眼內的反光構造有助於在昏暗水域尋找獵物。尾鰭下葉末端呈白色。",
    adw + "Sander_vitreus/",
  ],
  gemsbok: ["南非劍羚雌雄都有長角，臉側、脊背及腹側有明顯黑紋。", adw+"Oryx_gazella/"],
  scimitar: ["彎角劍羚的角像彎刀向後延伸。幼羚初生時呈黃褐色，長大才顯出栗色頸斑。", adw+"Oryx_dammah/"],
  addax: ["旋角羚的角呈螺旋形。兩趾向外張開，較寬的蹄面適合在沙地行走。", adw+"Addax_nasomaculatus/"],
  sika: [
    "雄鹿的角向上伸展，稍微向後傾。夏毛可見成行白點，臀部有淺色斑塊。",
    adw + "Cervus_nippon/",
  ],
  chital: [
    "雌雄都有醒目的縱列白斑。成熟雄鹿的每側鹿角通常分成三個尖端。",
    adw + "Axis_axis/",
  ],
  whitetail: [
    "幼鹿身上的白點會隨成長消退。遇到威脅時，牠會揚起尾巴，露出白色的尾底。",
    adw + "Odocoileus_virginianus/",
  ],
  takhi: [
    "短而直立的鬃毛與深色背線是普氏野馬的特徵。",
    "https://nationalzoo.si.edu/animals/przewalskis-horse",
  ],
  plains: ["條紋較寬，部分個體的黑白紋之間還有淡淡的影紋。", zebra],
  grevy: ["圓耳較大，體側細紋密集，白腹與條紋的分界清楚。", zebra],
  mountain: ["頸部下方有喉垂，臀部紋路呈梯格狀。", zebra],
  "red-fox": [
    "細長的吻部、深色腿部和白色尾尖是常見特徵。毛色並非總是紅色。",
    adw + "Vulpes_vulpes/",
  ],
  "arctic-fox": [
    "短耳與緊湊體形有助減少散熱。園內呈現白色冬毛。",
    adw + "Vulpes_lagopus/",
  ],
  sphenacodon: [
    "背部神經棘較短，形成低脊。比較牠與異齒龍的背部輪廓。",
    wiki + "Sphenacodon",
  ],
  secodontosaurus: [
    "頭骨狹長，牙齒大小較一致。牠如何捕食仍有不同解釋。",
    wiki + "Secodontosaurus",
  ],
  ctenospondylus: [
    "深厚的頭骨與伸長的神經棘是重建線索，背帆軟組織尚不確定。",
    wiki + "Ctenospondylus",
  ],
  lupeosaurus: [
    "已知化石保存了伸長的神經棘，未見基龍那樣的長橫突。頭部、背帆外形與植物食性均為遊戲推測。",
    wiki + "Lupeosaurus",
  ],
  edaphosaurus: [
    "相對小的頭部與帶橫突的背部神經棘，可與異齒龍區分。",
    wiki + "Edaphosaurus",
  ],
  clavata: ["背上隆起的棘刺有寬基部，尾部深淺交錯。幼體主要吃小型甲殼類。", wiki + "Raja_clavata"],
  undulata: ["背側深色曲線旁常有小白點。常在東大西洋與地中海的沙泥海底活動。", wiki + "Raja_undulata"],
  brachyura: ["細小深斑一路延伸到胸鰭邊緣，可與鰭邊較淡的斑點鰩比較。", wiki + "Blonde_ray"],
  miraletus: ["兩側胸鰭各有一枚帶藍色環紋的眼斑，真正的眼睛位在吻部後方。", wiki + "Brown_ray"],
  montagui: ["背側散布暗色斑點，胸鰭邊緣留白。扁平身體可藏在海底。", wiki + "Raja_montagui"],
  nursehound: [
    "背上大小不一的褐斑之間散布黑點。白天常在東大西洋或地中海的岩礁間休息。",
    wiki + "Nursehound",
  ],
  chaincat: [
    "深色線條在背側交織成鏈狀。這種西大西洋的小型鯊魚會將卵鞘固定在海床突起物上。",
    wiki + "Chain_catshark",
  ],
  smallspotted: [
    "腹面較淺，背側散布小斑點。牠會產下有卷鬚的卵鞘。",
    "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/scyliorhinus-canicula/",
  ],
  pyjama: [
    "深色條紋沿身體縱向延伸，會在南非近岸海底活動。",
    "https://www.aquarium.co.za/animals/pyjama-catshark",
  ],
  leopardcat: [
    "背部的深色斑點與環紋因個體而異，常藏身岩礁。",
    "https://www.aquarium.co.za/animals/leopard-catshark",
  ],
};
export function plate(n: Species) {
  const model = catalog[n];
  const row = plates[model.asset];
  if (!row) throw Error("缺少圖鑑 " + n);
  const [description, source, fallback] = row;
  return {
    description,
    source,
    latin: "latin" in model ? model.latin : fallback!,
    era: extinct(n) ? "已滅絕 · 外形與行為為推測重建" : "現代 · 自然觀察",
  };
}
