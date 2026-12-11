# artifact

Source for pages published as Claude artifacts. GitHub holds the source; each artifact is the published copy.

## Layout

One folder per artifact, named `<slug>/` (without version suffixes in directory names so URLs remain stable). Each artifact manages its own version internally (`artifact.json` plus any in-app version badge or changelog), choosing whichever scheme fits best (integer, SemVer, or Claude `versionId`), while historical snapshots live in Git history. The root portal itself (`index.html`, `portal.css`, `portal.js`) maintains an independent SemVer and component-only changelog in `portal.json`.

| Folder | Artifact | Version | File size |
| --- | --- | --- | --- |
| `pfc-model/` | 前额叶皮层模型 PFC: rotatable procedural 3D brain with 9 prefrontal subregions (dlPFC, vlPFC, OFC, vmPFC, sgACC, ACC, dmPFC, frontal pole, FEF) plus 13 modelled deep structures (hippocampus, amygdala, caudate, putamen, accumbens, MD thalamus, hypothalamus, STN, insula, VTA, superior colliculus, locus coeruleus, cerebellum), each clickable with functions, clinical notes and circuits; ring-attractor working-memory simulation (recurrent strength, noise, dopamine inverted-U, distractor); zh/EN | 2 | 59.3 KB |
| `platonic-solids/` | 柏拉图多面体 Platonic Solids: drag-to-rotate five solids, animated unfolding with alternative nets, dual and in/mid/circumspheres, why-only-five angle grid, comparison table, zh/EN | 1 | 25.0 KB |
| `chaos-lab/` | Chaos Lab 混沌实验室: two copies of one system started a tiny gap apart — Lorenz, Rössler, double pendulum, logistic map, Hénon map, three bodies, Collatz; log-scale gap chart, parameter sliders, optional skip-the-quiet-start | 1 | 19.0 KB |
| `sky-clocks/` | 四重天文钟: eccentric, lunar, 24-hour sky and Galilean moons clocks; Jupiter (岁星) and Saturn markers, Io/Europa/Ganymede/Callisto from Meeus E5 theory with an Earth-view strip; Earth and Moon both sun-lit on the lunar clock | 14 | 67.1 KB |
| `maze-lab/` | Maze Lab: 10 generators, 9 solvers, structure metrics | version id `1794460546-92df` | 63.4 KB |
| `star-globe/` | 星图球 Star Globe: 3D celestial globe with ~8,900 Hipparcos stars (to magnitude 6.5), IAU constellation boundaries and lines, Messier objects, constellation art, etymology and history for 102 stars and 88 constellations, RA/Dec graticule with live readout, ecliptic and lunar orbit, built-in data audit, bilingual lookup | 1.13.3 | 929.1 KB |
| `globe-painter/` | 上色地球仪 Globe Painter: rotatable, see-through world globe; paint any country with adjustable opacity | 4 | 18.1 KB |
| `molecule-library/` | 分子知识库 Molecule Library: 182 entries (176 3D-modeled + 6 mixture/texture placeholders) incl. Vitamin B1/B12, Heme B, neurotransmitters, rocks, minerals, lipids, bio materials & fuels; Composition Analysis (`feature`) module, element symbol toggle, formal charges & coordination bonds; Extensions module, precomputed 3D layouts, multi-select & by-element filters | 17 | 282.3 KB |
| `solar-orbits/` | 太阳系轨道 Solar System Orbits: Mission replay (Voyager 1/2, New Horizons, Pioneer 10/11, DART) (任务回溯) inside the page — planets move by JPL approximate ephemerides, craft path = Lambert fit between real flyby dates, with drop-lines to the ecliptic | 0.18.0 | 156 KB |
| `periodic-table-evolution/` | 周期表演化史 Periodic Table Evolution: 118 elements slide between Mendeleev short form, 18-column long form, 32-column wide form and Janet left-step; 12 history milestones with inline citations, year slider, References section | 2 | 16.5 KB |
| `microbe-modeling-stack/` | 微生物建模栈 Microbe Modeling Stack: 46 procedural 3D models (viruses, bacteria, fungus, cells, mosquitoes, fly, mite) stacked by real size on a log scale, live scale bar, zh/EN, self-assessment and model-monitor pages; mosquitoes modeled from a China CDC reference photo | 5 | 107.6 KB |
| `visible-cap-globe/` | 可见球冠地球 Visible-Cap Globe: draggable 3D Earth; altitude slider shows the visible cap, horizon distance and surface share (h/(2(R+h))), with presets from a person to the Moon, incl. hot-air and stratospheric balloons, plus a custom altitude input and Great Pyramid preset | 4 | 18.2 KB |
| `solar-analemma/` | 太阳日行迹模拟 Solar Analemma & Equation of Time: interactive figure-8 analemma simulator combining Keplerian elliptical orbit and axial tilt, with Equation of Time double-wave decomposition and planet/thought-experiment presets | 1 | 45.0 KB |
| `fixed-clock-sky/` | 每日同一钟点：星座与月球运动模拟器 Fixed-Clock Sky & Lunar Motion: top-down orbital view (fixed-clock vs. inertial frame), ecliptic solstices/equinoxes, and sky chart vs. map orientation (east-left vs. east-right) | 1 | 50.4 KB |
| `lagrange-points/` | 限制性三体问题与拉格朗日点 Lagrange Points (CR3BP): dark night-chart UI with depth-style potential bands, 0.5x–5x speed, wheel/pinch zoom and pan, dual-window (rotating + inertial), smooth fading trails, favorites plus 7 built-in orbits (Lyapunov, DRO, lunar loops, Trojan tadpoles, binary S/P-type) | 4 | 96.7 KB |
| `retrograde-motion/` | 行星视逆行天体力学模拟器 Apparent Retrograde Motion: ecliptic north pole top-down view and geocentric sky projection for Mars (opposition) and Venus (inferior conjunction), with sightline fan, velocity vectors, and S-loop trail | 1 | 49.6 KB |
| `selenographic-globe/` | 月面地理球仪 Selenographic Globe: rotatable 3D Moon from the Wikipedia Selenography article; graticule, Riccioli octants, 53 named features across Oceanus/Mare/Sinus/Lacus/Palus, mare outlines, a separate probe-missions tab (48 entries: crewed, lander, sample-return, impact, orbiter, plus planned and postponed ones such as Artemis III/IV and Chang’e 7 with status, target date, check date and source), switchable LOLA/GRAIL data layers, phase and libration, full-moon colour from atmospheric extinction at a chosen Moon altitude, physically computed lunar eclipse (penumbra, umbra lit by refracted sunlight, Danjon L, magnitude drop), Whitaker crater-letter dial, naming and mapping history, zh/EN | 3 | 126.7 KB |
| `hill-sphere/` | 希尔球 Hill Sphere: Hill sphere radius comparison XY plot (stars, planets, moons), Hill-equation test-particle simulation, KaTeX formulas, zh/en switch | 1 | 405.4 KB |
| `vocab-test/` | VocabTest [HACK] · 全学科领域背词引擎: **LaTeX Symbols (`110` cards: Greek, Operators/Logic/Sets, ML Notation & Formatting w/ `∇ ↔ \nabla` toggle) + Dreams & Neuroscience (`70` cards) + Domain-Relative Cue Budgets + Smart Dim/Veil & EN→EN Ruby** (`Dynamic Domain-Driven Corpus Engine`, 614 cards across 6 books) | 0.26.0 | 35.6 MB |

## Rights

No use, copying, or distribution without permission. No license is granted.
