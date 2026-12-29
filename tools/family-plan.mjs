// Preserve the original 24 forms plus the two splits in FACTORY 0.1.113–114.
// Additional movement types are valuable, but cannot fill an unrelated slot.
import assert from "node:assert/strict";
const planned = {
  equid: "單蹄馬科",
  school: "脂鰭鮭形魚",
  aviary: "鉤喙猛禽",
  koi: "鯉形魚",
  river: "低伏鱷形",
  sail: "背帆合弓類",
  felid: "趾行貓科",
  fox: "長吻犬科",
  bear: "蹠行熊科",
  bovid: "偶蹄牛科",
  cervid: "長肢鹿科",
  elephant: "長鼻象類",
  primate: "攀爬靈長類",
  dromaeosaur: "雙足獸腳（馳龍）",
  sauropod: "長頸蜥腳",
  ceratopsian: "角龍",
  hadrosaur: "鴨嘴龍",
  ankylosaur: "甲龍",
  stegosaur: "劍龍",
  pterosaur: "膜翼翼龍",
  plesiosaur: "長頸四鰭海爬",
  mosasaur: "尾推滄龍",
  ichthyosaur: "魚龍",
  catshark: "鯊形魚（底棲貓鯊）",
  percid: "雙背鰭鱸科",
  permian: "低伏合弓類",
};
const extra = { terrapin: "淡水龜", cetacean: "小型齒鯨", skate: "底棲鰩科" };
export function familyPlan(groups) {
  const keys = Object.keys(planned);
  assert.equal(keys.length, 26);
  const extraKeys = Object.keys(extra);
  for (const family of groups.keys())
    assert.ok(
      Object.hasOwn(planned, family) !== Object.hasOwn(extra, family),
      "請釐清母版適配範圍 " + family,
    );
  const missing = keys.filter((f) => !groups.has(f));
  const additional = extraKeys.filter((f) => groups.has(f));
  const lines = [...keys, ...additional].map((f) => {
    const roster = groups.get(f) ?? [];
    return [
      planned[f] ?? extra[f],
      Object.hasOwn(planned, f) ? "原規劃" : "額外",
      roster.length ? f : "待製作",
      roster.length,
      roster.map((r) => r.species).join("、") || "—",
    ].join(" | ");
  });
  return [
    "## 形態路線圖",
    "",
    "依 [工廠 0.1.112–114](FACTORY.md) 的 26 組規劃，有 " +
      (keys.length - missing.length) +
      " 組已有可玩代表，另有 " +
      additional.length +
      " 組擴充。每組只計一次，具代表不代表全類型適用。",
    "",
    missing.length
      ? "尚缺" + missing.map((f) => planned[f]).join("、") + "。"
      : "各組已有候選，仍須逐種實景驗收。",
    "",
    "形態 | 來源 | 母版 | 候選數 | 代表物種",
    "---|---|---|---:|---",
    ...lines,
    "",
    "## 個別物種",
    "",
  ];
}
