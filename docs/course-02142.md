# 兩站觀察課 · 0.2.142

「營運 → 兩站觀察課 → 暫緩發冊」會暫停招募與發冊。已領冊的遊客仍可結業。按「恢復發冊」沿用餘冊與路線。「停止發冊」沿用原有停課與中止規則。

最近一筆未完成會提示停課、撤離、斷電、目擊不符、未完成觀察或改道離開。依本次結算狀態分類，未完成觀察時會提示檢查視線及隊伍，無法確定動物是否離開。舊檔不推測歷史原因。可暫緩等待視野恢復，或待在途清空再停課改線。

- npm run build 與 node tools/verify-static.mjs 通過，[337 檔、321 個模型](static-02142.json)。node tools/estate.mjs 修改前後輸出一致。
- node --test --test-isolation=none test/{course,docent,lessonSite,admission,safety,utilities,crowd}.ts 通過 52/52。首輪誤以為最後一人必定目擊不符。重播顯示第 521 tick 有兩次目擊但不符，第 942 tick 只有一次。測試改為同時驗證兩類事件與最後紀錄。斷電後復電、撤離、途中存讀及拒絕矛盾欄位通過。
- 對本機建置設定 URL，node tools/course-touch.mjs --fox。Chromium SwiftShader 390×844 與 844×390。暫緩、存甲、換園、載甲，一人結業餘七冊。恢復後 714 tick 共八人結業、兩點保育點，再開課中途停課顯示原因。等待期間以 Node 推進同版模擬並回填測試頁。未驗 iPhone 或長時負載。

![暫緩與停課提示](course-02142.jpg)
