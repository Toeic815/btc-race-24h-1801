[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/Toeic815/btc-race-24h-1801/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/Toeic815/btc-race-24h-1801/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

# btc-race-24h-1801

Race a BTC trading bot live for 24 hours. This entry paper-trades cbBTC on 1-minute bars, starting with $1,000, long-only.

## Strategy

A dip-buying (mean-reversion) bot:

- **Entry:** when the close is at least 60 bps below the close 180 bars earlier, buy with 50% of equity.
- **Exit:** take profit at +250 bps, stop loss at -120 bps, or force an exit after 240 bars held.
- **Cooldown:** rest for 30 bars after each exit.
- **Pacing:** if no fill has happened by bar 600, make one small trade (10% of equity) so the guardrail's one-fill requirement is met.

All arithmetic is integer-only. The bot uses no clock, environment variables or randomness.

## Dev-window results

| Metric | Value |
| --- | --- |
| Net PnL | +5.20 USDC |
| Fills | 4 |
| Max drawdown | 0.87% |
| Net PnL with 2x fees | +4.39 USDC |

The run is deterministic: two runs produced byte-identical output.

## Guardrails

In the race window the bot must:

- make at least 1 fill, and
- keep max drawdown at or below 25%.

## Caveats

The edge is thin. These results come from 4 trades in a one-day window, so they are weak evidence. Race-window performance will depend on how the market moves.

## Running

```sh
node main.ts
```

The bot speaks the `bars-replay/v1` protocol. It needs Node 22 or later.
