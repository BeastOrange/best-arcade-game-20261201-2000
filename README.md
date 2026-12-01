# LUMEN TIDE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/BeastOrange/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/BeastOrange/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon salvage arcade game built with zero-dependency HTML5 Canvas and WebAudio synthesis. Pilot the salvage skiff **Kestrel** through a drifting void tide, scooping up glowing sun-motes to build up to an x8 combo while threading between void shards for high-risk graze bonuses.

## Features

- **Pure Canvas & WebAudio**: 960×540 internal resolution scaled cleanly to any browser window, procedural parallax starfields, soft nebula glows, particle bursts, and real-time WebAudio synth sound effects.
- **Combo & Graze Risk-Reward**: Chain sun-motes within 2.5 seconds to climb from x1 up to x8 multiplier (`+10 × multiplier`), and skim within 24px of void shards without colliding for `+25 GRAZE` bonuses.
- **Escalating Waves**: Wave advances every 15 sun-motes collected. Wave 3+ introduces homing **chaser** shards, and Wave 5+ adds **splitter** shards that fracture into twin fast shards at the bottom edge.
- **Nova Burst**: Unleash a once-per-wave pulse (`Space`) to vaporize every shard on screen for `+5` points each.

## Run Locally

Requires Node.js 22+ (no install or build step):

```bash
node serve.ts
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

## Controls

| Action | Input |
| --- | --- |
| Steer skiff | Mouse move, Arrow keys, or WASD |
| Nova burst (once per wave) | `Space` |
| Start / Restart | `Enter` or Click |
| Pause / Resume | `P` |
| Mute / Unmute audio | `M` |

<sub>Entered on [make.fun](https://make.fun/?ref=y06n3knp&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
