# DexJuggle

**Learning Dexterous Bimanual Manipulation for Continuous Throwing and Catching**

[![DexJuggle — a duck in flight between two robotic hands](assets/short.jpg)](https://dexjuggle.github.io/)

[Project website](https://dexjuggle.github.io/) · [Method](https://dexjuggle.github.io/#method) · [3D objects](https://dexjuggle.github.io/#objects) · [Results](https://dexjuggle.github.io/#results)

A catch puts the object in the hand that must throw it next. DexJuggle trains two hands to coordinate these exchanges in simulation. On the robot, a single RGB-D camera and joint encoders provide the observations for the policy.

On four held-out shapes in [simulation](https://dexjuggle.github.io/#results), DexJuggle averaged **17.90 consecutive exchanges** with noisy RGB-D observations. Dynamic Handover, the strongest of four adapted baselines, averaged **9.12**. With exact positions, the same two policies averaged 24.96 and 24.13. All five student policies learned from the same teacher with the same observations and training budget.

Across **40 real-world trials**, the same policy averaged **14.25 consecutive exchanges** with four objects it had never seen during training. Each trial started with one object in the left hand and ended at the first drop.

| Object | Trials | Mean exchanges |
| --- | ---: | ---: |
| Duck | 10 | 13.3 |
| Tetrahedron | 10 | 14.2 |
| Cube | 10 | 15.7 |
| Sphere | 10 | 13.8 |

The [interactive site](https://dexjuggle.github.io/) includes measured flight paths, slow-motion replays, the simulation object library and results for each policy variant. Compare the [world model variants](https://dexjuggle.github.io/?result=odwm#results), [teacher training efficiency](https://dexjuggle.github.io/?result=training#results) and [real-world ablations](https://dexjuggle.github.io/?result=robot#results). The tables include CSV downloads. [中文版](https://dexjuggle.github.io/?lang=zh)

The four interactive replays are stabilized and interpolated to 60 fps for smoother playback. Flight path dots mark positions measured on the original camera exposures after stabilization. The catch close-up uses neighboring frames and super-resolution to enhance the still.

## About this repository

This repository hosts the static project website on GitHub Pages. The [DexJuggle simulation training code](https://github.com/JiajuYin/DexJuggle) is open source on GitHub. The paper is not yet public.

See the [third-party notices](assets/THIRD_PARTY_NOTICES.md) for the provenance of the simulation objects, benchmark metadata and figures.

To preview a local checkout, run `python3 -m http.server 8000` in the repository root and open [localhost](http://localhost:8000/). The full film uses HTTP Live Streaming.

The object meshes include an [MIT license](assets/benchmark-LICENSE.txt). The video player uses [hls.js](vendor/hls.LICENSE.txt) under the [Apache License 2.0](vendor/Apache-2.0.txt). [Manrope](assets/fonts/manrope-OFL.txt) and [Inter](assets/fonts/inter-OFL.txt) are distributed under the SIL Open Font License.
