# 白堊紀海生爬蟲 · 0.2.104

從「存檔」選「阿氏海蜥池」或「長吻伸展龍池」，按「追蹤」。可另選對應繁育池，或從空地走發掘、考證、復育、檢疫及安置流程。兩種均屬史前物種，無法放歸。

![第一排阿氏海蜥，第二排長吻伸展龍](mosasaur-02104.jpg)

左起三張為覓食游動，接著是岸邊進食及浮升換氣。Chromium WebGL2 SwiftShader 832×496 觸控模擬。從存檔頁進池並按追蹤後，用遊戲模擬推進及繪製關鍵幀。阿氏海蜥取樣於第 5、11、20、47、215 刻，長吻伸展龍為第 4、10、17、43、260 刻。已看過兩列畫面，並檢查近景材質、尾葉相對身體運動與上浮。阿氏海蜥的細斑在水下較難辨識。這些取樣不足以確認完整動作連續性及吻端水線。

| 遊戲代表值 | 阿氏海蜥 | 長吻伸展龍 |
|---|---:|---:|
|體長（公尺）|3.08|3.55|
|巡游速度（格／秒）|0.393|0.471|
|肩至髖長占體長|28.1%|30.1%|
|頭骨長占體長|14.6%|16.9%|
|近／中／遠三角面|42,028／16,112／6,308|41,772／16,112／6,308|
|換氣間隔設定（模擬秒）|18.4|23.2|

體型、體色、牙齒數、槳肢和換氣時序是推測復原與玩法參數。兩種共用既有 27 骨尾推母版。兩套獨立形態設定也影響幼體成長、泳速、福利與照護。現有 29 組母版、26 組跨種量產家族，92 種候選含現代 48、史前 44，0 種正式驗收。

## 重現

```sh
python3 tools/factory.py --species halisaurus --species ectenosaurus
python3 tools/factory.py --plan
node tools/batch-index.mjs
node test/mosasaurs.ts
node --test --test-name-pattern='全物種|特寫焦點' test/sim.ts
node --test --test-concurrency=2 test/{mosasaurs,diving,shoaling,pondAdmission,clinic,vet,ward,access-plan,depot}.ts test/skin.mjs
npm run build
node tools/verify-static.mjs
# Vite preview 啟動於 4380 後
FISH=阿氏海蜥,長吻伸展龍 MOSA=1 OUT=/tmp/reef104 URL=http://127.0.0.1:4380 node tools/reef.mjs
```

- 只重建兩種六檔。Blender 警告未安裝 Draco，使用現有非 Draco 輸出。六檔全部匯回檢查，頸、顎、四槳、尾部傳動與循環通過。全庫再規劃為 0/92 待重製。[靜態核對](static-02104.json) 276 個 GLB，全物種示範園入口與逐檔雜湊通過。
- 滄龍類 16/16，含眼眶與鼻孔定位、形態重複檢查、換氣存讀、取消繁殖、幼體親緣及遺傳、園區收入與史前復育。相關回歸 10 檔及 sim.ts 篩選檢查通過。
- node tools/relay-study.mjs [33 個水生園調撥](relay-02104.json) 全數完成，長吻伸展龍園使用遊戲內貸款備貨。node tools/vet-access-batch.mjs [99 個岸邊巡診案例](vet-access-02104.json) 全數通過。
- 未驗 iPhone、長時效能、幼體全部動作及各階近距離視覺，未執行發布全回歸。
