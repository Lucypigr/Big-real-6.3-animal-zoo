# 萬物紀元 0.2.166 · 大型園區更新

## 玩家操作

- 從「更多 → 示範園區 → 東溪市集園」開啟 45×45 園區，切換前遊戲會備份。要保留自己的園區，建議先另存到空槽。舊園保留原始大小，從「建造 → 園區擴地」自行擴建。
- 在「營運 → 員工與後勤 → 補給排程」啟用巡迴補給，批次派送後點順路試算。到「補給通道檢查」點茶屋 AE4，可看見後場 AE6。後門員工道不向遊客開放。[東區動線及長程營運](../field-02165/README.md) · [雙格後門](../field-02164/README.md)
- 路旁可以另設[候車亭](../field-02157/README.md)、[候船廊](../field-02158/README.md)和[避難用地](../field-02159/README.md)。[診療站備藥庫](../field-02160/README.md)支援巡診準備，動物照護加入[冷熱災害](../field-02161/README.md)及[晚年安寧訪視](../field-02162/README.md)。
- 從示範園區觀察[蜥腳類休息與回望](../field-02163/README.md)及[象群汲水](../field-02166/README.md)。107 種可玩候選中有 49 種史前物種，正式品質認定仍為零種。沉浸式教學仍為獨立測試入口。

## 存檔相容與回歸

以 0.2.156 的原始碼 8b6df2077f25b7e572e1bb9fdf7e26097c107ce3 產生測試資料，沒有讀取玩家私人存檔。驗證方向為舊版升到新版。新建築、調度狀態與新檔不保證能回到舊程式使用。

| 測試 | 結果 |
| --- | --- |
| node tools/pages-upgrade.mjs OLD 107 | 107 種舊園各自讀取、續跑、輪替備份及損壞回復成功 |
| node tools/estate-upgrade.mjs OLD | 30×30 和 45×45 各四種營運狀態。推車在途、卸貨中、載客、排隊共八份樣本，載入時資料不變，續跑 900 刻，每隔 150 刻存讀一次。狀態與同版不中斷對照一致，植被保持原位。[逐筆紀錄](estates.jsonl) |
| npm run build、node tools/verify-static.mjs | 337 份檔案共 531,997,382 bytes，含 321 個 GLB。另保留 .nojekyll。[本機建置清單](static.json) |
| node tools/pages-check.mjs | 正式子目錄結構，390×844，匯入 river、entrance、outer，驗證入口雙站扣款及外環 200 名遊客與 20 隻動物續跑 |
| LOCAL_PAGES=1 node tools/live-pages.mjs | 844×390，以一般入口進行教學及返回、篩選、巨刺龍追蹤與存讀、雙谷擴地、東區 11 站補給排程與讀回定位 |

OLD 指向含舊版 src、package.json 及相容依賴的測試目錄。瀏覽器測試使用全新 Chromium 設定檔及 SwiftShader 觸控模擬。未測 iPhone 真機或本版長時間手機幀率。

## 教學與資料隔離

在伺服器子目錄執行 tools/valley-touch.mjs，十二章通過，另驗證重試本章、跳過本章、教學儲存與接續、返回原園區。以獨立瀏覽器設定檔監看教學期間的一般園區存檔，並核對原園與存檔內容。測試使用遊戲的測試模式及觸控事件，未以教學流程覆蓋正式開局。

[交接結局](handover.jpg) · [直向教學](portrait.jpg)

## 版本與正式發布

- [候選原始碼 19e6870](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/19e6870969b3083fa56f3de946443afd778f3679) · [gh-pages 8ab530f](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/commit/8ab530f5f71a1f0b57204c69d8252f5a08bb7822) · 前版 b7c9a56。main 保留 b10aa22，原 GDD 未改動。
- Node 24.22.3。node --test --test-isolation=none test/*.ts 共 1,421 項，test/*.mjs 共 33 項，全數通過，沒有失敗、取消或跳過。發布檔案從同一份 dist 取得，提交前再次比對清單。
- [GitHub Pages 工作 52793295248](https://github.com/Lucypigr/Big-real-6.3-animal-zoo/actions/runs/52793295248) 的 build、deploy、report-build-status 均成功。2026-12-31（台灣），沿用[原正式入口](https://lucypigr.github.io/Big-real-6.3-animal-zoo/)。

## 正式站回讀

全新 Chromium 設定檔以 844×390 觸控模擬執行 node tools/live-pages.mjs，直接進入原網址，未附查詢參數。首頁、啟動檔、CSS、主程式、預測 worker、巨刺龍模型的 SHA-256 與候選一致。[正式站核對紀錄](live.txt)

教學第一章鏡頭操作及返回、107 種篩選出 49 種史前動物、巨刺龍追蹤與甲槽存讀、雙谷大園 30×30 擴至 45×45 均成功。另開東溪市集園，租巡迴推車、批次排 11 站、順路試算、存讀乙槽及定位茶屋後門成功。未見頁面例外或站內失敗回應。

![東溪市集園後門](market.jpg)
![雙谷擴地後](park.jpg)
