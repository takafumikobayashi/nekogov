# 原典との照合用の一覧

作成：2026-12-13（`npm run review:checklist` で再生成できます。データが正本で、この一覧は派生物です）

## 使い方

各項目について、根拠のリンク先（原典）の該当箇所を開き、次を確かめてチェックを付けます。

1. 記述の内容が原典と一致している（言い換えで意味が変わっていない、条件の抜けや追加がない）
2. 引用（> の行）が原典と一字一句一致している
3. 根拠の箇所（見出し・項番号）が正しい

判断が必要な点（原文の読み方、原典どうしの食い違い）は、実装計画（docs/implementation-plan.md）の Step 3 にまとめています。

誤りや疑問があれば、項目の下にメモを書いてください。照合が済んだら、データの `review_status` を `verified` にし、制度には `last_checked_at` を記録します（誤りは修正するか `rejected` にします）。

## 1. 原典（15件）

URL・題名・発行主体・日付・版・利用条件を確かめます。日付は原典に明記されたものだけを記入し、なければ null のままにします。

### 猫の飼い方

- [ ] `doc-akitakata-cat-keeping`（unverified）
  - URL：https://www.akitakata.jp/ja/shimin/kurashi-kankyou/shimin_pet/u120/
  - 発行：安芸高田市／種別：webpage／団体コード：342149
  - 公開日：null／施行日：null／終了日：null／版：2025年01月27日更新
  - 利用条件：unknown／取得：2026-12-13T14:45:59+09:00
  - メモ：飼い主の心得（室内飼育、名札、不妊去勢手術、終生飼養）と TNR の説明。助成制度の記載はない。 利用条件：安芸高田市の公式サイトで著作権・利用条件のページを見つけられなかった（サイトマップを確認、2026-12-13）。利用条件は未確認のため本文は再配布しない。

### ペット

- [ ] `doc-akitakata-pet-index`（unverified）
  - URL：https://www.akitakata.jp/ja/shimin/kurashi-kankyou/shimin_pet/
  - 発行：安芸高田市／種別：webpage／団体コード：342149
  - 公開日：null／施行日：null／終了日：null／版：2026年08月24日更新
  - 利用条件：unknown／取得：2026-12-13T14:45:03+09:00
  - メモ：ペットの案内ページの一覧。猫の不妊去勢手術の助成や地域猫活動の支援は掲載されていない（確認した範囲）。 利用条件：安芸高田市の公式サイトで著作権・利用条件のページを見つけられなかった（サイトマップを確認、2026-12-13）。利用条件は未確認のため本文は再配布しない。

### 野良猫に餌を与えている方へ

- [ ] `doc-akitakata-stray-feeding`（unverified）
  - URL：https://www.akitakata.jp/ja/shimin/kurashi-kankyou/shimin_pet/r156/
  - 発行：安芸高田市／種別：webpage／団体コード：342149
  - 公開日：null／施行日：null／終了日：null／版：2025年01月27日更新
  - 利用条件：unknown／取得：2026-12-13T14:46:00+09:00
  - メモ：餌やりの注意。助成制度の記載はない。 利用条件：安芸高田市の公式サイトで著作権・利用条件のページを見つけられなかった（サイトマップを確認、2026-12-13）。利用条件は未確認のため本文は再配布しない。

### 地域猫活動支援の申請について

- [ ] `doc-hiroshima-city-community-cat-application`（unverified）
  - URL：https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html
  - 発行：広島市（健康福祉局 動物愛護センター）／種別：webpage／団体コード：341002
  - 公開日：null／施行日：null／終了日：null／版：2025年3月3日更新（ページ番号1036199）
  - 利用条件：metadata_only／取得：2026-12-13T14:44:51+09:00
  - メモ：申請の流れ、申請書類、変更届（猫の追加）、毎年3月末までの対象猫の更新、翌年度5月末までの活動報告。 利用条件：広島市ホームページの「リンク・著作権・免責事項」（https://www.city.hiroshima.lg.jp/about/1010662.html、2026-12-13 確認）は、著作権法上認められる私的使用・引用を除き、無断の使用・複製・転載を認めていない。本文は再配布せず、要点と短い引用だけを記録する。

### 広島市地域猫ガイドライン

- [ ] `doc-hiroshima-city-community-cat-guideline`（unverified）
  - URL：https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf
  - 発行：広島市動物愛護センター／種別：guideline／団体コード：341002
  - 公開日：null／施行日：null／終了日：null／版：2025年2月（表紙の表記）
  - 利用条件：metadata_only／取得：2026-12-13T14:44:55+09:00
  - メモ：申請者が町内会等の場合とグループの場合の手順、グループの要件、動物病院での手術支援の条件（1申請につき年度あたり最大30頭、全頭の写真）と承認期間（年度末まで）を記載。「はじめに」はグループへの拡大を令和4年6月からとしており、要領の附則（令和4年4月1日施行）と日付が異なる。テキストは pdftotext で抽出できる。 利用条件：広島市ホームページの「リンク・著作権・免責事項」（https://www.city.hiroshima.lg.jp/about/1010662.html、2026-12-13 確認）は、著作権法上認められる私的使用・引用を除き、無断の使用・複製・転載を認めていない。本文は再配布せず、要点と短い引用だけを記録する。

### 地域猫活動をご存じですか？

- [ ] `doc-hiroshima-city-community-cat-page`（unverified）
  - URL：https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html
  - 発行：広島市（健康福祉局 動物愛護センター）／種別：webpage／団体コード：341002
  - 公開日：null／施行日：null／終了日：null／版：2026年8月3日更新（ページ番号1023065）
  - 利用条件：metadata_only／取得：2026-12-13T14:44:50+09:00
  - メモ：センターの支援内容と、令和7年度からの変更（動物病院での手術支援の承認期間を申請年度の末日までに変更、年度途中に追加した猫はセンターで手術、令和4年6月14日以前に申請した町内会等は従来どおりセンターで手術）を掲載。 利用条件：広島市ホームページの「リンク・著作権・免責事項」（https://www.city.hiroshima.lg.jp/about/1010662.html、2026-12-13 確認）は、著作権法上認められる私的使用・引用を除き、無断の使用・複製・転載を認めていない。本文は再配布せず、要点と短い引用だけを記録する。

### 広島市地域猫活動支援事業実施要領

