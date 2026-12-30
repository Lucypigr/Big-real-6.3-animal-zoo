# 0.2.166 · 象群在岸邊汲水

從「更多 → 示範園區」選非洲草原象園、亞洲象園或長毛象園，追蹤靠近池岸的象。牠會先伸鼻靠近水面，接著將鼻子捲向下唇，短暫停留，再退步放下。沿用原先 30 刻飲水和食物消耗規則。此動作只呈現送水姿勢，沒有模擬鼻內水流。

![同一飲水時段，左側為 0.2.165，右側為 0.2.166](compare.jpg)

## 遊戲實景

Chromium WebGL2 SwiftShader，832×496，觸控進入三個示範園。每版各抽取 12 個時點，以相同相機設定比較。下表為飲水開始後第 23 刻，從鼻尖參考點到下顎骨節原點的世界座標距離。這個值用來比較姿勢，不代表鼻尖到嘴唇表面的實際間隙。

| 物種與連續取樣 | 0.2.165 | 0.2.166 |
|---|---:|---:|
| [非洲草原象](savanna-elephant.jpg) | 2.341 | 0.479 |
| [亞洲象](asian-elephant.jpg) | 2.004 | 0.410 |
| [長毛象](woolly-mammoth.jpg) | 2.226 | 0.455 |

[取樣數據](metrics.jsonl)。第 12、15 刻的高度與距離保持一致。第 21、23 刻在退步切換時維持捲鼻姿勢，之後逐步放下。長毛象和非洲草原象的牙會遮住部分鼻尖。尚未驗證所有角度的象牙淨空、幼象池岸接觸與 iPhone 真機幀率。

## 重現

分別對兩版建置執行 URL=http://localhost:4187 OUT=/tmp/sip165 node tools/sip-touch.mjs 和相同命令的 OUT=/tmp/sip166，再執行 node tools/sip-check.mjs /tmp/sip165 /tmp/sip166。腳本在載入園區後由 Node 執行遊戲 tick，將同一飲水動作的快照送回遊戲渲染，未以取樣速度推估即時表現。

npm run build 通過。node --test --test-isolation=none test/{elephants,transition,herd,expansion}.ts test/cervical.mjs 共 31 項通過，無跳過。九份 GLB 逐刻比較象牙、耳朵、頭部變換及鼻尖收放，另有繁育、重載、檢疫與放歸回歸。未執行完整發布驗收。
