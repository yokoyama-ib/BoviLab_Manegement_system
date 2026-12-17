# BoviMemo フロントエンド モックアップ (BoviMemo Mockup)

本ディレクトリは、`https://bovilab.ib-holdings.com/`（BoviMemo / VOTERAS クラウドシステム）の実稼働画面・UI構造・CSS・静的アセットを完全抽出し、ローカル環境単体でブラウザから外観・操作感を確認できるように再構築したフロントエンド静的モックアップです。

---

## 1. 画面構成・ファイル一覧

| ファイル名 | 画面名 / 機能 | 概要 |
|:---|:---|:---|
| [`index.html`](index.html) | **ログイン画面** | 認証画面モック（「ログイン」押下で `home.html` へ遷移） |
| [`home.html`](home.html) | **マイページ / HOME** | お客様情報（組織名: 彩都ラボ 等）、各種設定、サイドバー |
| [`measurement_list.html`](measurement_list.html) | **測定データ一覧** | 50件以上の実測データテーブル、検索フィルター、行/列入替、詳細遷移 |
| [`measurement_detail.html`](measurement_detail.html) | **測定データ詳細** | Transitionスライド測定値（BHBA, BUN, Ca, IP, Mg, NEFA, 比率計算等） |
| [`measurement_upload.html`](measurement_upload.html) | **測定データアップロード** | 測定結果ファイルアップロードUI |
| [`in_device_users.html`](in_device_users.html) | **BoviLab User** | 測定機内登録ユーザー一覧 |
| [`in_device_farms.html`](in_device_farms.html) | **BoviLab Farm** | 測定機内登録農場一覧 |
| [`in_device_cows.html`](in_device_cows.html) | **BoviLab Cow** | 測定機内登録牛一覧 |
| [`share_users.html`](share_users.html) | **共有アカウント一覧** | データ共有設定済みユーザー一覧 |
| [`share_groups.html`](share_groups.html) | **共有グループ一覧** | 共有グループの管理・作成UI |
| [`invitations.html`](invitations.html) | **測定データ共有招待** | 招待送受信管理一覧 |
| [`device_registrations.html`](device_registrations.html) | **登録済BoviLab一覧** | 連携機器シリアル番号一覧（0028071等）および機器登録UI |
| [`account.html`](account.html) | **BoviLabアカウント情報変更** | アカウント設定画面 |
| [`profile.html`](profile.html) | **お客様情報変更** | プロフィール情報変更画面 |

---

## 2. アセット構成 (`build/assets/`)

* `app-46ca0332.css` : Tailwind CSS ベースの共通デザイン・レイアウトスタイルシート
* `app-28d3ae61.js` : UI制御スクリプト
* `ib-logo-02eb9eb5.png` : I.B ホールディングス ロゴ
* `account-c2c264d1.png` : アカウントアイコン
* `bg-f01f3760.png` / `bg-dark-32400e5b.png` : ライト/ダークモード用背景テクスチャ

---

## 3. ローカル環境での操作・特徴

1. **直接ブラウザで閲覧可能**:
   - Webサーバー（HTTP）を経由せず、HTMLファイルを直接ダブルクリック（`file://` プロトコル）してもスタイルや画像が正常にロードされます。
2. **インタラクティブUI**:
   - **サイドバー開閉**: 左上の矢印アイコンをクリックでサイドバーの開閉が可能です。
   - **アコーディオン**: サイドバー内の各項目（「測定データ」「共有アカウント」など）をクリックで開閉します。
   - **アカウントメニュー**: 右上のアカウントアイコンをクリックでドロップダウンメニューが表示されます。
   - **テーマ切替**: アカウントメニュー内の「テーマ切替」をクリックすることで、ダークモードとライトモードの即時切替が可能です。
3. **画面間リンク**:
   - 全てのナビゲーションリンク・詳細リンク・戻るリンクがローカルHTMLファイル同士で相互接続されています。
