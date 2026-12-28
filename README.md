# Daily English — Midnight Airport

CEFR B2–C1 / British English / Android PWA / 30 lessons

## 今回の更新

- Midnight Airport：暗いネイビーと黄色の案内表示、Noto Sansの見出し、Literataの英文本文、Noto Sans JPの和訳、新アイコン。
- 001〜030の全30レッスン、246語彙・表現、153和文英訳問題。既存の教材データの内容・番号・語彙識別子は変更していません。
- Words：全語彙一覧、英語・日本語検索、レッスン別・学習状況別・英検1級相当語の絞り込み。語彙を展開すると例文と音声ボタンが表示されます。
- Settings → Text size：20 / 24 / 28 / 32 / 36 pxの5段階。本文、発音、和訳、例文、問題文などを連動して拡大します。設定は端末内に保存します。
- Monologue：ユーザー提供の30レッスン分の録音を収録。各冒頭のゼロ埋め番号の読みを切り分け、提供された数字音声のOne〜Thirtyに置き換えています。
- Home → Listening：本文と語彙の60トラックを個別に選択し、上から順番に再生。Repeat playlistで繰り返し再生、Play / Stop、0.50〜1.50倍の速度調整、選択・速度・繰り返し設定保存。語彙はブラウザの読み上げで英語→日本語→英語の順です。

## GitHub Pages を手動で更新する方法

1. ZIPを解凍する。
2. https://github.com/athradir/daily-english を開く。GitHub Pagesの公開元と同じブランチ（通常は main）を選ぶ。
3. 公開元がリポジトリのルートなら **Add file → Upload files** で、解凍したフォルダーの中身をまとめてアップロードする。ZIP本体や外側のフォルダーではなく、index.html が既存の index.html と同じ階層になるようにする。**audio と fonts のフォルダー構成を維持**する。既存ファイルを上書きし、audio/lesson-001.mp3〜lesson-030.mp3 が追加されていることを確認する。
4. 同じコミットに「Daily English: Midnight Airport and Listening」などを入力し、Commit changes。GitHub Pages の公開完了を待つ。
5. AndroidのChromeで https://athradir.github.io/daily-english/ を開き、オンラインのまま一度再読み込み。新デザインになったことと、HomeのListening、Words、Settingsを確認する。録音を含むオフライン用ファイル（約24 MB）の事前保存が完了するまで通信を維持する。

同じ公開URL、同じブラウザのプロファイルで更新すれば既存の `dailyEnglish` の学習記録と設定を保持します。アプリのサイトデータ消去やアンインストールは不要です。アイコンの切り替えはOS・Chrome側のキャッシュで遅れることがあります。

## 音声とオフライン

本文の録音30本、教材、画面、フォント、アイコンをサービスワーカーが事前保存します。録音は音声ファイルそのものの再生です。例文・単語・各文の再生、およびListeningの語彙トラックはブラウザ標準のSpeech Synthesisを使用します。英国英語の音声をSettingsで選択し、端末に日本語音声も用意してください。ローカル音声がない場合、読み上げにインターネット接続が必要なことがあります。

画面ロック中の連続読み上げや、Bluetooth機器による制御はAndroidのブラウザ・音声エンジン・電源管理に依存します。実機での動作は未確認です。

## 教材の追加

`lessons.js` は教材だけのファイルです。配列末尾に同じ構造のレッスンを新しい連番idで追加します。既存レッスンのidと語彙の見出し語を変更しないことが学習記録の保持に重要です。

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

新しい本文録音がある場合は、audio/にファイルを追加し、audio-manifest.jsにレッスン番号から録音ファイルへの対応を追記します。録音がない本文は端末TTSにフォールバックします。レッスン・文・単語の `audio`、語彙の `exampleAudio` でも個別音声を指定できます。新規録音はsw.jsの事前保存対象に加え、更新時はCACHE名を必ず変更してください。

## 発音・語彙・ライセンス

英国英語を基準に、提供されたOED Simple Text Respell規則に沿った学習用の近似表記です。OEDの全見出し語の公式転記ではありません。英検1級表示はユーザー提供の単語リストに基づく学習レベルの目安です。個別出題実績は保証しません。

Noto Sans、Noto Sans JP、Literataは同梱のSIL Open Font License 1.1に従っています。録音はユーザーが提供した音声ファイルを編集しています。

GitHubの公開リポジトリへの直接反映は行っていません。

## 最終動作確認

- 全30レッスンの全150セクションとホーム、レッスン一覧、語彙一覧、復習、設定、Listeningを最大文字サイズで280 / 320 / 360 pxのブラウザに表示し、横方向のはみ出しがないことを確認。
- 旧版からの更新時に学習進捗・カード評価・音声速度を引き継ぎ、旧キャッシュを削除することを確認。
- 全30録音のオフライン取得・範囲リクエストと、Chromiumで001のオフライン再生開始、速度、停止を確認。
- 246語・英検1級相当30語の表示、検索条件、レッスン絞り込み、設定保存、カードと復習、セクション完了を確認。
- Listeningの選択60項目、保存、再生順、英→日→英の発話指示、ループ・停止・1周再生を音声/再生完了イベントの模擬テストで確認。実際の日本語・英国英語TTS音質とAndroid実機のロック画面再生、ホーム画面アイコン更新は未確認。
