// Dip-buyer for cbBTC/USDC on 1-minute bars (long only, one position at a time).
//   Entry:    flat, and the close is at least 60 bps below the close 180 bars earlier -> buy with 50%
//             of cash.
//   Exit:     sell the whole position when its value reaches cost +250 bps (take profit), falls to
//             cost -120 bps (stop), or it has been held 240 bars, whichever comes first.
//   Cooldown: no new entry for 30 bars after an exit.
//   Pacing:   if no buy has happened by bar 600, buy once with 10% of cash and sell after 20 bars, so
//             the run still makes a fill when the market never offers a dip.
// Integer arithmetic only; no clock, env or randomness.

import { BPS, runBars, type BarsState } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LOOKBACK = 180;      // bars back for the drop measure
const DROP_BPS = 60n;      // buy when close is at least this far under the lookback close
const SIZE_BPS = 5000n;    // share of cash committed per entry (5000 bps = 50%)
const TAKE_BPS = 250n;     // exit when position value reaches cost + this
const STOP_BPS = 120n;     // exit when position value falls to cost - this
const MAX_HOLD = 240;      // bars before a forced exit
const COOLDOWN = 30;       // bars to rest after an exit
const PACE_AT = 600;       // if still never traded by this bar, make one small paced entry
const PACE_SIZE_BPS = 1000n; // paced entry size: 10% of cash
const PACE_HOLD = 20;        // bars the paced entry is held before it is sold
const SLIP = 300;          // max_slippage_bps on every order

const closes: bigint[] = [];
let enteredAt = -1;
let restUntil = 0;
let everBought = false;
let holdLimit = MAX_HOLD;
let pendingExit = false;

function sizedBuy(state: BarsState, bps: bigint) {
  const { fees, caps } = state.hello;
  const want = (state.cash * bps) / BPS;
  const room = (BigInt(caps.max_weight_bps) * state.equity) / BPS;
  const amt = want < room ? want : room;
  if (amt < BigInt(fees.min_notional_quote_units)) return [];
  return [{ side: 'buy' as const, symbol: SYMBOL, notional_quote_units: amt, max_slippage_bps: SLIP }];
}

await runBars({
  onBatch(state, batch) {
    const px = state.close(SYMBOL);
    if (px === null) return [];
    closes.push(px);
    const i = closes.length - 1;
    const pos = state.positions.get(SYMBOL);

    if (pos) {
      if (enteredAt < 0) enteredAt = i;
      if (pendingExit) return [];
      const value = state.value(SYMBOL, pos.qty, px);
      const up = value * BPS >= pos.cost * (BPS + TAKE_BPS);
      const down = value * BPS <= pos.cost * (BPS - STOP_BPS);
      if (up || down || i - enteredAt >= holdLimit) {
        pendingExit = true;
        return [{ side: 'sell', symbol: SYMBOL, qty: pos.qty, max_slippage_bps: SLIP }];
      }
      return [];
    }

    if (enteredAt >= 0) { enteredAt = -1; restUntil = i + COOLDOWN; }
    pendingExit = false;
    if (i < restUntil || state.warmingUp) return [];

    if (i >= LOOKBACK) {
      const ref = closes[i - LOOKBACK];
      if ((px - ref) * BPS <= -DROP_BPS * ref) {
        everBought = true;
        holdLimit = MAX_HOLD;
        return sizedBuy(state, SIZE_BPS);
      }
    }
    if (!everBought && i >= PACE_AT) {
      everBought = true;
      holdLimit = PACE_HOLD;
      return sizedBuy(state, PACE_SIZE_BPS);
    }
    return [];
  },
});
