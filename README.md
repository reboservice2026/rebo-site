# Re-Bo 3D 展示網站

北科永續公民實踐（B20）專題「Re-Bo」的展示網站：各系學會的資源租借與二手交易平台。
純靜態網站（HTML / CSS / ES modules），不需要 build。three.js、GSAP、Lenis 由 CDN 載入並固定版本。

線上版：https://reboservice2026.github.io/rebo-site/

## 本機預覽

```bash
python -m http.server 8765
# 開啟 http://127.0.0.1:8765/
```

必須透過 http 伺服器開啟（ES modules 不能用 `file://`）。

## 結構

```
index.html                 頁面內容（繁體中文）與區塊結構
assets/
├─ css/styles.css          版面、深淺主題、響應式
├─ logo-mark.svg           Re-Bo 圖形標誌（由團隊 logo 原圖描邊成向量，單色；導覽列用 CSS mask 上色）
├─ logo-word.svg           「Re·Bo」字標（同一張原圖描邊，導覽列用 CSS mask 上色）
├─ favicon.svg / favicon-32.png / apple-touch-icon.png   分頁與主畫面圖示（淺藍 logo、深色底）
├─ ntut-logo.svg           臺北科大校徽（反白版，給沒有 WebGL 時的 hero 備援圖）
├─ audio/bgm/              背景音樂 10 首（CC0，MP3 96 kbps；來源與授權見 CREDITS.txt）
└─ js/
   ├─ main.js              載入畫面、Lenis/GSAP 串接、各區塊動畫、試算器
   ├─ ntut-logo3d.js       Hero：3D 臺北科大校徽，會轉向滑鼠（three.js）
   ├─ ntut-logo-data.js    校徽的向量資料（由團隊提供的點陣圖描邊而成）
   ├─ distort.js           資源預覽（位移貼圖 + RGB 色散轉場）
   ├─ art.js               以程式繪製的資源卡片貼圖
   ├─ kinetic-grid.js      互動背景網格（格線朝游標彎曲、節點發亮、點擊產生漣漪）
   ├─ text-fx.js           中文斷詞逐字揭示、亂碼解碼
   └─ audio.js             背景音樂播放清單（10 首依序循環、下一首、靜音淡出）＋介面提示音
```

## 行為說明

- 載入畫面：「Loading」字母依序閃現，後面有一道條紋光掃過（由「LoadingLines」元件移植成純 CSS，原版是 React／Tailwind；
  配色從原本的彩虹改成臺北科大藍綠），下方小字顯示 000→100。跑完後出現「進入 Re·Bo」（播放音樂）與「靜音進入」。
- 背景音樂：10 首 CC0 純音樂（OpenGameArt：vitalezzz 8 首、The Cynic Project 2 首；授權逐首確認，見
  `assets/audio/bgm/CREDITS.txt`）。點「進入 Re·Bo」後從隨機一首開始，之後照清單順序播放，最後一首播完回到第一首。
  導覽列右上：聲音鍵開關音樂（淡出後暫停），旁邊的「下一首」鍵直接換歌，換歌時下方會短暫顯示曲名。
  手機鎖定畫面／耳機的播放、暫停、下一首也能控制（Media Session）。只在使用者點擊後才播放，不會自動播放。
- 所有路徑皆為相對路徑，可部署在網域根目錄或 repo 子路徑（例如 GitHub Pages 的 `/<repo>/`）。
- 沒有 WebGL、軟體算圖、或 CDN 被擋／太晚載入時，會自動退回 CSS 背景與純內容版面。
- 支援 `prefers-reduced-motion`：不啟用平滑捲動、釘選與動畫。
- 互動背景（`kinetic-grid.js`）：整頁最底層是一張固定的畫布網格，深色區塊是透明的，所以網格從後面透出來；
  淺色區塊不透明，會蓋住它。滑鼠靠近時格線會朝游標彎曲、附近格線變藍、節點變綠，點擊任何地方會送出一圈綠色漣漪。
  由「KineticGrid」畫布元件移植成原生 JS（原版是 React / Tailwind），改成臺北科大藍綠配色、支援高解析度螢幕，
  靜止時自動休眠。只有有滑鼠的裝置才會跟著游標；觸控裝置只有點擊漣漪，「減少動態」模式只畫靜態網格。
- 互動按鈕：滑鼠移上去時，按鈕左邊的小方塊會展開填滿整個按鈕，文字換成帶箭頭的版本
  （由「InteractiveHoverButton」元件移植成 CSS）。沒有 JavaScript 時仍是普通按鈕；觸控裝置不套用 hover 效果。
- 資源預覽（`art.js` + `distort.js`）：四張以程式繪製的型錄卡片（16:10，米色紙底、低彩度色塊、深色線稿，霧面平面風格）。
  預覽框比例不同時，卡片會整張完整顯示（不裁切、不拉伸），多出的邊用同樣的紙色補滿；只有切換的瞬間有輕微波紋與色偏。
- 色調：採用臺北科大校徽的藍（#2f3b94）與綠（#0c9649）。校徽原色在深色底上太暗、讀不清楚，
  所以深色區塊用較淺的藍／綠，淺色區塊用校徽原色（`styles.css` 的 `--accent` / `--accent-2`）。
- Hero 校徽：由團隊提供的校徽點陣圖描邊成向量（字母與藍色弧形照原形描；綠色條紋逐條擬合成直邊，
  比例不變），再以 three.js 做成有厚度的立體標誌。滑鼠移動時整個校徽轉向游標，藍弧與綠紋在前層、
  文字在後層，所以轉動時會看出前後層次；靜止時三層完全對齊，看起來就是平面校徽。
  深色底上採反白版（TAIPEI 白、TECH 淺灰），沒有發光或光暈。點左上角 Re·Bo 會讓校徽轉一圈、綠紋依序波動。
- Hero：校徽畫布固定在背景，標題區塊隨頁面捲走；淺色區塊蓋住 hero 之後，hero 會被隱藏，不會從透明的深色區塊透出來。
- 內容標示：目前 MVP 只有「資源租借」；二手交易、私訊、檢舉與學校信箱限制標為「規劃中」，規則標為「草案」。

## 版權與參考

互動手法的靈感來自 vault.hyperiux.com；本站的程式、shader、文案與圖像皆為原創，沒有使用其程式碼或素材。
