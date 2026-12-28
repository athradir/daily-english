# Daily English — Midnight Airport v7

CEFR B2–C1 / British English / Android PWA / 30 lessons

## 今回の更新

- 001〜030の全30レッスン、246語彙・表現、153和文英訳問題を維持。学習記録の識別子と既存のレッスン番号は変更していません。
- Monologue：青い強調語句をタップすると、見出し語・発音・和訳がポップアップで表示されます。背景マーカーは外しました。
- Vocabulary：見出し語に可算名詞の不定冠詞や sth / sb を補い、発音には something / somebody の音も表記し、和訳には対応する「〜」を補っています。語彙セクションの音声ボタンは削除しました。
- Flashcards：1周終了後、Retry missed words からその周で「Try again later」にした語句だけを再挑戦できます。後でレッスンに戻っても再挑戦の状況を保存します。
- Words：個々の語彙からそのレッスンの Monologue を閲覧し、Back to Words で元の検索・絞り込み・展開・スクロール位置に戻れます。閲覧のみで学習進捗を変更しません。
- Listening：提供された英文本文の録音30本と英語語句の録音を使った英→日→英の語句トラック30本、計60本を選択して順番に再生。現在のトラックの経過時間と総時間、シークバー、±3秒・±10秒、Play/Pause/Resume・Stop、0.50〜1.50倍の速度、Repeat playlist を用意しました。選択・速度・繰り返し設定は保存します。
- Listening 中は他のアプリ内ページに移動しても再生を続けます。対応ブラウザでは Media Session によりロック画面等のメディアコントロールを利用できます。Androidでの画面消灯時の再生やOSによる停止の有無は実機未確認です。
- Midnight Airport のデザイン、Noto Sans、Noto Sans JP、Literata、5段階の文字サイズ、選択済みのAアイコンを維持しています。

## GitHub Pages を手動で更新する方法

1. ZIPを解凍する。
2. https://github.com/athradir/daily-english を開く。GitHub Pagesの公開元と同じブランチ（通常は main）を選ぶ。
3. 公開元がリポジトリのルートなら **Add file → Upload files** で、解凍したフォルダーの中身をまとめてアップロードする。ZIP本体や外側のフォルダーではなく、index.html が既存の index.html と同じ階層になるようにする。**audio のフォルダー構成を維持**する。既存の音声やフォントは削除しないこと。audio/lesson-001.mp3〜lesson-030.mp3 と audio/vocabulary-001.mp3〜vocabulary-030.mp3 がそろっていることを確認する。
4. **同じコミット**ですべての更新ファイルをアップロードし、Commit changes。GitHub Pages の公開完了を待つ。
5. AndroidのChromeで https://athradir.github.io/daily-english/ を開き、オンラインのまま一度再読み込み。新しいVocabulary、Words、Listeningを確認する。録音を含むオフライン用ファイルが事前保存されるまで通信を維持する。

同じ公開URL、同じブラウザのプロファイルで更新すれば既存の `dailyEnglish` の学習記録と設定を保持します。アプリのサイトデータ消去やアンインストールは不要です。アイコンの切り替えはOS・Chrome側のキャッシュで遅れることがあります。

## 音声とオフライン

本文の録音30本、語句の録音30本、教材、画面、フォント、アイコンをサービスワーカーが事前保存します。Listening には端末の日本語音声を用意する必要はありません。Words、Flashcards、Translation などでの個別音声はブラウザ標準のSpeech Synthesisを使用します。英国英語の音声をSettingsで選択でき、ローカル音声がない場合、この個別読み上げにはインターネット接続が必要なことがあります。

画面ロック中の再生・Bluetooth機器からの操作はAndroidのブラウザ・電源管理に依存します。本リリースではHTMLAudioElementとMedia Sessionを利用して対応を図っていますが、Android実機での検証は行っていません。

## 教材の追加

