# Stava Dam picture/sound timeline (respectful memorial). DUR is the measured voice.wav
# duration; every beat is anchored to words.json / sentences.json.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 64.491 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 4.062, 2: 8.496, 3: 12.531, 4: 15.954, 5: 19.456, 6: 21.548, 7: 23.852, 8: 27.461, 9: 30.724, 10: 33.189, 11: 35.36, 12: 38.996, 13: 41.78, 14: 43.685, 15: 45.111, 16: 48.188, 17: 51.158, 18: 52.823, 19: 56.858, 20: 58.338, 21: 61.121}

# ---- anchors from the narration (words.json / sentences.json) ----
# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]                       # ordinary summer lunch
SETTING_END = SENT[3]                    # two steep earth dams
HOOP = SENT[2]
SLIP = SENT[3]                           # steep dams / warning clank
BURST = SENT[5]                          # drainage pipe sagged
BURST_SENT = SENT[6]                     # water stayed trapped
BLAST = SENT[9]                          # upper dam gave way
WALL = 34.94                             # lower dam followed
GALLONS = SENT[11]                       # wave of mud races downhill
WAVE = SENT[12]                          # reached the Avisio River
TEA = SENT[5]                            # pipe creak
WAKE = SENT[18]                          # rebuilt / foundation
SNAP = 32.94                             # upper dam gives way, soft thud
DIED2 = SENT[19]
LUCKILY = SENT[14]                       # no joke belongs here
UNLUCKY = SENT[15]                       # families, neighbours
VAT = SENT[8]                            # sandcastle analogy
HOOPS = SENT[8]
STRAIN = 28.127                          # sandcastle wall soaks
BALLOON = SENT[14]                       # memorial quiet swell
POP = SENT[18]                           # foundation teaches (soft chime)
AFTER = SENT[18]                         # rebuilt / foundation
CENTURY = SENT[20]                       # valley green again
THEATRE = SENT[20]                       # names remain
STILL = SENT[20]
END = DUR

# music dropout: silent through collapse, wave and the plainly
# stated 268 deaths, returning at the memorial. Respectful.
QUAKE = 32.94                            # upper dam gave way
DROPOUT_START = QUAKE
RETURN = SENT[14]                        # no joke / memorial return
CRASH = SNAP
BOWL_ANALOGY = SENT[8]                   # sandcastle analogy
LAKE = SENT[20]                          # green valley callback

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
