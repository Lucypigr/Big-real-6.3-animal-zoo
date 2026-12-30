# V0.2.35 · 東西區巡檢支援

在「營運 → 獸醫巡診」登記定期巡檢或高齡照護後，可以切換獸醫工作區。在「定期巡檢」查看區外到期數及各動物狀態，選「開啟跨區支援」讓區外逾期滿 10 秒（100 模擬刻）的巡檢也能派工。中央走道不屬東西任一區，同樣適用。可在到期前開啟。舊檔預設關閉。

- 10 秒是加入候診的等待時間。危急優先，同等緊急度下優先區內單次預約，巡檢依到期時間、健康與路程排序。一般自動出診和新增單次預約仍受工作區限制。
- 缺藥時受傷動物等候補藥。仍須有路可走、獸醫在班、有體力且器材可用，抵達鄰格完成診察才結算。已經有單次預約的動物，跨區到期巡檢完成時一併消除該預約，不重複扣藥。關閉支援不撤回在途工作。
- [手機尺寸操作](relief-0235.jpg) 使用 Chromium SwiftShader 390×844，灣鱷示範園調整年齡，一老一少。從全園登記，切到東區，確認區外狀態、開啟支援，等待派診。用正常 tick 加速，進度 15 存甲槽，切空園再載入，比對完整狀態並確認保留東區和支援設定。第 58063 刻完成，關閉支援，確認照護生效，並測試改回一般日巡、重新登記和停止。
- 東西區雙動物測試另以楔齒龍及基龍確認兩種派工順序。赤狐測試用完兩份藥後等待補貨，補藥後完成跨區照護。起初強制長休的赤狐因飢渴降到 96 健康，診察實際扣了一份藥。健康巡檢案例改用已吃飽喝足的初始狀態，保留獨立受傷治療案例。

## 高齡外觀
[實景對照](silver-0235.jpg) 每對左成年、右高齡，依序是普氏野馬、平原斑馬、格氏斑馬、山斑馬、梅花鹿、印度花鹿、白尾鹿、南非劍羚、彎角劍羚、旋角羚。依綁定姿勢調整口鼻和眼周灰毛，羚羊降低混色以保留臉紋。調整成年日期，固定相機、步相和遺傳色。Chromium SwiftShader 720×440。未驗連續動態。

[檢查資料](silver-0235.json) 含前版十種，共 20 種 × 三階 × 三色，逐組確認顏色變動範圍、中性 UV、透明度、索引、共用快取與回切釋放。未新增物種或 GLB。

## 本機重現
```sh
npm run build
node tools/verify-static.mjs
node tools/silver-check.mjs
node --test --test-concurrency=3 test/{rounds,senior,lifetime,vet,clinic,ward,relocate,exchange,journey,custom,shifts,traits,cervids,bovids,parks,herd,workzones}.ts
node_modules/.bin/vite preview --port 4236
```
另開終端執行
```sh
export URL=http://localhost:4236
RELIEF=1 OUT=/tmp/relief235 node tools/elder-touch.mjs
OUT=/tmp/look235 SPECIES=梅花鹿,印度花鹿,白尾鹿,旋角羚 node tools/elder-look.mjs
DISTANCE=1.25 OUT=/tmp/look235 SPECIES=普氏野馬,平原斑馬,格氏斑馬,山斑馬,南非劍羚,彎角劍羚 node tools/elder-look.mjs
```
[本機靜態核對](static-0235.json) 包含 252 個 GLB。未執行發布全回歸或 iPhone 實機測試。
