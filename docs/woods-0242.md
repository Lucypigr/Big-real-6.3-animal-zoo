# 0.2.42 · 在展場邊緣種一片林

從「地景 → 區域筆刷 → 群落」圈選一片草地。先選混合林、中密，用「換配置」比較分布，再到「預覽地景」切換原景與完工畫面。只按「整區施工」才扣款，每株 $55。可撤銷、重做或用「移樹」逐格整理。樹種隨地格存檔，也隨藍圖旋轉與匯出。

![橫向報價及預覽，右側為移樹後直向重載](woods-0242.jpg)

## 選址與取捨

- 混合林按高度、鄰水與局部疏密分布。針葉林、闊葉林固定樹型。濱岸林只選上下左右緊鄰池塘、高差至多一階的草地。保留原樹、設施及豐富化物件。
- 三種密度、100 組配置，地圖種子和取樣位置決定分布。增加密度會保留同配置原選點。樹高、朝向與偏移由地圖和最終地格決定，搬移藍圖後會配合新位置。取樣不推進模擬亂數。
- 預設避開觀景臺到當下可見動物的視線。動物之後移動仍可能被擋。可選容許遮擋，食臺與供應路線保護仍有效。林木沿用原本的阻擋、隔音與排水規則。
- 舊林木保持原外觀，舊存檔及藍圖不必轉檔。新欄位 wood 僅限林木，舊客戶端讀取新藍圖未驗證。

## 2026-12-30 · 本機重現

1. 執行 `node test/brush.ts`，15 項通過，含赤狐觀景、濱岸高差、旋轉與錯誤資料。相關回歸 35 個測試檔通過，失敗及跳過均 0。
2. `node tools/woodland-batch.mjs` 按物種建立 84 座單種示範園，矩形 46–114 疏林。75 園直接施工，6 園食臺會失聯、3 園資金不足，後九園改圈 46–106。比對扣款及當下可見個體，運行 360 步，確認首隻動物存活、移動、整園重載相等。[逐園結果](woodland-0242.json)。未驗證長期福利或多物種同園。
3. `npm run build` 和 `node tools/verify-static.mjs` 通過，[268 個檔案含 252 個模型](static-0242.json)。
4. 啟動 `node_modules/.bin/vite preview --port 4247 --strictPort`，另執行 `URL=http://localhost:4247 node tools/woodland-touch.mjs`。Chromium SwiftShader 844×390 空地拒絕濱岸林，配置 2 在 35 格中種下 9 針葉及 7 闊葉，花費 $880。撤銷、重做，再花 $10 移除一株。390×844 存甲、換空地、讀甲，餘 $5110，15 株位置、類型、模型與比例一致。已檢視上圖。未測 iPhone、全量回歸與大型園區效能。

回歸命令（Bash）

```bash
node --test --test-concurrency=3 test/{brush,plots,roads,bridge,staff-road,utilities,drainage,climate,parks,custom,finance,access,vet,clinic,sluice,boat,transport,riverBoat,riverPark,treetop,access-plan,diving,reef,herd,exchange,journey,sandbox,phenology,canopy,grove,crowdNoise,trafficNoise,climb,primates,survey}.ts
```