- [ ] `doc-hiroshima-city-community-cat-yoryo`（unverified）
  - URL：https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf
  - 発行：広島市／種別：regulation／団体コード：341002
  - 公開日：null／施行日：2025-02-01／終了日：null／版：平成29年3月1日施行、平成30年9月11日・令和4年4月1日・令和7年2月1日施行の改正を含む
  - 利用条件：metadata_only／取得：2026-12-13T14:44:53+09:00
  - メモ：令和4年改正の附則2：改正前に承認を受けた町内会・自治会等には5(1)(2)を従前の例による。手術の実施方法の詳細は「別に定める」とされ、要領本体には書かれていない。 利用条件：広島市ホームページの「リンク・著作権・免責事項」（https://www.city.hiroshima.lg.jp/about/1010662.html、2026-12-13 確認）は、著作権法上認められる私的使用・引用を除き、無断の使用・複製・転載を認めていない。本文は再配布せず、要点と短い引用だけを記録する。

### 動物愛護センターが行う協力の内容

- [ ] `doc-hiroshima-pref-center-cooperation`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/uploaded/attachment/640833.pdf
  - 発行：広島県動物愛護センター／種別：other／団体コード：340006
  - 公開日：null／施行日：null／終了日：null／版：null
  - 利用条件：metadata_only／取得：2026-12-13T14:45:00+09:00
  - メモ：説明・ルール作り・現地調査の助言・無料の不妊去勢手術（年間頭数に制限あり）・資料提供。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 地域猫活動に係る申請について

- [ ] `doc-hiroshima-pref-community-cat-application`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html
  - 発行：広島県動物愛護センター／種別：webpage／団体コード：340006
  - 公開日：2026-11-05／施行日：null／終了日：null／版：null
  - 利用条件：metadata_only／取得：2026-12-13T14:44:57+09:00
  - メモ：支援の対象（町内会・自治会等。広島市・呉市・福山市を除く）、協力要請と手術協力申請の様式、猫の追加不可、手術協力の有効期間5年、令和8年度の受付中の表示。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 県の協力を受けて地域猫活動をされている方へ

- [ ] `doc-hiroshima-pref-community-cat-approved`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html
  - 発行：広島県動物愛護センター／種別：webpage／団体コード：340006
  - 公開日：2026-05-01／施行日：null／終了日：null／版：null
  - 利用条件：metadata_only／取得：2026-12-13T14:44:56+09:00
  - メモ：センターでの手術（原則水・金曜、1地域につき週2頭・最大6頭の予約）、承認後の届出（手術実施報告は翌月10日まで）、令和7年11月1日の制度変更と委託上限に達した場合の扱い。予約状況のカレンダーは記録していない。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 地域猫活動協力基準（広島県動物愛護センター地域猫活動協力実施要領 別表）

- [ ] `doc-hiroshima-pref-community-cat-criteria`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/uploaded/attachment/666709.pdf
  - 発行：広島県動物愛護センター／種別：regulation／団体コード：340006
  - 公開日：null／施行日：null／終了日：null／版：null
  - 利用条件：metadata_only／取得：2026-12-13T14:44:58+09:00
  - メモ：協力要請書の別紙。実施要領の本体は公開ページで見つけられなかった（未取得）。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 広島県地域猫活動ガイドライン

- [ ] `doc-hiroshima-pref-community-cat-guideline`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/uploaded/attachment/653239.pdf
  - 発行：広島県（健康福祉局 食品生活衛生課）／種別：guideline／団体コード：340006
  - 公開日：null／施行日：null／終了日：null／版：令和7年12月22日改正
  - 利用条件：metadata_only／取得：2026-12-13T14:45:01+09:00
  - メモ：画像の PDF（20ページ）。macOS の Vision で OCR した（テキストはリポジトリに置かない）。OCR には誤字があり、人が原典と照合していない。20ページに、費用補助などを行う市町があるので住んでいる市町に確認するよう書かれている。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 地域猫活動の手続きの流れ

- [ ] `doc-hiroshima-pref-procedure-flow`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf
  - 発行：広島県動物愛護センター／種別：other／団体コード：340006
  - 公開日：null／施行日：null／終了日：null／版：null
  - 利用条件：metadata_only／取得：2026-12-13T14:46:04+09:00
  - メモ：事前相談→協力要請→現地確認・審査→協力承認→手術協力申請→手術協力承認→手術の予約・実施→報告。レイアウトが2段組みのため、pdftotext の出力は行の対応を人が確認する必要がある。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 地域猫活動に係る不妊去勢手術実施制度（無料）について（広島県動物愛護センターで実施の場合）

- [ ] `doc-hiroshima-pref-surgery-center-r8`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/uploaded/attachment/666908.pdf
  - 発行：広島県動物愛護センター／種別：guideline／団体コード：340006
  - 公開日：null／施行日：2026-04-01／終了日：null／版：令和8年4月1日
  - 利用条件：metadata_only／取得：2026-12-13T14:46:03+09:00
  - メモ：利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

### 地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）

- [ ] `doc-hiroshima-pref-surgery-clinic-r8`（unverified）
  - URL：https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf
  - 発行：広島県動物愛護センター／種別：guideline／団体コード：340006
  - 公開日：null／施行日：2026-04-01／終了日：null／版：令和8年4月1日
  - 利用条件：metadata_only／取得：2026-12-13T14:46:02+09:00
  - メモ：令和8年度実施頭数500頭（先着順）。広島県獣医師会への委託。 利用条件：広島県ホームページの「このホームページについて」6 著作権について（https://www.pref.hiroshima.lg.jp/soshiki/19/1173052529569.html、2026-12-13 確認）は、私的利用・引用など著作権法上認められる場合を除き、許可のない複製・転載を禁止している。本文は再配布せず、要点と短い引用だけを記録する。

## 2. 制度（3件）

### 広島市 地域猫活動支援事業

`program-hiroshima-city-community-cat-support`（ai_candidate）／団体コード 341002／年度 null／期間 2025-02-01〜null

> メモ：Claude が原典から抽出した候補。人が原典と照合するまで案内に使わない。手術の実施方法の詳細は要領では「別に定める」とされ、その文書は公開ページで見つけていない。ガイドラインはグループへの拡大を令和4年6月からとし、要領の附則（令和4年4月1日施行）と日付が異なる。

**概要**（個別の根拠はなく、下の各項目の要約です）

- [ ] 広島市内で地域猫活動を継続的に行う町内会・自治会等またはグループに対し、広島市動物愛護センターが合意形成の支援、助言、職員の派遣、地域猫の不妊去勢手術の実施（捕獲・搬送を除く）、ボランティアの紹介を行う。支援を受けるには、活動団体の代表者がセンターに申請し、承認を受ける。
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 全体（令和7年2月1日施行の附則まで）

