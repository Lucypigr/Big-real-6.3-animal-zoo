# 0.2.95 · 讓替班員安全交班

從營運 → 員工班表選補給員、獸醫或清潔員。選班次並增聘替班員後，可獨立啟用兩人的士氣制。舊存檔預設維持原來的設定。休息 6 秒及獎金都可指定對象，每人每 60 秒最多領一次 $20，士氣增加 20 個百分點，計入薪資支出。

士氣低於 40% 時，員工先交回在途物資，再停止接單。恢復到 60% 才解除限制。此時若仍在排休或另一人尚未交班，仍要等勤務空出。沒有預算時可以自然休養。

## 霧溪谷實測

示範園 → 營運 → 環境清潔 → 啟用清潔計畫 → 聘清潔員 → 返回營運 → 員工班表 → 排班 · 清潔員 → 晚班 → 增聘替班員 → 分別啟用士氣制。

- 第 321 步，[替班士氣 39%](relief-return-0295.jpg)，正班 100%。存入甲槽，切換到空地新園，再讀回。替班員交回垃圾，交運次數由 0 增為 1。
- 第 448 步，[連按兩次替班獎金](relief-award-0295.jpg)，士氣由 40% 增至 60%，累計 $20。正班未領獎金。
- 切到橫向，安排替班員休息。第 750 步，[替班員已接手](relief-back-0295.jpg)，正班正在恢復。
- 另用模擬測試在首次交運後改成早班，讓正班不在場。替班員休息結束且士氣回到 40% 時仍無法接單。分別測試發獎金及自然恢復，兩者均在達到 60% 後下一步復工。

## 重現與界線

執行 npm run build 和 node tools/verify-static.mjs，見[靜態檢查](static-0295.json)。以 Vite 在 4361 提供 dist，執行 RELIEF=1 OUT=/tmp/clean95 URL=http://127.0.0.1:4361 node tools/shifts-touch.mjs。Chromium SwiftShader 觸控模擬 390×844 與 844×390，測試控制模擬時間，未測真機幀率。

node test/shifts.ts 通過 19 項。node --test --test-concurrency=2 test/{cleaning,shifts,workzones,staff-road,training-staff,finance,parks,personnel,safety,vet,amenities,access}.ts 通過 12 個檔案，含前述班表測試。其他工種未增加替班，員工個別技能與完整職涯仍待擴充。
