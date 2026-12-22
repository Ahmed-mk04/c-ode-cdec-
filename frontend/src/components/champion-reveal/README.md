# Championship ceremony audio

`ChampionReveal` is controlled by its caller through `stage` (`standby`,
`opening`, `third`, `second`, `champion`, `podium`, `closing`) and
`replayToken`. The caller must wait for `onStageReady(stage)` before accepting
another entrance trigger. `onComplete` fires after the closing fade.

The preview obtains the controller through `onAudioController` and calls
`unlock()` directly from a click in the **presentation browser**. A different
browser's click cannot unlock this browser. `onAudioStatus` reports asset and
playback problems. Browsers with `BroadcastChannel` arbitrate audio ownership
between local tabs only; they do not synchronize stages or remote displays.

`audioAssets` provides URLs for the nine voice clips, three music tracks, and
optional effects. `channels` and `volumes` are independent props; disabling the
announcer cancels its current queue and immediately releases a waiting reveal.
The controller preloads metadata, ducks music while voice is playing, and
limits the combined output. Autoplay failure or a missing clip falls back to
visual timing instead of holding the controls indefinitely.

`musicConfig` contains `startOffset`, `climax`, `fadeIn`, `fadeOut`,
`announcementVolume`, `celebrationVolume`, and `loop` per placement. Offsets
and cues are seconds; `null` means no selected climax. If a climax is provided,
the controller computes the initial playback offset from the loaded narration
durations and entrance timing. It does **not** jump an already-playing song.
An early or invalid cue is reported and may not align. Voice skipping or live
channel changes can also change alignment. Choose cue points by listening to
the supplied tracks, then validate them in the actual auditorium.

The supplied original files were found under the repository root `public/`.
They are copied into `frontend/public/audio/championship/` for Vite. The source
intro filename has a doubled `.mp3` extension; the served copy uses a single
extension. No source files were renamed or deleted. No optional effects are
provided; their named hooks remain `null` rather than using electronic beeps.

# Championship cards and podium

The reveal uses `ChampionshipCard` for all three placements instead of the
earlier paper dossier artwork. Each tier has its own armored silhouette,
materials, emblem, engravings, and accents: cut-corner bronze, octagonal
polished silver, and the larger crested gold champion card with crown, seal,
and controlled glints. Card internals use `cqw` units under a `champ-card`
size container, so the same component works in the solo reveal and on the
podium.

`ChampionshipPodium` renders the stepped metallic pedestals (silver left,
elevated gold champion centre, bronze right) with contact shadows, placement
numbers, labels, and team names. Compact cards hide the micro topline so
browser minimum font sizes cannot push it past the border, and short or
narrow stages compress the podium header and pedestal copy without affecting
the ceremony timeline.

Ceremony entrance directions, impact shake, shockwave, sparks, podium reveal,
and closing timing still come from the existing keyframes in
`ChampionReveal.css` and `ChampionCeremony.css`; entrance transforms stay on
the stage wrapper, not the card artwork, so the cards remain rigid.
Reduced-motion mode fades cards in
without flight/shake, hides the shockwave and sparks, and freezes decorative
card sheen, aura, rays, and motes while leaving the seal visible.