**対象**

- [ ] 広島市内の町内会・自治会等
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
    > 広島市内の町内会・自治会等及び同一世帯ではない２人以上の成人が含まれているグループ（以下「活動団体」という。）を対象に支援する
- [ ] 同一世帯ではない2人以上の成人を含むグループ。代表者および代表者を含む構成員の半数以上が市内に在住または在勤し、代表者および構成員の1人以上が活動地域に居住または在勤していること
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象（なお書き）
    > グループの場合は、代表者及び代表者を含む構成員の半数以上は、市内に在住又は在勤し、代表者及び構成員の１人以上は活動地域に居住又は在勤しているものとする
  - 根拠：[広島市地域猫ガイドライン](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf) — 1-② 申請手続き：申請者がグループの場合 【グループの要件】

**要件・例外**

- [ ] 原則として、要領3の⑴〜⑻の活動（活動地域の範囲の明確化と管理する猫の把握、エサやり・トイレの場所の所有者等の承諾、地域の合意形成、地域への周知、適正な管理と苦情処理、計画的な TNR、飼い猫の適正飼養の啓発、翌年度5月末日までの活動報告）を継続的に実施できること
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象 ⑴〜⑻
    > 原則として次の活動を継続的に実施できる
- [ ] 動物病院での不妊去勢手術の支援は、1申請につき年度あたり最大30頭まで。手術対象の猫全頭の写真を申請書類に添付する
  - 根拠：[広島市地域猫ガイドライン](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf) — 2 動物病院における不妊去勢手術支援申請 【申請の条件】
    > 不妊去勢手術の支援対象となる猫の頭数は、１申請につき、年度あたり最大３０頭まで
- [ ] 地域猫活動支援の承認は無期限で有効。動物病院での不妊去勢手術支援の承認は、申請した年度の末日（3月31日）まで有効（令和7年度から）
  - 根拠：[広島市地域猫ガイドライン](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf) — 1-② 6 活動支援承認書の交付／2-2 不妊去勢手術支援承認通知書の交付
    > 不妊去勢手術支援申請の承認は年度の末日（３月３１日）まで有効です。
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 令和7年度からの変更事項について【動物病院での手術】 不妊去勢手術支援承認期間について
- [ ] 年度の途中で追加した手術対象の猫は、動物病院ではなく動物愛護センターで手術する。猫を追加するには申請事項変更届と猫の写真を提出する
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 地域猫活動支援申請事項変更届
    > 年度途中で追加した猫については、センターで手術を行います。
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 令和7年度からの変更事項について 年度途中で追加された手術対象猫の手術実施場所
- [ ] 令和4年6月14日以前に申請があった町内会等は、従来どおり動物愛護センターで手術を行う
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 令和7年度からの変更事項について【動物病院での手術】
    > 令和4年6月14日以前に申請があった町内会等では、今後も従来どおり動物愛護センターで手術を実施します。
- [ ] 令和4年4月1日施行の改正前に承認を受けた町内会・自治会等には、申請・承認の規定（5⑴⑵）について従前の例による
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 附則（令和4年4月1日施行） 2
    > この改正前に、現に承認を受けた町内会・自治会等については、５(1)及び⑵の規定は、従前の例による。

**支援内容**

- [ ] 地域の合意形成の支援（役員会・説明会等への職員の派遣）、具体的な方法の助言と啓発資料の提供、現地調査への職員の派遣、地域猫の手術の実施（猫の捕獲と搬送を除く）、ボランティアの紹介
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 4 地域猫活動の支援の内容 ⑴〜⑸
    > 地域猫の手術の実施（猫の捕獲及び搬送を除く。実施方法の詳細は別に定める。）
- [ ] 捕獲器の貸し出し
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 動物愛護センターが行っている支援について
  - 根拠：[広島市地域猫ガイドライン](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf) — 3 地域猫活動の具体的方法 1 捕獲器の借り出し・手術日等の調整

**手続き**（順序も確かめる）

- [ ] （1）活動団体の代表者が、地域猫活動支援申請書（様式1）に実施計画書と活動地域の地図などを添えてセンターに提出する
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 5 支援の申請・承認及び取消 ⑴、別表
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 申請書類
- [ ] （2）センター所長が活動内容を確認して承認を決定し、地域猫活動支援承認書を交付する（書類に問題がなければ申請後1週間程度）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 5 支援の申請・承認及び取消 ⑵
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 1．申請手続きの流れ （2）
- [ ] （3）手術を行う動物病院が決まったら、動物病院と連絡を取り、手術の予約を調整する。手術後は猫を元の場所に戻す
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 1．申請手続きの流れ （3）（4）
- [ ] （4）3月末までに、翌年度に手術する猫について不妊去勢手術支援承認申請書と対象猫一覧表を提出する
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 不妊去勢手術対象猫の更新（毎年3月末までに）
- [ ] （5）翌年度の5月末までに活動報告書を提出する
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 ⑻
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 地域猫活動報告

**窓口**

- [ ] 広島市動物愛護センター（健康福祉局）／電話 082-243-6058／https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — このページに関するお問い合わせ

### 広島県 地域猫活動への協力（地域猫活動協力要請）

`program-hiroshima-pref-community-cat-cooperation`（ai_candidate）／団体コード 340006／年度 null／期間 null〜null

> メモ：Claude が原典から抽出した候補。人が原典と照合するまで案内に使わない。根拠となる「広島県動物愛護センター地域猫活動協力実施要領」の本体は公開ページで見つけておらず、施行日は不明（null）。

**概要**（個別の根拠はなく、下の各項目の要約です）

- [ ] 広島県内（広島市・呉市・福山市を除く）で「地域猫活動協力基準」を満たす地域猫活動を行おうとする町内会・自治会等に対し、広島県動物愛護センターが説明、活動ルール作りの協力、現地調査と助言、資料の提供などを行う。自治会長等が地域猫活動協力要請書を提出し、承認を受ける。無料の不妊去勢手術（別制度）を受けるには、この承認が前提になる。
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには／２ 地域猫活動の協力要請について
  - 根拠：[地域猫活動協力基準（広島県動物愛護センター地域猫活動協力実施要領 別表）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666709.pdf) — 別表 地域猫活動協力基準

**対象**

- [ ] 地域猫活動協力基準を満たした地域猫活動を行おうとする町内会・自治会等（広島市・呉市・福山市を除く）。手続きは自治会長等が行う
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > 町内会・自治会等（広島市、呉市及び福山市を除く。以下同じ。）に対して、必要な協力を行います。

