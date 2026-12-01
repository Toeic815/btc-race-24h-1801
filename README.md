[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/Toeic815/btc-race-24h-1801/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/Toeic815/btc-race-24h-1801/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

# btc-race-24h-1801

A paper-trading bot for the make.fun 24-hour BTC race. It trades cbBTC (Solana, Orca Whirlpool) against USDC on 1-minute bars, long only, starting from 1,000 USDC.

## Strategy

A dip-buying (mean-reversion) bot, one position at a time:

- **Entry:** when the close is at least 60 bps below the close 180 bars earlier, buy with 50% of cash.
- **Exit:** sell the whole position at +250 bps over cost (take profit), at -120 bps under cost (stop), or after 240 bars held, whichever comes first.
- **Cooldown:** no new entry for 30 bars after an exit.
- **Pacing:** if no buy has happened by bar 600, make one small trade (10% of cash, sold after 20 bars) so the guardrail's one-fill requirement is still met.

All arithmetic is integer-only. The bot reads no clock or environment variables and uses no randomness, so two runs give identical output.

## Dev-window results

Graded locally on the kit's dev window (1,440 bars):

| Metric | Value |
| --- | --- |
| Net PnL | +5.20 USDC |
| Fills | 4 |
| Max drawdown | 0.87% |
| Net PnL at 2x fees | +4.39 USDC |

The two executions of the local grade matched byte for byte.

## Guardrails

On the race window the entry must make at least 1 fill (the final sale does not count) and keep max drawdown at or below 25%. The paced fallback exists for the first condition; the dev drawdown was under 1%.

## Caveats

- The edge is thin. The dev result comes from 4 trades in a single day in which BTC rose about 3%, which favors dip-buying, so it is weak evidence.
- The parameters were chosen on that same window. Nearby settings (a 100 bps drop threshold, an 80 bps stop) lost money there, so the profit depends on a few trades.
- The race window is unseen. In a falling or choppy market the bot may trade rarely or lose; the pacing trade guarantees a fill, not a profit.

## Running

```sh
node main.ts
```

The bot speaks the `agent-fun/bars-replay/v1` line protocol on stdin and stdout through `vendor/makefun-bars.ts` (the kit's SDK shim, unmodified). It needs Node 22.18 or later. To grade it against the kit's dev window:

```sh
node cli/makefun.mjs grade-local --kit <kit-dir> --bot <this-repo> --driver docker
```
