# Daily English — 30 lessons

CEFR B2–C1 / British English / Android PWA

このZIPは、既存の GitHub Pages 版（https://athradir.github.io/daily-english/）を更新するためのファイル一式です。これまでの European Railway Identity を保ち、レッスン001から030までを最初から利用できます。外部の有料API・アカウント・ビルド作業は不要です。

## GitHub Pages を手動で更新する方法

1. ZIPを解凍する。
2. https://github.com/athradir/daily-english を開き、Pagesの公開元ブランチ（現行と同じブランチ、通常は main）を選ぶ。
3. 公開元がリポジトリのルートなら、**Add file → Upload files** を選択し、解凍したフォルダーの中身（index.html、style.css、app.js、lessons.js、manifest.webmanifest、sw.js、アイコン3枚、fonts フォルダー、README.md）をまとめてアップロードする。ZIP本体や外側のフォルダーごとではなく、ファイルが index.html と同じ階層に並ぶようにする。fonts フォルダーの階層は維持する。
4. コミットメッセージに「Daily English: 30 lessons」などを入力して Commit changes。GitHub Actions / Pages の公開完了を待つ。
5. AndroidのChromeで https://athradir.github.io/daily-english/ を開き、オンラインのまま一度再読み込みする。既存インストールからも起動し直す。Lessons が30件になったことを確認する。

同じ公開URL、ブラウザの同じプロファイルで更新すれば既存の `dailyEnglish` の学習記録は移行される設計です。端末やブラウザが異なる場合は記録を共有できません。この版には学習記録のエクスポート機能がないため、サイトデータを消去したり、アプリをアンインストール（データ削除を伴う場合あり）したりしないで、同じURLで更新することをおすすめします。Androidのランチャーアイコンは、OS・Chrome側のキャッシュにより更新に時間がかかる場合があります。

## 教材の追加

`lessons.js` は教材だけを収録したデータファイルです。配列末尾に同じ構造で新規レッスンを追加し、連番の id（031など）を割り当ててください。同じ id の既存レッスンの順番・語彙名を変更すると、その学習記録との対応が崩れる可能性があります。
変更を公開する際は `sw.js` の CACHE 名も新しいバージョンに変更します。初回オンライン読み込み時に必要な教材・画面・フォント・アイコンを保存し、次回以降はネット接続なしでも学習できます。

### 教材データ構造

```js
{
  id: "031",
  title: "An example lesson",
  sentences: [{en: "A sentence with **a target expression**.", ja: "日本語訳"}],
  vocabulary: [{
    term: "target expression", pron: "発音表記", pos: "phrase",
    meaning: "日本語の意味", example: "An example.", exampleJa: "例文の和訳",
    note: "必要に応じた用法", eiken: false
  }],
  exercises: [{ja: "和文英訳問題", en: "Model answer."}]
}
```

音声ファイルを後日用意する場合は、レッスンや英文・語彙の `audio`、語彙の `exampleAudio` に相対パスを指定できます。録音がない場合は端末の Speech Synthesis にフォールバックします。オフラインで録音も使う場合は sw.js の事前保存対象に音声ファイルを追加してください。

## 発音・語彙

英国英語を基準に、ユーザー提供のOED Simple Text Respell規則（igh、ah、uu、oor、urなど）に沿って発音を変換した学習用の近似表記です。OED公式ページは確認を試みましたがアクセス制限（HTTP 403）があり、OEDの全見出し語の公式転記ではありません。英検1級表示は提供済みの単語リストに基づく学習レベルの目安であり、実際の出題を一語ずつ確認したものではありません。

音声はブラウザと端末にインストールされた英語音声に依存します。英国英語（en-GB）を優先しますが、適切な英国英語の音声を端末側に用意する必要がある場合があります。オフライン音声は端末にローカル音声がある場合のみ利用可能です。

## フォント

Albert Sans と Noto Sans JP は SIL Open Font License 1.1 の下で配布されています。同梱の fonts 内ライセンスを参照してください。


## 完成版の確認結果

* レッスン30件（001–030）、合計246語彙・表現、153英訳問題。本文は1レッスン110–133語。全レッスンの必須5セクション、訳、発音、例文と例文訳、英訳解答を検証済み。
* 英検1級相当語は各レッスン1項目、ユーザー提供の0001–0300リスト収録語と照合済み。
* Chromiumモバイル相当（360×740）で、全150セクション表示・ナビゲーション・語彙、翻訳開閉、カード分類と復習、例文表示、学習記録保存・旧版移行・旧キャッシュ削除・オフライン再読み込みを確認。
* 発話APIに渡す英国英語設定、速度、英文、単語、例文、停止処理を検証。端末の実際の読み上げ音質、音声出力、Androidへの新バージョンのインストールとホーム画面アイコン反映は実機で未確認。
* 通常192・512とマスク対応512のアイコンを用意し、マスク用の文字は中央80%円内に収めていることを確認。
* GitHubのリポジトリは変更していません。
