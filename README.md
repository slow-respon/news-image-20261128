# The World in One Day — Saturday, 28 November 2026

[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/slow-respon/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/slow-respon/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

One image summing up the world's news of Saturday 28 November 2026, drawn entirely
in code: a newspaper front page with eight stories from around the world.

## The eight stories

1. **Afghanistan** — Blast beside a school in Kunar: a mine depot explosion kills
   7 pupils and hurts up to 99.
2. **Ukraine war** — Russia claims a record 1,246 Ukrainian drones downed;
   Kyiv proposes a Black Sea ceasefire.
3. **Yemen / Saudi Arabia** — A Houthi missile at Riyadh is intercepted;
   Saudi strikes kill 11 in Yemen.
4. **Gaza** — An Israeli strike kills two MSF staff outside a clinic.
5. **Taiwan** — Local elections and a nuclear referendum under China's shadow;
   33 jets tracked.
6. **Spain** — A snap election on Sunday, with the right leading in the polls.
7. **Germany / EU** — The Bundestag passes a record €556 billion budget for 2027;
   the EU budget summit fails.
8. **Kenya** — Cult leader Paul Mackenzie is found guilty over 123 deaths.

The footer carries six more briefs from the day: the Peru helicopter crash,
the Myanmar wedding air strike, the conservative win in Victoria, the US ship
seizure, Uganda's mRNA Ebola vaccine trial, and the market rebound.

## How it is made

`main.ts` (Node 22, standard library only) draws the whole image into a
framebuffer — masthead, eight illustrated panels with a 5×7 bitmap font, and
the footer — then writes it out with a hand-written PNG encoder. The program
is fully deterministic: two runs produce byte-identical output.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It writes `out/entry.png` (1024×1024, under 1 MiB).
