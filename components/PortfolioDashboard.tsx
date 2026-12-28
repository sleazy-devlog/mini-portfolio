"use client";

import { useMemo, useState } from "react";
import DonutChart from "@/components/DonutChart";
import HoldingForm from "@/components/HoldingForm";
import TrendChart from "@/components/TrendChart";
import { signedPercent, signedYen, yen } from "@/lib/format";
import { addHoldingAction, deleteHoldingAction } from "@/app/actions";
import { summarize } from "@/lib/summarize";
import type { Holding, Snapshot, TradeMemo } from "@/lib/types";

/**
 * ダッシュボード本体（クライアントコンポーネント）
 *
 * 初期データはサーバー側（app/page.tsx）が lib/portfolio.ts から取得して渡す。
 * ログイン中（persistent=true）は追加・削除をServer Actions経由で
 * Firestoreに保存し、成功したらローカル状態にも反映する。
 * 未設定時のダミー表示ではローカル状態だけで保持し、保存はされない。
 * どちらも summarize() で再計算してグラフ・合計・一覧に即時反映する。
 */
export default function PortfolioDashboard({
  initialHoldings,
  snapshots,
  trades,
  persistent,
}: {
  initialHoldings: Holding[];
  snapshots: Snapshot[];
  trades: TradeMemo[];
  /** ログイン中でFirestoreに保存される状態か */
  persistent: boolean;
}) {
  const [holdings, setHoldings] = useState<Holding[]>(initialHoldings);
  const summary = useMemo(
    () => summarize(holdings, snapshots, trades),
    [holdings, snapshots, trades],
  );
  const profitClass = summary.totalProfit >= 0 ? "profit-plus" : "profit-minus";
  const industries = useMemo(
    () => [...new Set(holdings.map((h) => h.industry))],
    [holdings],
  );

  const [actionError, setActionError] = useState<string | null>(null);

  async function handleAdd(holding: Holding): Promise<boolean> {
    setActionError(null);
    if (!persistent) {
      setHoldings((prev) => [...prev, holding]);
      return true;
    }
    const result = await addHoldingAction({
      code: holding.code,
      name: holding.name,
      industry: holding.industry,
      shares: holding.shares,
      averageCost: holding.averageCost,
      currentPrice: holding.currentPrice,
      memo: holding.memo,
    });
    if (!result.ok) {
      setActionError(result.error);
      return false;
    }
    setHoldings((prev) => [...prev, result.data]);
    return true;
  }

  async function handleDelete(holding: Holding) {
    if (!window.confirm(`${holding.name}（${holding.code}）を削除しますか？`)) {
      return;
    }
    setActionError(null);
    if (persistent) {
      const result = await deleteHoldingAction(holding.id);
      if (!result.ok) {
        setActionError(result.error);
        return;
      }
    }
    setHoldings((prev) => prev.filter((h) => h.id !== holding.id));
  }

  return (
    <>
      {/* サマリー */}
      <section className="hero">
        <div className="hero-main">
          <p className="hero-label">評価額合計</p>
          <p className="hero-value">{yen(summary.totalValue)}</p>
          <p className={`hero-profit ${profitClass}`}>
            含み損益 {signedYen(summary.totalProfit)}（
            {signedPercent(summary.totalProfitRate)}）
          </p>
        </div>
        <div className="hero-stats">
          <div className="stat-chip">
            <span className="stat-label">取得金額</span>
            <span className="stat-value">{yen(summary.totalCost)}</span>
          </div>
          <div className="stat-chip">
            <span className="stat-label">保有銘柄</span>
            <span className="stat-value">{summary.holdings.length} 銘柄</span>
          </div>
        </div>
      </section>

      <div className="grid-2">
        {/* 業界別配分 */}
        <section className="card">
          <h2 className="card-title">業界別の配分</h2>
          <DonutChart
            slices={summary.byIndustry.map((c) => ({
              label: c.industry,
              value: c.value,
              color: c.color,
            }))}
            centerLabel="評価額"
            centerValue={yen(summary.totalValue)}
          />
        </section>

        {/* 資産推移 */}
        <section className="card">
          <h2 className="card-title">資産の推移</h2>
          <TrendChart snapshots={summary.snapshots} />
        </section>
      </div>

      {/* 保有銘柄: 直上に銘柄追加フォームを常設 */}
      <section className="card">
        <h2 className="card-title">保有銘柄</h2>
        <HoldingForm industries={industries} onAdd={handleAdd} />
        {actionError ? (
          <p className="form-error" role="alert">
            {actionError}
          </p>
        ) : null}
        <div className="holding-list">
          {summary.holdings.map((h) => (
            <article key={h.id} className="holding-row">
              <div className="holding-head">
                <div>
                  <span className="holding-name">{h.name}</span>
                  <span className="holding-code">{h.code}</span>
                </div>
                <div className="holding-head-actions">
                  <span
                    className="industry-pill"
                    style={{
                      background: `${h.industryColor}1f`,
                      color: h.industryColor,
                    }}
                  >
                    {h.industry}
                  </span>
                  <button
                    type="button"
                    className="delete-button"
                    onClick={() => handleDelete(h)}
                    aria-label={`${h.name}を削除`}
                  >
                    削除
                  </button>
                </div>
              </div>

              <div className="weight-row">
                <span className="weight-label">
                  配分 {h.weight.toFixed(1)}%
                  <span className="weight-label-sub">（全体に占める割合）</span>
                </span>
              </div>
              <div
                className="weight-bar"
                role="img"
                aria-label={`配分 ${h.weight.toFixed(1)}%`}
              >
                <div
                  className="weight-bar-fill"
                  style={{
                    width: `${h.weight}%`,
                    background: h.industryColor,
                  }}
                />
              </div>

              <dl className="holding-meta">
                <div>
                  <dt>保有</dt>
                  <dd>{h.shares} 株</dd>
                </div>
                <div>
                  <dt>取得単価</dt>
                  <dd>{yen(h.averageCost)}</dd>
                </div>
                <div>
                  <dt>現在株価</dt>
                  <dd>{yen(h.currentPrice)}</dd>
                </div>
                <div>
                  <dt>評価額</dt>
                  <dd>{yen(h.value)}</dd>
                </div>
                <div>
                  <dt>含み損益</dt>
                  <dd className={h.profit >= 0 ? "profit-plus" : "profit-minus"}>
                    {signedYen(h.profit)}（{signedPercent(h.profitRate)}）
                  </dd>
                </div>
              </dl>
              {h.memo ? <p className="holding-memo">{h.memo}</p> : null}
            </article>
          ))}
          {summary.holdings.length === 0 ? (
            <p className="empty-note">
              保有銘柄がありません。上の入力欄から追加してください。
            </p>
          ) : null}
        </div>
        {!persistent && (
          <p className="empty-note">
            ※ 現在はダミーデータ表示。追加・削除はこの画面の中だけで反映され、保存はされません（Firebase設定後にログインするとFirestoreに保存されます）。
          </p>
        )}
      </section>

      {/* 売買メモ */}
      <section className="card">
        <h2 className="card-title">最近の売買メモ</h2>
        <ul className="trade-list">
          {summary.trades.map((t) => (
            <li key={t.id} className="trade-row">
              <span className={`side-pill side-${t.side}`}>
                {t.side === "buy" ? "買" : "売"}
              </span>
              <div className="trade-main">
                <span className="trade-name">
                  {t.name}（{t.code}） {t.shares}株 × {yen(t.price)}
                </span>
                {t.reason ? <span className="trade-reason">{t.reason}</span> : null}
              </div>
              <span className="trade-date">{t.date}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
