# companion-module-neriftafu-audioplayer

A [Bitfocus Companion](https://bitfocus.io/companion) module for [Audio Player](https://github.com/internal-events-support/audio-player), a cue-based audio playback app for Windows.

It follows the app live over its HTTP event stream and sends commands to its HTTP API (port 8140 by default). You can GO, panic, pause and move the playhead, start, stop or fade any cue by number, and show what's on standby and what's playing. See [companion/HELP.md](companion/HELP.md) for every action, feedback, variable and preset.

## Installing

Download the `.tgz` from the [latest release](https://github.com/internal-events-support/companion-module-neriftafu-audioplayer/releases/latest) and load it in Companion with **Modules → Import module package**.

## Developing

```
yarn install
yarn build      # compile to dist/
yarn dev        # rebuild on change
yarn lint
yarn package    # build the .tgz that Companion imports
```

Point Companion's developer modules folder at the folder that holds this repository to load it from source.

To release, publish a GitHub release with a tag like `v1.0.0`. The release workflow builds the package and attaches it.

The app's HTTP and OSC API is documented in [docs/remote-control.md](https://github.com/internal-events-support/audio-player/blob/main/docs/remote-control.md) in the app's repository.