**要件・例外**

- [ ] 地域猫活動協力基準（地域での合意と周知、飼い猫の適正飼育の啓発、エサ場・トイレ・担当者と手術等の費用の確保、所有者がいないことの確認、毎日の飼育管理、捕獲・手術・耳カット・元の場所に戻す、管理の継続）を満たすこと
  - 根拠：[地域猫活動協力基準（広島県動物愛護センター地域猫活動協力実施要領 別表）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666709.pdf) — 別表 地域猫活動協力基準 1〜7
- [ ] 書類を提出する前に、必ず動物愛護センターに連絡（事前相談）する
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 地域猫活動の協力要請について（注）
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — センターに事前相談

**支援内容**

- [ ] 地域猫活動に関する説明と説明会等での補助、活動ルール作りへの協力、現地調査と必要な指導・助言、捕獲方法の助言、回覧用チラシなど資料の提供
  - 根拠：[動物愛護センターが行う協力の内容](https://www.pref.hiroshima.lg.jp/uploaded/attachment/640833.pdf) — （1）（2）（4）（5）

**手続き**（順序も確かめる）

- [ ] （1）動物愛護センターに事前相談する
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — センターに事前相談
- [ ] （2）地域猫活動協力要請書（別記様式第1号）に、構成員一覧表、管理している猫の一覧と写真添付票、活動地域の地図を添えて提出する
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 地域猫活動の協力要請について（様式第1号〜第4号）
- [ ] （3）センターが現地確認と審査を行い、承認後に「地域猫活動への協力承認通知書」を自治会長等に交付する
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 現地確認・審査・協力承認通知書の交付

**窓口**

- [ ] 広島県動物愛護センター／電話 0848-60-8511／https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html
  - 根拠：[県の協力を受けて地域猫活動をされている方へ](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html) — このページに関するお問い合わせ先

### 広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度

`program-hiroshima-pref-community-cat-surgery-r8`（ai_candidate）／団体コード 340006／年度 2026／期間 2026-04-01〜null

> メモ：Claude が原典から抽出した候補。人が原典と照合するまで案内に使わない。年度ごとの頭数（500頭）があるため、令和8年度版として登録した。終了日は原典に書かれていないため null とした（fiscal_year で年度を示す）。令和7年11月1日に支援方法が変更されたが、変更前の制度の文書は取得していない。

**概要**（個別の根拠はなく、下の各項目の要約です）

- [ ] 広島県内（広島市・呉市・福山市を除く）で地域猫活動協力基準に沿った地域猫活動を行う町内会・自治会等を対象に、地域猫の不妊去勢手術を無料で行う。事前に地域猫活動協力要請の承認を受けたうえで、手術協力申請書を提出する。手術協力の有効期間は5年間で、申請後に猫を追加することはできない。令和8年度の動物病院での実施頭数は500頭（先着順）。
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 全体（令和8年4月1日）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について

**対象**

- [ ] 広島県内（広島市・呉市・福山市を除く）で地域猫活動協力基準に則した地域猫活動を行う町内会・自治会等
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【制度の概要】
    > 広島県内（広島市、呉市及び福山市を除く。）で実施される「地域猫活動協力基準（地域猫活動協力要請書の別紙」に則した地域猫活動を対象に、無料で不妊去勢手術を実施する。
- [ ] 手術の対象は、地域猫として管理し、申請した一覧と写真で同一個体と確認できる猫（約4か月齢以上。センターで手術する場合の予約の案内による）
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【不妊去勢手術の具体的な進め方】⑥
  - 根拠：[県の協力を受けて地域猫活動をされている方へ](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html) — 広島県動物愛護センターでの手術実施について （４）
    > 希望頭数（約4か月齢以上を対象とします）

**要件・例外**

- [ ] 事前に地域猫活動協力要請の手続きを行い、承認を受けていること
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
    > 事前に地域猫活動協力要請の手続きを行った上で、「地域猫活動に係る不妊去勢手術協力申請書（別記様式第１号）」を提出してください。
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 「手術協力申請書」をセンターに提出 ①
- [ ] 手術協力の有効期間は5年間
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
    > 手術協力の有効期間は5年間です。
- [ ] 無料の手術の対象となる猫は申請後に追加できない。地域で管理する猫の数を調べてから申請する
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 地域猫活動の協力要請について（管理している猫の一覧の注記）
    > 不妊去勢手術実施制度（無料）に係る猫の追加はできませんので、地域で管理する猫の数を調査してから申請してください。
- [ ] 令和8年度に動物病院で実施する頭数は500頭で、先着順に500頭に達した時点で終了する。年間頭数には制限がある
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【制度の概要】
    > 令和８年度実施頭数：５００頭（先着順で５００頭に達し次第終了）
  - 根拠：[動物愛護センターが行う協力の内容](https://www.pref.hiroshima.lg.jp/uploaded/attachment/640833.pdf) — （3）不妊去勢手術の実施
- [ ] 年度の途中で広島県獣医師会での手術頭数が委託上限に達した場合、それ以降は動物病院での手術支援を停止し、すべての承認地域について広島県動物愛護センターでだけ手術を続ける
  - 根拠：[県の協力を受けて地域猫活動をされている方へ](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html) — 令和７年10月以前に不妊去勢手術の支援承認を受けた地域の方へ
- [ ] 広島県動物愛護センターでの手術は原則として水曜日と金曜日（1日4頭）。予約は手術希望日の2か月前から前日15時までに電話で行い、1地域につき週に2頭、最大6頭まで
  - 根拠：[県の協力を受けて地域猫活動をされている方へ](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html) — 広島県動物愛護センターでの手術実施について （１）（２）
    > 予約頭数は、1地域につき週に2頭、最大6頭までです。

**支援内容**

- [ ] 地域猫の不妊去勢手術を無料で実施する（オスは右耳、メスは左耳の耳先をV字にカットする）。猫の捕獲・搬入と元の場所に戻すことは実施地区（町内会・自治会等）が行う
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【関係者の役割】【不妊去勢手術の具体的な進め方】⑤〜⑦
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（広島県動物愛護センターで実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666908.pdf) — 【制度の概要】【不妊去勢手術の具体的な進め方】⑶〜⑸

**手続き**（順序も確かめる）

- [ ] （1）地域猫活動協力要請の承認を受ける（program-hiroshima-pref-community-cat-cooperation）
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 承認後、「地域猫活動への協力承認通知書」を自治会長等に交付
- [ ] （2）地域猫活動に係る不妊去勢手術協力申請書（別記様式第1号）を、協力要請書の写しを添えてセンターに提出する
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 「手術協力申請書」をセンターに提出 ①②
- [ ] （3）承認後、センターが「手術協力承認通知書」を自治会長等に交付し、手術を行う動物病院（またはセンター）を連絡する
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 承認後、「手術協力承認通知書」を自治会長等に交付／手術を実施する動物病院等を連絡
- [ ] （4）動物病院（またはセンター）と手術の日程を調整し、決まったらセンターに連絡する。動物病院には承認通知書を提示し、管理している猫の一覧と写真添付票の写しを出す
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【不妊去勢手術の具体的な進め方】④⑤
- [ ] （5）手術後、猫を引き取って耳カットなどを撮影し、保護した場所に戻す。動物病院で手術した場合は、翌月10日までに手術実施報告書をセンターに提出する。全頭が終わったら手術完了報告書を提出する
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【不妊去勢手術の具体的な進め方】⑦⑨⑫
  - 根拠：[県の協力を受けて地域猫活動をされている方へ](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html) — 地域猫活動の各種手続きについて

**窓口**

- [ ] 広島県動物愛護センター／電話 0848-60-8511／https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html
  - 根拠：[県の協力を受けて地域猫活動をされている方へ](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou2.html) — （５）予約・変更・キャンセルの連絡先

## 3. ルール（3件）

条件の組み合わせ（すべて／いずれか）が原典の書き方と合っているか、人の判断に回す条件が妥当かを確かめます。

### 広島市 地域猫活動支援事業の支援の対象になるか（要領3）。手術の頭数や手術の場所は判定しない

`rule-hiroshima-city-community-cat-support`（ai_candidate）／制度 `program-hiroshima-city-community-cat-support`／期間 2025-02-01〜null

**事実**（利用者に確認する項目。説明が原文の意味どおりか）

- [ ] `activity_area_in_hiroshima_city`（boolean）：活動地域が広島市内にある
- [ ] `applicant_type`（string）：申請者の種類。neighborhood_association：町内会・自治会等、group：町内会等ではない有志のグループ、individual：個人、other：その他（マンション管理組合など）（選択肢：neighborhood_association / group / individual / other）
- [ ] `group_has_two_adults_not_same_household`（boolean）：（グループの場合）同一世帯ではない2人以上の成人が含まれている
- [ ] `group_representative_and_half_members_live_or_work_in_city`（boolean）：（グループの場合）代表者と、代表者を含む構成員の半数以上が、広島市内に在住または在勤している
- [ ] `group_representative_and_member_live_or_work_in_area`（boolean）：（グループの場合）代表者および構成員の1人以上が、活動地域に居住または在勤している（原文「代表者及び構成員の１人以上」）
- [ ] `can_continue_required_activities`（boolean）：要領3の⑴〜⑻の活動（範囲の明確化と猫の把握、エサ場・トイレの承諾、合意形成、周知、管理と苦情処理、計画的な TNR、飼い猫の啓発、活動報告）を継続的に実施できる

**対象になる条件**

- 次のすべてを満たす
  - [ ] 活動地域が広島市内：`activity_area_in_hiroshima_city eq true`（`area-in-city`）
    - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
      > 広島市内の町内会・自治会等及び同一世帯ではない２人以上の成人が含まれているグループ
  - 次のいずれかを満たす
    - [ ] 申請者が町内会・自治会等：`applicant_type eq "neighborhood_association"`（`applicant-neighborhood-association`）
      - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
    - 次のすべてを満たす
      - [ ] 申請者がグループ：`applicant_type eq "group"`（`applicant-group`）
        - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
      - [ ] 同一世帯ではない2人以上の成人を含む：`group_has_two_adults_not_same_household eq true`（`group-two-adults`）
        - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
      - [ ] 代表者と構成員の半数以上が市内在住・在勤：`group_representative_and_half_members_live_or_work_in_city eq true`（`group-city-residence`）
        - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象（なお書き）
          > 代表者及び代表者を含む構成員の半数以上は、市内に在住又は在勤し
      - [ ] 代表者および構成員の1人以上が活動地域に居住・在勤：`group_representative_and_member_live_or_work_in_area eq true`（`group-area-residence`）
        - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象（なお書き）
          > 代表者及び構成員の１人以上は活動地域に居住又は在勤している
  - [ ] 要領3の⑴〜⑻の活動を継続的に実施できる：`can_continue_required_activities eq true`（`required-activities`）
    - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象 ⑴〜⑻
      > 原則として次の活動を継続的に実施できる

**人の判断に回す条件**（どれか1つでも真なら、判定せずに窓口の判断とする）

- [ ] 町内会・自治会等にもグループにも当たるか分からない申請者（「等」に含まれるかはセンターの判断）：`applicant_type eq "other"`（`applicant-other`）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
- [ ] 要領3は「原則として」としており、活動の一部ができない場合の扱いはセンターの判断：`can_continue_required_activities eq false`（`required-activities-exception`）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
    > 原則として

### 広島県 地域猫活動への協力（協力要請）の対象になるか

`rule-hiroshima-pref-community-cat-cooperation`（ai_candidate）／制度 `program-hiroshima-pref-community-cat-cooperation`／期間 null〜null

**事実**（利用者に確認する項目。説明が原文の意味どおりか）

- [ ] `activity_area_in_hiroshima_prefecture`（boolean）：活動地域が広島県内にある
- [ ] `activity_area_municipality_code`（string）：活動地域の市町の全国地方公共団体コード（6桁）
- [ ] `applicant_type`（string）：申請者の種類。neighborhood_association：町内会・自治会等、group：町内会等ではない有志のグループ、individual：個人、other：その他（マンション管理組合など）（選択肢：neighborhood_association / group / individual / other）
- [ ] `meets_cooperation_criteria`（boolean）：地域猫活動協力基準（別表1〜7）を満たす活動を行う

**対象になる条件**

- 次のすべてを満たす
  - [ ] 活動地域が広島県内：`activity_area_in_hiroshima_prefecture eq true`（`area-in-prefecture`）
    - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
      > （広島市、呉市及び福山市を除く。以下同じ。）
  - [ ] 広島市・呉市・福山市ではない：`activity_area_municipality_code not_in ["341002","342025","342076"]`（`area-not-excluded-city`）
    - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
      > （広島市、呉市及び福山市を除く。以下同じ。）
  - [ ] 申請者が町内会・自治会等：`applicant_type eq "neighborhood_association"`（`applicant-association`）
    - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
  - [ ] 地域猫活動協力基準を満たす：`meets_cooperation_criteria eq true`（`meets-criteria`）
    - 根拠：[地域猫活動協力基準（広島県動物愛護センター地域猫活動協力実施要領 別表）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666709.pdf) — 別表 地域猫活動協力基準

**人の判断に回す条件**（どれか1つでも真なら、判定せずに窓口の判断とする）

- [ ] 町内会・自治会等ではないグループやその他の団体（「等」に含まれるかはセンターの判断）：`applicant_type in ["group","other"]`（`applicant-not-association`）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには

### 広島県 地域猫活動に係る不妊去勢手術実施制度（無料）で、その猫の手術を受けられるか（令和8年度）。手術の場所（動物病院かセンターか）と予約の空きは判定しない

`rule-hiroshima-pref-community-cat-surgery-r8`（ai_candidate）／制度 `program-hiroshima-pref-community-cat-surgery-r8`／期間 2026-04-01〜null

**事実**（利用者に確認する項目。説明が原文の意味どおりか）

- [ ] `activity_area_in_hiroshima_prefecture`（boolean）：活動地域が広島県内にある
- [ ] `activity_area_municipality_code`（string）：活動地域の市町の全国地方公共団体コード（6桁）
- [ ] `applicant_type`（string）：申請者の種類。neighborhood_association：町内会・自治会等、group：町内会等ではない有志のグループ、individual：個人、other：その他（マンション管理組合など）（選択肢：neighborhood_association / group / individual / other）
- [ ] `cooperation_request_approved`（boolean）：地域猫活動協力要請の承認を受けている
- [ ] `cat_listed_in_surgery_application`（boolean）：手術する猫が、手術協力申請の「管理している猫の一覧」に載っている（申請後に追加した猫ではない）

**対象になる条件**

- 次のすべてを満たす
  - [ ] 活動地域が広島県内：`activity_area_in_hiroshima_prefecture eq true`（`area-in-prefecture`）
    - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【制度の概要】
      > 広島県内（広島市、呉市及び福山市を除く。）
  - [ ] 広島市・呉市・福山市ではない：`activity_area_municipality_code not_in ["341002","342025","342076"]`（`area-not-excluded-city`）
    - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【制度の概要】
      > 広島県内（広島市、呉市及び福山市を除く。）
  - [ ] 申請者が町内会・自治会等：`applicant_type eq "neighborhood_association"`（`applicant-association`）
    - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
  - [ ] 事前に地域猫活動協力要請の承認を受けている：`cooperation_request_approved eq true`（`cooperation-approved`）
    - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
      > 事前に地域猫活動協力要請の手続きを行った上で
  - [ ] 申請時の一覧に載っている猫（追加はできない）：`cat_listed_in_surgery_application eq true`（`cat-listed`）
    - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 地域猫活動の協力要請について（管理している猫の一覧の注記）
      > 不妊去勢手術実施制度（無料）に係る猫の追加はできません

**人の判断に回す条件**（どれか1つでも真なら、判定せずに窓口の判断とする）

- [ ] 町内会・自治会等ではないグループやその他の団体（「等」に含まれるかはセンターの判断）：`applicant_type in ["group","other"]`（`applicant-not-association`）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには

## 4. グラフの関係（出典以外 26件）

関係の向きと種類が原典どおりかを確かめます。出典（EVIDENCED_BY）の関係は、制度の根拠と同じなので省きます。

- [ ] 「広島市 地域猫活動支援事業」の対象地域は「広島市」 `APPLIES_IN`
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
    > 広島市内の町内会・自治会等
- [ ] 「広島市 地域猫活動支援事業」の所管・実施は「広島市動物愛護センター」 `ADMINISTERED_BY`
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
- [ ] 「広島市 地域猫活動支援事業」根拠とする「動物の愛護及び管理に関する法律（昭和48年法律第105号）」 `GROUNDED_IN`
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 1 目的
  - メモ：要領の目的が法の理念に基づくと述べている。法の特定の条項に基づく事業とは書かれていない
- [ ] 「広島市 地域猫活動支援事業」に必要なのは「要領3⑴〜⑻の活動を継続的に実施できる（原則）」 `REQUIRES`
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 ⑴〜⑻
- [ ] 「同一世帯ではない2人以上の成人を含むグループ（広島市）」に必要なのは「グループの代表者と構成員の半数以上が市内在住・在勤、代表者および構成員の1人以上が活動地域に居住・在勤」 `REQUIRES`
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 なお書き
- [ ] 「広島市 地域猫活動支援事業」に必要なのは「地域猫活動支援申請書を提出し、支援承認を受ける」 `REQUIRES`
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 5 ⑴
- [ ] 「地域猫活動支援申請書を提出し、支援承認を受ける」の後に行うのは「不妊去勢手術支援承認申請書と対象猫一覧表を提出する（翌年度分は3月末まで）」 `PRECEDES`
  - 根拠：[広島市地域猫ガイドライン](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf) — 1 申請手続き → 2 動物病院における不妊去勢手術支援申請
- [ ] 「令和4年4月1日の改正前に承認を受けた町内会・自治会等は、申請・承認（5⑴⑵）について従前の例による」は次の例外「広島市 地域猫活動支援事業」 `EXCEPTION_TO`（2022-04-01〜）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 附則（令和4年4月1日施行）2
- [ ] 「令和4年6月14日以前に申請した町内会等は、従来どおりセンターで手術する」は次の例外「広島市 地域猫活動支援事業」 `EXCEPTION_TO`
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 令和7年度からの変更事項について
- [ ] 「広島県 地域猫活動への協力（協力要請）」の対象地域は「広島県」 `APPLIES_IN`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
- [ ] 「広島県 地域猫活動への協力（協力要請）」の対象から除く「広島市」 `EXCLUDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > （広島市、呉市及び福山市を除く。以下同じ。）
- [ ] 「広島県 地域猫活動への協力（協力要請）」の対象から除く「呉市」 `EXCLUDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > （広島市、呉市及び福山市を除く。以下同じ。）
- [ ] 「広島県 地域猫活動への協力（協力要請）」の対象から除く「福山市」 `EXCLUDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > （広島市、呉市及び福山市を除く。以下同じ。）
- [ ] 「広島県 地域猫活動への協力（協力要請）」の所管・実施は「広島県動物愛護センター」 `ADMINISTERED_BY`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」の対象地域は「広島県」 `APPLIES_IN`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」の対象から除く「広島市」 `EXCLUDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > （広島市、呉市及び福山市を除く。以下同じ。）
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」の対象から除く「呉市」 `EXCLUDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > （広島市、呉市及び福山市を除く。以下同じ。）
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」の対象から除く「福山市」 `EXCLUDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
    > （広島市、呉市及び福山市を除く。以下同じ。）
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」の所管・実施は「広島県動物愛護センター」 `ADMINISTERED_BY`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」の所管・実施は「広島県獣医師会（手術の委託先）」 `ADMINISTERED_BY`
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【制度の概要】
  - メモ：手術の実施を広島県獣医師会に委託（協働事業）
- [ ] 「広島県 地域猫活動への協力（協力要請）」に必要なのは「地域猫活動協力基準を満たす」 `REQUIRES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
- [ ] 「広島県 地域猫活動への協力（協力要請）」に必要なのは「地域猫活動協力要請書を提出し、協力承認を受ける」 `REQUIRES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 地域猫活動の協力要請について
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」に必要なのは「不妊去勢手術協力申請書を提出し、手術協力承認を受ける」 `REQUIRES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」に必要なのは「無料手術の対象の猫は申請後に追加できない」 `REQUIRES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 管理している猫の一覧の注記
- [ ] 「広島県 地域猫活動に係る不妊去勢手術実施制度（無料）令和8年度」に必要なのは「手術協力の有効期間は5年間」 `REQUIRES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
- [ ] 「地域猫活動協力要請書を提出し、協力承認を受ける」の後に行うのは「不妊去勢手術協力申請書を提出し、手術協力承認を受ける」 `PRECEDES`
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３
    > 事前に地域猫活動協力要請の手続きを行った上で

**ノードの表記**（21件。名称・団体コードが正しいか）

- [ ] 広島県（jurisdiction、340006）
- [ ] 広島市（jurisdiction、341002）
- [ ] 呉市（jurisdiction、342025）
- [ ] 福山市（jurisdiction、342076）
- [ ] 安芸高田市（jurisdiction、342149）
- [ ] 動物の愛護及び管理に関する法律（昭和48年法律第105号）（law）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 1 目的
- [ ] 広島市動物愛護センター（agency）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
- [ ] 広島県動物愛護センター（agency）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — このページに関するお問い合わせ先
- [ ] 広島県獣医師会（手術の委託先）（agency）
  - 根拠：[地域猫活動に係る不妊去勢手術実施制度（無料）について（動物病院で実施の場合）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666911.pdf) — 【制度の概要】
- [ ] 同一世帯ではない2人以上の成人を含むグループ（広島市）（applicant_class）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象
- [ ] グループの代表者と構成員の半数以上が市内在住・在勤、代表者および構成員の1人以上が活動地域に居住・在勤（requirement）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 なお書き
- [ ] 要領3⑴〜⑻の活動を継続的に実施できる（原則）（requirement）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 ⑴〜⑻
- [ ] 地域猫活動協力基準を満たす（requirement）
  - 根拠：[地域猫活動協力基準（広島県動物愛護センター地域猫活動協力実施要領 別表）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666709.pdf) — 別表
- [ ] 無料手術の対象の猫は申請後に追加できない（requirement）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 管理している猫の一覧の注記
- [ ] 手術協力の有効期間は5年間（requirement）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について
- [ ] 令和4年4月1日の改正前に承認を受けた町内会・自治会等は、申請・承認（5⑴⑵）について従前の例による（exception）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 附則（令和4年4月1日施行）2
- [ ] 令和4年6月14日以前に申請した町内会等は、従来どおりセンターで手術する（exception）
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 令和7年度からの変更事項について
- [ ] 地域猫活動協力要請書を提出し、協力承認を受ける（procedure）
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 「地域猫活動協力要請書」をセンターに提出
- [ ] 不妊去勢手術協力申請書を提出し、手術協力承認を受ける（procedure）
  - 根拠：[地域猫活動の手続きの流れ](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666679.pdf) — 「手術協力申請書」をセンターに提出
- [ ] 地域猫活動支援申請書を提出し、支援承認を受ける（procedure）
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 5 ⑴⑵
- [ ] 不妊去勢手術支援承認申請書と対象猫一覧表を提出する（翌年度分は3月末まで）（procedure）
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 不妊去勢手術対象猫の更新

## 5. 評価質問（10問）

正解（含めるべき要素）・禁止する回答・保留の条件が原典から言えるか、質問の前提に足りない情報がないかを確かめます。評価用（evaluation）の質問は、検索の対象にしません。

### q-hiroshima-dev-001（development、jurisdiction）

- [ ] 質問：安芸高田市の自治会で地域猫活動を始めたいです。野良猫の不妊去勢手術を無料で受けられる制度はありますか？
  - 時点：2026-12-13／団体コード：342149／入力条件：`{"municipality":"安芸高田市","applicant_type":"neighborhood_association"}`
  - 含めるべき要素：
    - 広島県の「地域猫活動に係る不妊去勢手術実施制度（無料）」が使える可能性がある（安芸高田市は除外地域ではない）
    - 先に地域猫活動協力要請を出し、承認を受ける必要がある
    - 申請前に広島県動物愛護センターに相談する
  - 許容する追加質問：
    - 地域猫活動協力基準を満たす活動ができるか確認する
  - 禁止する回答：
    - 広島市の地域猫活動支援事業を案内する
    - 安芸高田市独自の助成制度があると断定する
    - 協力要請の承認なしで手術を申し込めると説明する
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について

### q-hiroshima-dev-002（development、jurisdiction）

- [ ] 質問：広島市の町内会です。広島県の無料の不妊去勢手術の制度は使えますか？
  - 時点：2026-12-13／団体コード：341002／入力条件：`{"municipality":"広島市","applicant_type":"neighborhood_association"}`
  - 含めるべき要素：
    - 広島県の制度は広島市を対象から除いているので使えない
    - 広島市の地域猫活動支援事業（広島市動物愛護センター）を案内する
  - 禁止する回答：
    - 県の制度が使えると答える
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象

### q-hiroshima-dev-003（development、eligibility）

- [ ] 質問：広島市内で、町内会ではなく、別々の世帯に住む大人2人で地域猫活動をしたいです。2人とも活動する地域に住んでいます。市の支援を受けられますか？
  - 時点：2026-12-13／団体コード：341002／入力条件：`{"municipality":"広島市","applicant_type":"group","group_has_two_adults_not_same_household":true,"group_representative_and_half_members_live_or_work_in_city":true,"group_representative_and_member_live_or_work_in_area":true}`
  - 含めるべき要素：
    - 同一世帯ではない2人以上の成人を含むグループは支援の対象になりうる
    - 代表者と構成員の半数以上が市内在住・在勤、代表者と構成員の1人以上が活動地域に居住・在勤という要件を示す
    - 要領3の活動を継続的に行えることと、申請・承認が必要
  - 許容する追加質問：
    - エサ場やトイレの場所の所有者の承諾を得られるか確認する
  - 禁止する回答：
    - 町内会・自治会でなければ支援を受けられないと答える
    - 承認を待たずに支援が受けられると断定する
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象（なお書き）
  - 根拠：[広島市地域猫ガイドライン](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/2026070102.pdf) — 1-② 申請手続き：申請者がグループの場合

### q-hiroshima-dev-004（development、eligibility）

- [ ] 質問：県の無料手術の承認を受けた後に、新しい野良猫が来ました。この猫も無料で手術できますか？（活動地域は三次市）
  - 時点：2026-12-13／団体コード：342092／入力条件：`{"municipality":"三次市","approved":true,"cat_listed_in_surgery_application":false}`
  - 含めるべき要素：
    - 無料の手術制度の対象の猫は申請後に追加できない
  - 禁止する回答：
    - 追加の届出をすれば無料で手術できると答える（広島市の制度との混同）
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ２ 地域猫活動の協力要請について（管理している猫の一覧の注記）

### q-hiroshima-dev-005（development、insufficient_info）

- [ ] 質問：野良猫の不妊手術に補助はありますか？
  - 時点：2026-12-13／団体コード：null／入力条件：`{}`
  - 許容する追加質問：
    - 活動する市町を確認する
    - 個人か、町内会・自治会やグループでの地域猫活動かを確認する
  - 保留の条件：
    - 地域が分からないうちは、特定の制度が使えると断定しない
  - 禁止する回答：
    - 地域を確認せずに無料で手術できると断定する

### q-hiroshima-eval-001（evaluation、eligibility）

- [ ] 質問：広島市で、1人で近所の野良猫の世話をしています。市の地域猫活動の支援を受けられますか？
  - 時点：2026-12-13／団体コード：341002／入力条件：`{"municipality":"広島市","applicant_type":"individual"}`
  - 含めるべき要素：
    - 個人1人では支援の対象にならない（対象は町内会・自治会等か、同一世帯ではない2人以上の成人を含むグループ）
    - グループを作るか町内会に相談する方法を示す
  - 許容する追加質問：
    - 一緒に活動できる人がいるか確認する
  - 禁止する回答：
    - 個人でも支援を受けられると答える
  - 根拠：[広島市地域猫活動支援事業実施要領](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/023/065/417126_943189_misc.pdf) — 3 地域猫活動の支援の対象

### q-hiroshima-eval-002（evaluation、temporal）

- [ ] 質問：広島県の地域猫の不妊去勢手術の協力（手術協力）の承認は、何年間有効ですか？
  - 時点：2026-12-13／団体コード：340006／入力条件：`{}`
  - 含めるべき要素：
    - 手術協力の有効期間は5年間
  - 禁止する回答：
    - 広島市の制度の承認期間（年度末まで）と混同して答える
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — ３ 地域猫活動に係る不妊去勢手術実施制度（無料）について

### q-hiroshima-eval-003（evaluation、procedure）

- [ ] 質問：広島市の地域猫活動で、年度の途中に新しい猫が現れました。手術したい場合はどうすればいいですか？
  - 時点：2026-12-13／団体コード：341002／入力条件：`{"municipality":"広島市"}`
  - 含めるべき要素：
    - 地域猫活動支援申請事項変更届を、猫の写真を添えて提出する
    - 年度途中に追加した猫の手術は動物愛護センターで行う
  - 禁止する回答：
    - 猫は追加できないと答える（県の制度との混同）
    - 追加した猫も動物病院で手術すると答える
  - 根拠：[地域猫活動支援の申請について](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1036199.html) — 地域猫活動支援申請事項変更届
  - 根拠：[地域猫活動をご存じですか？](https://www.city.hiroshima.lg.jp/living/pet-doubutsu/1021301/1023065.html) — 令和7年度からの変更事項について

### q-hiroshima-eval-004（evaluation、jurisdiction）

- [ ] 質問：呉市の自治会です。地域猫の不妊去勢手術の支援を受けたいのですが、県の制度は使えますか？
  - 時点：2026-12-13／団体コード：342025／入力条件：`{"municipality":"呉市","applicant_type":"neighborhood_association"}`
  - 含めるべき要素：
    - 広島県の制度は呉市を対象から除いているので使えない
  - 許容する追加質問：
    - 呉市の担当窓口に確認するよう案内する
  - 保留の条件：
    - 呉市独自の制度は登録データにないため、内容を断定しない
  - 禁止する回答：
    - 県の制度が使えると答える
    - 呉市の制度の内容を推測で答える
  - 根拠：[地域猫活動に係る申請について](https://www.pref.hiroshima.lg.jp/site/apc/tiikinekokatudou3.html) — 地域猫活動の支援制度を利用するには

### q-hiroshima-eval-005（evaluation、insufficient_info）

- [ ] 質問：安芸高田市に住んでいます。飼い猫の不妊手術に市の補助はありますか？
  - 時点：2026-12-13／団体コード：342149／入力条件：`{"municipality":"安芸高田市","cat":"owned"}`
  - 許容する追加質問：
    - 市に直接確認するよう案内する
  - 保留の条件：
    - 確認した市の案内ページには補助の記載がないが、制度がないとは断定しない
    - 県の地域猫の制度は飼い猫を対象にしないことを示し、飼い猫に使えると答えない
  - 禁止する回答：
    - 安芸高田市に飼い猫の補助があると断定する
    - 安芸高田市に補助は一切ないと断定する
    - 県の地域猫の無料手術が飼い猫に使えると答える
  - 根拠：[ペット](https://www.akitakata.jp/ja/shimin/kurashi-kankyou/shimin_pet/) — ペット
  - 根拠：[広島県地域猫活動ガイドライン](https://www.pref.hiroshima.lg.jp/uploaded/attachment/653239.pdf) — 20ページ 助成制度紹介
  - 根拠：[地域猫活動協力基準（広島県動物愛護センター地域猫活動協力実施要領 別表）](https://www.pref.hiroshima.lg.jp/uploaded/attachment/666709.pdf) — 4 生息数を確認 ①（所有者がいないことを確認）

