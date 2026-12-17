# 2026-12-17_04: 計画台帳の不変 ID 体系導入（GOV-004）

- **日時**: 2026-12-17 14:33 (JST)
- **目的 (P0)**: 計画変更（挿入・順序入替・分割・廃止・フェーズ移動）に耐え、かつ ID ごとに進捗・実装・ドキュメント・テストを追跡できる管理体系を導入する。
- **対象 ID**: `GOV-004`
- **前提ログ**: `2026-12-17_03_roadmap_plan.md`

---

## 1. 議論・決定事項

- **採用方式（案A）**: ドメイン別不変シリアル ID（`<DOMAIN>-<NNN>`）を採用。
  - 初期ドメイン: `GOV`, `ENV`, `DOC`, `TST`, `ARCH`, `AUTH`, `DEV`, `BVM`, `GDPR`, `OPS`（運用しながら新ドメイン追加可能）。
- **ID 不変原則**:
  - 発行済み ID の改変・再利用を禁止。
  - 計画変更時は `Stage` 移動・末尾採番・`Split` / `Dropped` ステータス変更で対応する。
- **トレーサビリティ義務**:
  - `AGENTS.md` に、セッション開始時の `docs/implementation_plan.md` 確認、着手/完了時のステータス・Evidence 更新、ログ・テスト・コミットへの `[ID]` 明記を規定。
- **Git ハッシュ・タグによる版管理（追加合意）**:
  - 自己言及による循環参照を回避するため、コミットメッセージ先頭への `[ID]` 付与（`git log --grep` での逆引き）、テスト結果 (`tests/results/`) への確定済み対象コミットハッシュ (`git rev-parse --short HEAD`) 記載、および節目での Git タグ利用をルール化。

---

## 2. 実施した作業・検証結果

- 更新ファイル:
  - `BoviLab_manegement_system/AGENTS.md`（Section 1 に台帳確認を追加、Section 4.1「計画 ID ベースの作業管理」に版管理ルール含め規定）
  - `BoviLab_manegement_system/tests/README.md`（結果記録フォーマットに `対象タスク ID` と `対象コミット (Target Commit)` を追加）
  - `BoviLab_manegement_system/docs/implementation_plan.md`（ID 運用ルール・ドメイン定義・Stage 0〜5 の進捗台帳テーブルへ刷新、`GOV-001`〜`GOV-004` を `Done` 記録）
- 新規作成ファイル:
  - `BoviLab_manegement_system/logs/2026-12-17_04_plan_id_governance.md`（本ログ）

---

## 3. 未決事項・課題

- なし。

---

## 4. 次セッションへの引き継ぎ (Next Actions)

- [ ] Stage 1 の先頭タスク `[ENV-001]`（`BoviPlatform_proto` 資産の取り込み・`.gitignore` 整備）へ着手する。
