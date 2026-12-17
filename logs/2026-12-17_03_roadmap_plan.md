# 2026-12-17_03: 導入計画（ロードマップ）の策定

- **日時**: 2026-12-17 14:27 (JST)
- **目的 (P0)**: 開発環境優先・品質ゲート遵守の方針に基づき、`BoviLab_manegement_system/` の構築から本番移行までの大まかな導入計画を策定する。
- **前提ログ**: `2026-12-17_02_dev_governance_setup.md`

---

## 1. 議論・決定事項

- 全体工程を Stage 0 〜 Stage 5 の 6 段階として整理し、`docs/implementation_plan.md` に保存した。
  - **Stage 0**: 基盤・ガバナンス整備（完了）
  - **Stage 1**: 開発環境立ち上げ（`BoviPlatform_proto` 取り込み、ローカル `wrangler dev` + D1 疎通）& 現状のリバースドキュメント化・ベースラインテスト・ギャップ分析
  - **Stage 2**: アーキテクチャ・データモデル設計（IB/FL 分離、認証/RBAC、`User ID` 主キー分離、GDPR/監査ログ）
  - **Stage 3**: コア機能・セキュリティ実装（機能単位で `実装 ➔ リバースドキュメント ➔ テスト` を実施）
  - **Stage 4**: 統合テスト・ステージング検証（Phase 1 全項目充足確認）
  - **Stage 5**: 本番環境移行（Phase 2: Cloudflare 実環境設定、パイロット運用 ➔ 本格展開）

---

## 2. 実施した作業・検証結果

- 新規作成ファイル:
  - `BoviLab_manegement_system/docs/implementation_plan.md`
  - `BoviLab_manegement_system/logs/2026-12-17_03_roadmap_plan.md`（本ログ）

---

## 3. 未決事項・課題

- Stage 1 開始にあたり、`BoviPlatform_proto` 取り込みの承認、および初期取り込み対象（`bovimemo/` を含む全量か、対象を絞るか等）の確認が必要。

---

## 4. 次セッションへの引き継ぎ (Next Actions)

- [ ] ユーザーによる `docs/implementation_plan.md` の確認・承認。
- [ ] Stage 1（`BoviPlatform_proto` の開発環境取り込み・ローカル `wrangler dev` 起動・現状リバースドキュメント作成）の着手。
