# Stava Dam - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,095,562 samples = 64.491 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.4 LU, max momentary -8.6 LUFS, max short-term -12.5 LUFS
- Stems: voice -13.5 LUFS, music -24.3 LUFS, sfx -32.0 LUFS (voice gain +6.58 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 5.19 dB, active (>0.1 dB) on 22.87 % of samples, >0.5 dB on 11.38 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.4 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.5 LUFS
    LRA high:  -13.1 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-4.06 | -13.2 | -22.9 | -35.9 | -22.7 | 9.5 | 8.6 | 5.6 |
| setting | 4.06-12.53 | -13.4 | -23.8 | -30.7 | -23.1 | 9.7 | 9.2 | 2.7 |
| action | 12.53-27.46 | -14.0 | -24.0 | -38.1 | -23.9 | 9.8 | 9.2 | 5.1 |
| burst (dropout) | 32.94-43.69 | -13.5 | -53.6 | -28.7 | -28.7 | 15.2 | 15.7 | 7.8 |
| return | 43.69-52.82 | -13.3 | -25.3 | -37.1 | -25.1 | 11.7 | 10.9 | 4.9 |
| bowl | 27.46-32.94 | -12.8 | -24.3 | -32.7 | -23.7 | 11.0 | 10.1 | 4.9 |
| consequence | 52.82-58.34 | -13.3 | -23.8 | -35.6 | -23.5 | 10.2 | 9.2 | 5.9 |
| callback | 58.34-64.49 | -14.2 | -25.3 | -38.5 | -25.1 | 10.9 | 10.0 | 5.0 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -12.2, setting -8.9, action -9.4, bowl -8.8, return -8.6, consequence -8.4, callback -10.6, dropout -9.4.

Rides (music only, dB): 3.55-4.05 s -3.0, 43.00-43.65 s -4.0, 63.90-64.40 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under 'thirty-three men climbed out.' |
| 4.45 | 134 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.40 | 252 | full band: theme A3-A4 (cymbal) under eighteen safe dives, routine |
| 12.45 | 374 | action march: the next dive, then Falcon lowering and divers docking (theme repeats) |
| 27.55 | 826 | analogy: music-box theme over the soaked sandcastle wall |
| 31.90 | 957 | action: soft roll into the dead stop as the upper dam gives way |
| 32.94 | 988 | DEAD STOP on the collapse - music silent through wave and 268 deaths, respectful |
| 43.80 | 1314 | memorial return: pad, soft low brass, vibes - families and neighbours |
| 52.95 | 1588 | rebuilt: soft theme returns as the foundation teaches |
| 56.86 | 1706 | brief hush: the ponds are gone |
| 57.65 | 1730 | warm pad bridge into the green valley |
| 58.45 | 1754 | callback: green valley, names remain - relaxed vibes, pizzicato, brushes |
| 63.90 | 1917 | final chord on remember them, rings out |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.5 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | Alpine air: breeze, birds, river (hook-setting) | -29 | -29.0 | -42.5 | +0.00 |
| 2 | 1.000 | 30.0 | church_bell | distant village church bell (hook) | -8 | -14.0 | -27.5 | +0.00 |
| 3 | 4.062 | 121.9 | family_murmur | village lunch murmur in Stava | -10 | -16.0 | -29.5 | +0.00 |
| 4 | 12.531 | 375.9 | warning_clank | steep dam: survey chain clank + rattle | -7 | -13.0 | -26.5 | +0.00 |
| 5 | 19.456 | 583.7 | cat_bell | pipe drip bell-clink (gentle, far) | -16 | -22.0 | -35.5 | +0.20 |
| 6 | 19.456 | 583.7 | release_clank | drain pipe sags: metal strain + timber creak | -10 | -16.0 | -29.5 | +0.00 |
| 7 | 27.461 | 823.8 | squeeze_creak | sandcastle wall creaks as it soaks | -9 | -15.0 | -28.5 | +0.00 |
| 8 | 28.127 | 843.8 | hands_strain | water poured on sand: soft whoosh + creak | -10 | -16.0 | -29.5 | +0.00 |
| 9 | 30.724 | 921.7 | exploded_hit | upper dam gives way: earth slide + soft thud | -6 | -12.0 | -25.5 | +0.00 |
| 10 | 32.940 | 988.2 | amb_blast (bed, integrated) | low earth rumble bed (collapse and wave, gentle, respectful) | -18 | -18.0 | -31.5 | +0.00 |
| 11 | 32.940 | 988.2 | impact_boom | collapse moment: soft thud, then quiet | -12 | -18.0 | -31.5 | +0.00 |
| 12 | 34.940 | 1048.2 | house_wreck | lower dam follows: whoosh + soft thud (gentle) | -5 | -11.0 | -24.5 | +0.00 |
| 13 | 35.360 | 1060.8 | doors_smash | mud wave races downhill (no voices) | -5 | -11.0 | -24.5 | +0.00 |
| 14 | 38.996 | 1169.9 | fall_whistle | wave reaches the Avisio River: whoosh + water | -6 | -12.0 | -25.5 | +0.00 |
| 15 | 43.685 | 1310.6 | amb_farm2 (bed, integrated) | warm Alpine air returns (memorial, rebuilt, green valley) | -30 | -30.0 | -43.5 | +0.00 |
| 16 | 43.685 | 1310.6 | empty_swell | memorial quiet swell, candles lit | -10 | -16.0 | -29.5 | +0.00 |
| 17 | 52.823 | 1584.7 | chickens_gone | quiet murmur at the rebuilt village | -13 | -19.0 | -32.5 | +0.00 |
| 18 | 52.823 | 1584.7 | foundation_chime | foundation teaches: soft chime | -12 | -18.0 | -31.5 | +0.00 |
| 19 | 52.823 | 1584.7 | survived_clank | rebuilt Stava: quiet brass clanks | -11 | -17.0 | -30.5 | +0.00 |
| 20 | 58.338 | 1750.1 | crater_steps | quiet steps among the name stones | -16 | -22.0 | -35.5 | +0.00 |
| 21 | 59.138 | 1774.1 | theatre_step | quiet memorial step 2/3 | -16 | -22.0 | -35.5 | +0.20 |
| 22 | 59.938 | 1798.1 | theatre_step | quiet memorial step 3/3 | -16 | -22.0 | -35.5 | +0.00 |
| 23 | 63.591 | 1907.7 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.5 | +0.30 |
