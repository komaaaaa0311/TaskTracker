# アプリ概要

Todoアプリ「TaskTracker」のURL：[https://komaaaaa0311.github.io/TaskTracker/](https://komaaaaa0311.github.io/TaskTracker/)

TaskTrackerは、日常生活のタスクを効率よく管理するためのTodoアプリです。

React、TypeScript、Tailwind CSSを使用して開発しました。タスクの追加や完了状態の管理、優先度や期限の設定ができます。

また、ブラウザのローカルストレージを利用してデータを保存するため、ページを再読み込みしたりブラウザを閉じたりしても、登録したタスクを保持できます。

GitHub Pagesを利用して公開しており、Webブラウザから無料で利用できます。
# 使い方

まず上部のリンクにアクセスしてください。
# 使い方

## 1. タスクの追加

画面下部の「新しいタスクの追加」から、以下の項目を設定します。

| 項目 | 内容 |
| --- | --- |
| 名前 | タスク名を2文字以上、32文字以内で入力します。 |
| カテゴリ | 「学校・仕事」「買い物」「プライベート」「その他」から選択します。 |
| 優先度 | 「低」「中」「高」の3段階から選択します。 |
| 期限 | タスクの期限となる日付と時刻を設定します。省略することもできます。 |

入力後、「追加」ボタンを押すと、タスク一覧に追加されます。

## 2. タスクの管理

- **完了・未完了の切り替え**
  - タスクの左側にあるチェックボックスを押します。
- **タスクの編集**
  - 鉛筆アイコンを押すと、名前、カテゴリ、優先度、期限を変更できます。
- **タスクの削除**
  - ゴミ箱アイコンを押すと、タスクを削除できます。
- **優先度の確認**
  - 星（★）の数で優先度を確認できます。

## 3. 検索・絞り込み・並び替え

| 機能 | 操作方法 |
| --- | --- |
| 検索 | 検索欄にタスク名の一部を入力します。 |
| 状態の絞り込み | 「すべて」「未完了」「完了済み」から選択します。 |
| カテゴリの絞り込み | 表示したいカテゴリを選択します。 |
| 並び替え | 「登録順」「期限順」「優先度順」から選択します。 |
| 昇順・降順 | 矢印の付いたボタンを押して、並び順を切り替えます。 |

タスクは1ページにつき最大5件表示されます。
6件以上ある場合は、ページ切り替えボタンから他のタスクを確認できます。

## 4. 期限の確認・リマインド通知

期限が過ぎたタスクや、期限まで24時間以内の未完了タスクは、
画面上部の「期限切れ・24時間以内のタスク（要対応）」にも表示されます。

また、画面右上の「通知OFF」ボタンを押し、
ブラウザの通知を許可することで、以下の通知を受け取ることができます。

- 期限15分前のリマインド通知
- 期限を過ぎた際の警告通知

※ 通知を受け取るには、対応ブラウザで通知を許可し、
アプリを開いておく必要があります。

## 5. タスクの一括操作

| ボタン | 内容 |
| --- | --- |
| 表示中のタスクを完了 | 現在のページに表示されている未完了タスクを一括で完了します。 |
| 完了済みのタスクを削除 | 完了済みのタスクを一括で削除します。 |
| 期限切れのタスクを削除 | 期限が過ぎた未完了タスクを一括で削除します。 |

## 6. ユーザー名の変更

画面上部に表示されている名前の横にある鉛筆アイコンを押すことで、
ユーザー名を変更できます。

## 7. ダークモード

画面右上の「ダーク」または「ライト」ボタンを押すことで、
画面の表示テーマを切り替えることができます。

## 8. データの保存

登録したタスクやユーザー名、ダークモードの設定は、
ブラウザのLocalStorageに自動保存されます。

そのため、ページを再読み込みしたり、ブラウザを閉じたりしても、
同じブラウザで再びアプリを開けば保存されたデータを利用できます。

※ ブラウザのサイトデータを削除すると、保存されたデータも消去されます。
また、異なる端末やブラウザ間でデータは同期されません。



# 開発動機

日々の生活の中で、提出しなければならない課題や予定、買い物など、やらなければならないことを忘れてしまい、結果として不便を感じたり、損をしてしまったりすることが度々あった。特に、複数の予定やタスクが重なると、何をいつまでに終わらせる必要があるのかを把握することが難しくなり、やり忘れにつながることがあった。そこで、このような日常生活におけるタスクのやり忘れを減らし、やるべきことを効率よく管理できるようにするために、タスク管理アプリを作成しようと考えた。

# 使用技術

| 使用技術 | 用途 |
|---|---|
| React | ユーザーインターフェースの構築 |
| TypeScript | アプリの処理の実装 |
| Tailwind CSS | デザインやレイアウトの調整 |
| Vite | 開発環境の構築とビルド |
| LocalStorage | タスクデータの保存 |
| Git / GitHub | ソースコードのバージョン管理 |
| GitHub Pages | Webアプリの公開 |

## ライセンス

MIT License

Copyright (c) 2026 Koma Fukushima

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## 開発履歴

- 2026年10月16日~2026年11月16日(約35時間)
