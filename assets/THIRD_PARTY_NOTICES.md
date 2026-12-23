# Third-party notices for the DexJuggle website

## Simulation benchmark and figures

The following materials come from the RSS-handover project.

- The ten STL files in [stl/](stl/) are high-resolution CAD display models of the ten `multi_beanbag_v1` benchmark objects (matching the paper figures), in millimeters. The website also embeds corresponding mesh geometry in [mesh.js](../mesh.js) for interactive viewing.
- The benchmark entries in [motion.js](../motion.js) use the object manifest for names, masses, dimensions, collider counts and the training and test split.
- The five figures are [objects](objects.png), [training pipeline](pipeline.png), [world model](odwm_arch.png), [training results](drf_ppo_results.png) and [forecasting results](odwm_forecast_results.png).

The source project credits [KeZhang19/throw-ball-double](https://github.com/KeZhang19/throw-ball-double) at revision `1fdbb36232e4530a21c8ab603ae3f1b5215b8e44` as its upstream project.

Copyright (c) 2026 KeZhang19 and upstream contributors

Copyright (c) 2026 RSS-handover contributors

The [source project's MIT license](benchmark-LICENSE.txt) preserves any separate file-level terms. The website does not distribute the Isaac Lab, RL-Games or FlashSAC training software, or the manufacturer's Revo3 USD model and display textures. The benchmark license grants no additional rights to manufacturers' assets or institutional logos.

## Fonts

- [Inter](fonts/inter-OFL.txt) © 2016 The Inter Project Authors, SIL Open Font License 1.1
- [Manrope](fonts/manrope-OFL.txt) © 2019 The Manrope Project Authors, SIL Open Font License 1.1

## Hosted video player

The streaming edition bundles hls.js Light 1.6.13 under the Apache License 2.0. Its `vendor/` directory contains `Apache-2.0.txt` and `hls.LICENSE.txt`, including the Dailymotion and Brightcove notices. The offline edition plays a local MP4 directly.
