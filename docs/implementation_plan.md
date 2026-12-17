# BoviLab Management System 導入計画・進捗台帳

- **最終更新**: 2026-12-17
- **基本方針**:
  1. **開発環境優先**: ローカル開発環境（`wrangler dev` + ローカル D1）で実装・検証サイクルを確立してから本番へ移行する。
  2. **Plan-Driven & 品質ゲート**: すべての作業を不変タスク ID に紐づけ、`実装 ➔ リバースドキュメント (docs/) ➔ テスト計画・結果 (tests/) ➔ チェックリスト/台帳更新` を完了させる。

---

## 1. タスク ID 運用ルール（ID 不変原則）

- **ID 形式**: `<DOMAIN>-<NNN>`（例: `ENV-001`, `AUTH-001`）
- **ID 不変（Immutable）**: 一度発行した ID は**変更・削除・再利用を禁止**する。
- **計画変更時の扱い**:
  - **追加**: 該当ドメインの末尾番号を新規発行し、適切な `Stage` に配置する。
  - **順序・フェーズ変更**: `Stage` 列および `Depends` 列を書き換える（ID は変えない）。
  - **分割**: 元タスクの `Status` を `Split` に変更し、新規 ID を発行して `Notes` に `Parent: <元ID>` を記す。
  - **廃止・中止**: 行を削除せず `Status` を `Dropped` に変更する。
- **ドメイン拡張**: 必要に応じて新しいドメインプレフィックスを追加できる（既存 ID は維持）。

### ドメインプレフィックス一覧（初期定義）
| Prefix | 領域 | Prefix | 領域 |
| :--- | :--- | :--- | :--- |
| `GOV` | ルール・ガバナンス・Git基盤 | `AUTH` | 認証・認可・RBAC・テナント境界 |
| `ENV` | 開発環境構築・ビルド・設定 | `DEV` | 装置・ユーザー・代理店管理機能 |
| `DOC` | リバースドキュメント・ギャップ分析 | `BVM` | BoviMemo 統合・連携境界 |
| `TST` | テスト基盤・ベースライン/結合テスト | `GDPR` | 欧州データ保護・同意・削除・監査ログ |
| `ARCH` | アーキテクチャ・DB・境界設計 | `OPS` | ステージング・Cloudflare 本番移行 |

### ステータス定義
- `Todo`: 未着手 / `In-Progress`: 作業中 / `Done`: 完了（Evidence 記録済み） / `Blocked`: 外部要因等で停止 / `Split`: 分割済み / `Dropped`: 廃止

---

## 2. 導入計画・進捗台帳

### Stage 0: 基盤・ガバナンス整備
| ID | Task | Status | Depends | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `GOV-001` | セッション引き継ぎルール・ログ基盤構築 | `Done` | - | `AGENTS.md`, `.agents/rules/bovilab_management_system.md`, `logs/2026-12-17_01_initial_setup.md` |
| `GOV-002` | リバースドキュメント・テスト・チェックリスト枠組み整備 | `Done` | `GOV-001` | `docs/README.md`, `docs/production_checklist.md`, `tests/README.md`, `logs/2026-12-17_02_dev_governance_setup.md` |
| `GOV-003` | GitHub リポジトリ（`main`）初期化・同期 | `Done` | `GOV-002` | commit `08a736e` (`origin/main`) |
| `GOV-004` | 計画台帳の不変 ID 体系導入・ルール反映 | `Done` | `GOV-003` | 本ファイル, `AGENTS.md`, `logs/2026-12-17_04_plan_id_governance.md` |

### Stage 1: 開発環境立ち上げ & 現状の可視化
| ID | Task | Status | Depends | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `ENV-001` | `BoviPlatform_proto` 資産の取り込み・`.gitignore` 整備 | `Done` | `GOV-004` | `src/`, `migrations/`, `bovidata/`, `bovimemo/`, `device-management/`, `.gitignore`, `.assetsignore`, `logs/2026-12-17_05_env_import.md` |
| `ENV-002` | ローカル D1 マイグレーション適用 & `wrangler dev` 起動確認 | `Todo` | `ENV-001` | - |
| `DOC-001` | 現状リバースドキュメント作成（`architecture.md`, `db_schema.md`） | `Todo` | `ENV-001` | - |
| `DOC-002` | 現状リバースドキュメント作成（`api_spec.md`, `frontend_mapping.md`） | `Todo` | `ENV-001` | - |
| `TST-001` | 既存 API・静的配信のベースラインテスト計画作成と実行 | `Todo` | `ENV-002` | - |
| `DOC-003` | 本番チェックリスト（Phase 1）とのギャップ分析書作成 | `Todo` | `DOC-001`, `DOC-002` | - |

### Stage 2: アーキテクチャ・データモデル設計（開発環境）
| ID | Task | Status | Depends | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `ARCH-001` | IB / FL テナント分離方式（環境・DB・アセット境界）の設計確定 | `Todo` | `DOC-003` | - |
| `ARCH-002` | 認証方式・RBAC ロール権限マトリクス設計 | `Todo` | `ARCH-001` | - |
| `ARCH-003` | `User ID` 主キー分離・共有スコープ/所属・監査/GDPR 用 DB スキーマ設計 | `Todo` | `ARCH-002` | - |

### Stage 3: コア機能・セキュリティ実装（開発環境）
| ID | Task | Status | Depends | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `AUTH-001` | 本番認証検証ロジック & CORS 制限の実装（+ ドキュメント/テスト） | `Todo` | `ARCH-002` | - |
| `AUTH-002` | API 側 RBAC・テナント境界強制 & 越境拒否（401/403）テスト | `Todo` | `AUTH-001`, `ARCH-003` | - |
| `DEV-001` | 装置・ユーザー・代理店・チャネル管理 API 実装 & `EN/FL/KR` 画面接続 | `Todo` | `AUTH-002` | - |
| `DEV-002` | IB 出荷 SN / FL Outbound Dispatch / Tier 2 名寄せ / `Force Unlink` 実装 | `Todo` | `DEV-001` | - |
| `GDPR-001` | 同意記録・データエクスポート・アカウント削除/匿名化フロー実装 | `Todo` | `AUTH-002`, `ARCH-003` | - |
| `GDPR-002` | 操作監査ログ（閲覧・変更・Force Unlink）記録機構の実装 | `Todo` | `AUTH-002`, `ARCH-003` | - |
| `BVM-001` | IB 環境における `bovimemo/` の API 接続または外部連携境界の実装 | `Todo` | `ARCH-001`, `AUTH-002` | - |

### Stage 4: 統合テスト・ステージング検証
| ID | Task | Status | Depends | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `TST-002` | 結合テスト・回帰テスト・異常系/権限境界テスト全件実行と結果確定 | `Todo` | `DEV-002`, `GDPR-001`, `GDPR-002`, `BVM-001` | - |
| `OPS-001` | `production_checklist.md` Phase 1 全項目充足確認 | `Todo` | `TST-002` | - |
| `OPS-002` | 検証用 Cloudflare 環境への試験デプロイ（Zero Trust Access 付）と動作確認 | `Todo` | `OPS-001` | - |

### Stage 5: 本番環境移行（Phase 2）
| ID | Task | Status | Depends | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `OPS-003` | IB / FL 本番リソース分離・シークレット・SSL/TLS・D1 バックアップ・監視設定 | `Todo` | `OPS-002` | - |
| `OPS-004` | 本番 D1 マイグレーション適用・パイロット運用開始・切り戻し確認・外部レビュー | `Todo` | `OPS-003` | - |