`lessons.js` は教材データです。配列末尾に同じ構造のレッスンを新しい連番idで追加します。既存レッスンのidと語彙の `term` を変更しないことが学習記録の保持に重要です。表示上の変更には `displayTerm`、発音表記に `displayPron`、読み上げに `spokenEnglish` を使用できます。

```js
{
  id: "031",
  title: "An example lesson",
  sentences: [{en: "A sentence with **a target expression**.", ja: "日本語訳"}],
  vocabulary: [{
    term: "target expression", displayTerm: "a target expression",
    pron: "発音表記", displayPron: "冠詞を含む発音表記",
    spokenEnglish: "a target expression",
    pos: "phrase", meaning: "日本語の意味", example: "An example.", exampleJa: "例文の和訳",
    note: "必要に応じた用法", eiken: false
  }],
  // Bold phrase to vocabulary-array index, in reading order.
  targetIndices: [0],
  exercises: [{ja: "和文英訳問題", en: "Model answer."}]
}
```

新しい本文録音がある場合は、audio/にファイルを追加し、audio-manifest.jsにレッスン番号から録音ファイルへの対応を追記します。語彙録音は audio/vocabulary-031.mp3 のように追加します。各トラックをsw.jsの事前保存対象に加え、更新時はCACHE名を必ず変更してください。録音のない本文のMonologueセクションは端末TTSにフォールバックします。Listening ではMP3が必要です。

## 発音・語彙・ライセンス

英国英語を基準に、提供されたOED Simple Text Respell規則に沿った学習用の近似表記です。OEDの全見出し語の公式転記ではありません。英検1級表示はユーザー提供の単語リストに基づく学習レベルの目安です。個別出題実績は保証しません。

Noto Sans、Noto Sans JP、Literataは同梱のSIL Open Font License 1.1に従っています。英文録音はユーザーが提供した音声ファイルを編集し、語句トラックでは合成した和訳音声と組み合わせています。

GitHubの公開リポジトリへの直接反映は行っていません。

## UI動作確認

- 246箇所の強調語句を開き、対応する見出し語・発音・和訳を検証。背景マーカーなし、Esc・外側タップ・閉じるボタンでポップアップを閉じられることを確認。
- 全30レッスンの全150セクションとホーム、レッスン一覧、語彙一覧、復習、設定、Listeningを最大文字サイズで280 / 320 / 360 pxのChromiumに表示し、横方向のはみ出しがないことを確認。
- Wordsの検索、フィルター、該当本文の表示、戻る際の展開状態とスクロール位置の復元、進捗を変更しないことを確認。
- Flashcardsで誤答のみ再挑戦・再度の再挑戦・再読み込み後の再開・カード評価保存を確認。
- Listeningの実際のMP3再生、シーク、±3秒/10秒、速度、順番、ループ、Pause/Resume、Stop、他ページ移動時の再生継続、個別読み上げとの同時再生を防ぐことをChromiumで確認。Android実機のロック画面での動作、ホーム画面アイコン更新は未確認。

## 語彙MP3の検証・既存版からの更新テスト

- 語句音声は全30本、246語句、合計約23分（約9.7 MB）。ユーザー提供のVicky音声を切り分け、日本語合成（pyopenjtalk-plus）と組み合わせました。sth / sb は something / somebody、日本語では「なになに」「だれだれ」と読み、全ファイルのデコード・長さ・ピークを検証しました。
- 英語音声は自動文字起こしと無音箇所を照合して分割しています。adept と lie-in は自動認識で類似語と判定されたため、原音を保持しています。発音そのものの耳による判定は未実施です。
- v6からファイルを上書きした更新テストで、学習記録・カード評価・文字サイズ・速度・Listeningの選択を保持し、旧キャッシュ削除と60録音の事前保存を確認。オフライン状態で実際に本文・語彙MP3を順次再生し、シークや繰り返しも動作確認済みです。
- 今回の更新用ZIPには変更ファイルと新規語彙録音だけを入れています。以前からある本文MP3とフォントの削除は不要です。
