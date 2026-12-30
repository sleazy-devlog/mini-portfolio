"use client";

import { useState } from "react";
import { TSE_INDUSTRIES } from "@/lib/industries";
import { STOCK_MASTER } from "@/lib/stock-master";
import type { Holding } from "@/lib/types";

/**
 * 銘柄追加フォーム
 *
 * 保有銘柄一覧の直上に常設する（2026-12-28 本人要望）。
 * onAdd が true を返したら（保存成功）入力欄を空にする。
 * 保存先（Firestore／ローカル状態）は親が決めるので、
 * このフォームは Holding を渡すだけ。
 */
export default function HoldingForm({
  industries,
  onAdd,
}: {
  /** 既存銘柄の業界一覧（入力補完用） */
  industries: string[];
  onAdd: (holding: Holding) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [industry, setIndustry] = useState("");
  const [shares, setShares] = useState("");
  const [averageCost, setAverageCost] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // 銘柄マスタから、コード一致で銘柄名・業界を自動入力する
  function handleCodeChange(value: string) {
    setCode(value);
    const hit = STOCK_MASTER.find(
      (s) => s.code.toLowerCase() === value.trim().toLowerCase(),
    );
    if (hit) {
      setName(hit.name);
      setIndustry(hit.industry);
    }
  }

  // 銘柄マスタから、銘柄名一致でコード・業界を自動入力する
  function handleNameChange(value: string) {
    setName(value);
    const hit = STOCK_MASTER.find((s) => s.name === value.trim());
    if (hit) {
      setCode(hit.code);
      setIndustry(hit.industry);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const sharesNum = Number(shares);
    const averageCostNum = Number(averageCost);
    const currentPriceNum = Number(currentPrice);

    if (!name.trim() || !code.trim() || !industry.trim()) {
      setError("銘柄名・銘柄コード・業界を入力してください。");
      return;
    }
    if (!Number.isInteger(sharesNum) || sharesNum <= 0) {
      setError("保有株数は1株以上の整数で入力してください。");
      return;
    }
    if (!(averageCostNum > 0) || !(currentPriceNum > 0)) {
      setError("平均取得単価と現在株価は0より大きい金額で入力してください。");
      return;
    }

    setBusy(true);
    const saved = await onAdd({
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `h-${Date.now()}`,
      name: name.trim(),
      code: code.trim(),
      industry: industry.trim(),
      shares: sharesNum,
      averageCost: averageCostNum,
      currentPrice: currentPriceNum,
      priceUpdatedAt: new Date().toISOString().slice(0, 10),
      memo: memo.trim() || undefined,
    });
    setBusy(false);
    if (!saved) return;

    setName("");
    setCode("");
    setIndustry("");
    setShares("");
    setAverageCost("");
    setCurrentPrice("");
    setMemo("");
    setError(null);
  }

  return (
    <form className="holding-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label className="form-field form-field-wide">
          <span className="form-label">銘柄名</span>
          <input
            type="text"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="例: 積水ハウス"
            list="stock-name-options"
          />
          <datalist id="stock-name-options">
            {STOCK_MASTER.map((s) => (
              <option key={s.code} value={s.name} />
            ))}
          </datalist>
        </label>
        <label className="form-field">
          <span className="form-label">銘柄コード</span>
          <input
            type="text"
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            placeholder="例: 1928"
          />
        </label>
        <label className="form-field">
          <span className="form-label">業界</span>
          <input
            type="text"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="例: 建設・住宅"
            list="industry-options"
          />
          <datalist id="industry-options">
            {/* 東証33業種をあらかじめ保持し、既存銘柄の業界も候補に足す */}
            {[...TSE_INDUSTRIES, ...industries]
              .filter((v, idx, arr) => arr.indexOf(v) === idx)
              .map((i) => (
                <option key={i} value={i} />
              ))}
          </datalist>
        </label>
        <label className="form-field">
          <span className="form-label">保有株数</span>
          <input
            type="number"
            min="1"
            step="1"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            placeholder="例: 10"
          />
        </label>
        <label className="form-field">
          <span className="form-label">平均取得単価（円）</span>
          <input
            type="number"
            min="0"
            step="any"
            value={averageCost}
            onChange={(e) => setAverageCost(e.target.value)}
            placeholder="例: 3150"
          />
        </label>
        <label className="form-field">
          <span className="form-label">現在株価（円）</span>
          <input
            type="number"
            min="0"
            step="any"
            value={currentPrice}
            onChange={(e) => setCurrentPrice(e.target.value)}
            placeholder="例: 3268"
          />
        </label>
        <label className="form-field form-field-wide">
          <span className="form-label">メモ（任意）</span>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="例: 配当利回り約4.4%"
          />
        </label>
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className="add-button" disabled={busy}>
        {busy ? "保存中…" : "＋ 銘柄を追加"}
      </button>
    </form>
  );
}
