# 推車站間調撥 · 0.2.108

從「營運 → 補給排程」租巡迴車（遊戲幣 $180）。補給員在入口待命時，進入「營運 → 入口倉 → 站間調撥」。建倉 $120。先選調出站，再選接收站。兩處都要有通路、沒有補給排程，且同為食臺或同為茶屋。

徒步仍能調五份。已租車可調五份或十份，保留車輛繼續巡迴。調出站至少留三份，接收站最多已有十份。取貨時重新確認庫存與親子留餐，不足就取消。已取貨可退回原站，送達後才算一趟。站間使用已付款庫存，畫面每個調撥箱代表五份，與入口倉每箱十份的寄售帳分開。車回倉後仍會按既有規則補低庫存站。

<img src="cart-manifest-02108.jpg" width="320" alt="兩處食臺及在途數量"> <img src="cart-carrying-02108.jpg" width="320" alt="跟拍補給員與兩箱貨">

![橫向完成畫面](cart-done-02108.jpg)

## 2026-12-30 驗證

33 座水生示範園各跑三種調撥，庫存從既有示範園開始，西站先補料，資金不足用遊戲內貸款。取貨時複製存檔，兩端同步跑到卸貨，99 組終態一致。各次調撥均完成一趟，入口倉耗用為零。下列數字為遊戲時間（每秒 10 tick），不含租車建倉與回程。未測車隊排程或長期獲利。

| 模式 | 最短 | 中位數 | 最長 | 借款園數 |
|---|---:|---:|---:|---:|
| [徒步五份](relay-02108.json) | 29.2 秒 | 36 秒 | 36 秒 | 4 |
| [推車五份](relay-cart5-02108.json) | 14.8 秒 | 18 秒 | 18 秒 | 8 |
| [推車十份](relay-cart10-02108.json) | 14.8 秒 | 18 秒 | 18 秒 | 8 |

Chromium SwiftShader 390×844 觸控從錦鯉池進入。補料由測試建立前置，暫停下以 Node 推進 tick。實際租車、建倉、選站、取消、再派車、跟拍及存甲。第 98 tick 車上兩箱，退回原站十份，再載入甲繼續，第 148 tick 收貨站由 9 到 19 份，車上清空。橫向 844×390 查看完成紀錄。未驗 iPhone 或正式站。

Node 24.22.3 回歸 15 檔通過，含入口倉。追加餘貨及調出站不足案例後，入口倉單跑 22/22。無失敗或跳過。[建置靜態核對](static-02108.json) 通過。

```sh
npm run build
node tools/verify-static.mjs
node --test --test-concurrency=2 test/{depot,circuit,finance,marketing,pondAdmission,safety,shifts,staff-road,supplyStudy,training-staff,workzones,clinic,rounds,parks,utilities}.ts
node test/depot.ts
node tools/relay-study.mjs
CART=5 node tools/relay-study.mjs
CART=10 node tools/relay-study.mjs
# 另開終端執行 node_modules/.bin/vite preview --host 127.0.0.1 --port 4818
CART=1 URL=http://127.0.0.1:4818 node tools/relay-touch.mjs
```
