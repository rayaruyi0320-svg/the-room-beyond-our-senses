# Auditory design — The Room Beyond Our Senses

The same physical room and events appear in Human and Dog Modes. Dog Mode is a **research-informed audible translation for human visitors**, not a calibrated recreation of canine subjective hearing. Every audio source keeps the same world coordinates, underlying recording, recording identity. Human keeps original speed and pitch; selected Dog cues use an explicitly artistic resampling shift. The listener follows each camera's position, including its different height.

## Evidence and what it supports

- Behavioral audiograms measure the quietest *pure tone* a tested dog detects at each frequency and SPL, rather than providing an equalizer for complex sounds. The LSU Vet Med review reports greatest sensitivity around 4–10 kHz in the older studies and detection up to roughly 45–46 kHz under specified sound levels. [LSU review](https://www.lsu.edu/vetmed/deafness/hearingrange.php), [Heffner 1983](https://doi.org/10.1037/0735-7044.97.2.310).
- A 2024 behavioral staircase study measured five dogs at each of 0.5, 4 and 20 kHz; mean thresholds were approximately 19.5, 14.5 and 8.5 dB SPL, with large variation at 20 kHz. These are thresholds for tones in particular conditions and **not** the +dB settings below. [Guérineau et al. 2024](https://www.mdpi.com/2306-7381/11/2/67).
- Ear anatomy and external ear positioning affect sound transmission and localization. A 2024 comparative anatomy study reports large differences in ear size among breeds without the simple corresponding shifts in behavioral hearing ranges predicted by anatomy alone. A behavioral localization study found wide individual variation in dogs' minimum audible angles. Our browser uses its usual *human-oriented* panning/HRTF: we do not claim to render moving canine pinnae. [Mason & Lewis 2024](https://onlinelibrary.wiley.com/doi/full/10.1111/joa.14049), [Guérineau et al. 2022](https://www.mdpi.com/2306-7381/9/11/619).
- Changing playbackRate shifts the source's speed and pitch, which would change the event rather than just the listener. A dog study found sensitivity to pitch/timbre relationships in human voices, which further cautions against arbitrary remapping. Our current scene has no voice source, and that experiment supplies no EQ for clocks or keys. [Sturdy et al. 2022](https://pubmed.ncbi.nlm.nih.gov/34714438/).

## Source-by-source translation

I examined the original WAV recordings (before the bird file was added) at their native sample rate with a mono downmix, 4096-point FFT and Hann windows, sampled across each clip. Broad-band energy is a property of the *recording*; this does not measure its absolute real-world sound pressure. The blanket MP3 could not be decoded reliably by the local analyzer, and the newer bird file has not yet been analyzed, so their spectra are not asserted here.

| Source | Dog high shelf | Dog level multiplier | Dog rolloff multiplier |
|---|---:|---:|---:|
| clock | 2800 Hz / +12 dB | 2.4 | 0.5 |
| keys | 3500 Hz / +12 dB | 2.4 | 0.5 |
| knob | 3000 Hz / +8 dB | 1.8 | 0.65 |
| bowl | 3000 Hz / +3 dB | 1.5 | 0.75 |
| food | 2800 Hz / +12 dB | 2.4 | 0.5 |
| blanket | 3500 Hz / +4 dB | 1.6 | 0.65 |
| room-tone | 6000 Hz / +0 dB | 0.65 | 1 |
| kitchen | 3500 Hz / +2 dB | 1.1 | 0.85 |
| birds | 3000 Hz / +10 dB | 2.2 | 0.55 |

The Dog EQ and weight are **artistic settings**, not measured dog-human sensitivity differences or a model of canine loudness. Pure-tone audiograms support sensitivity to high frequencies, especially around the upper single-digit kilohertz range in the tested dogs, and lower sensitivity at very low frequencies, but cannot prescribe an EQ for complex room sounds. The more legible Dog mix uses a -8 dB low shelf below 180 Hz, high shelves for selected sources, and foreground/background weights. These larger values deliberately make the contrast perceptible through ordinary human headphones. A 0 dB high shelf for some sources is deliberate; we do not synthesize missing high-frequency content . The low shelf is an interpretation, not a claim that dogs cannot hear bass. Human Mode bypasses all Dog filters and retains the listener's calibrated volume and distance parameters. Dog Mode attaches its filters and source weight; switching modes does not restart playback. Both modes still use the same 3D panner and distance attenuation. A point-source panner may internally combine stereo channels, so spatial playback differs from hearing the raw file through a stereo music player.

Source positions and per-source settings are frozen in `src/audio-sources.json`, based on Raya's exported `exports/room-audio-settings-v7.json` from Dec 1, 2026. All nine sources are enabled in the authored mix. The published interface has only Human/Dog and Enable/Mute sound; `src/audio.js` applies the frozen settings. The bird source near the window was placed provisionally by visual inspection. The audio file is not modified on disk; the Dog changes run in Web Audio when the mode is active.


The v7 demonstration also reduces distance rolloff for selected sources, representing greater detectability rather than a change in physical sound propagation. It is an artistic audibility mapping, not a measured canine distance law. Human volume, reference distance and rolloff are restored unchanged from earlier browser settings. Dog output alone passes through a peak compressor (threshold -10 dB, ratio 12:1, knee 6 dB, attack 3 ms, release 200 ms); this is output management, not a model of the canine ear. The implementation caps individual source gain at 1; multipliers therefore saturate for already-loud settings.

Dog artistic pitch encoding: keys and birds +200 cents (two semitones, approximately 12.2% faster); food +150 cents (approximately 9.1% faster); blanket +100 cents (approximately 5.9% faster). Other sources retain pitch/speed. These shifts are not justified as canine pitch perception; they deliberately mark the alternative mode. The implementation uses AudioBufferSource detune, so pitch and playback duration are coupled. Hearing range is represented through source audibility and reduced rolloff, not a measured SPL threshold or newly generated ultrasound.
