"""Records every line of the conversations in js/ as an MP3 in assets/voices/.

The voices are made with Kokoro-82M (Apache 2.0). It runs on your own computer, nothing is sent anywhere.
Setup:  pip install kokoro-onnx numpy, and have ffmpeg installed.
Run:    python tools/voices.py MODEL.onnx VOICES_DIR [--all]
MODEL.onnx is onnx/model.onnx and VOICES_DIR is voices/ from onnx-community/Kokoro-82M-v1.0-ONNX on Hugging Face.
Only new or changed lines are recorded, and files for lines that are gone are deleted. --all records everything again.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'voices'
# speaker: (Kokoro voice, language, pitch, speed, ffmpeg effects)
ROOM = 'aecho=0.9:0.5:{}:{}'
CAST = {
    'Vinnie': ('am_michael', 'en-us', .94, .9, 'bass=g=3:f=140'),
    'Cousin Hammer': ('am_fenrir', 'en-us', .88, .97, 'bass=g=4:f=120'),
    'Officer Ray': ('af_kore', 'en-us', 1, .94, 'highpass=f=420,lowpass=f=3200,acompressor=threshold=0.1:ratio=4'),  # always on the shell phone
    'DJ Cal Amari': ('am_puck', 'en-us', 1.02, .95, 'bass=g=2:f=150'),
    'Dr. Isla Fault': ('bf_emma', 'en-gb', .98, .96, 'anull'),
    'Davy Jones': ('bm_george', 'en-gb', .84, .9, 'bass=g=5:f=110,' + ROOM.format('70|130', '0.22|0.14')),
    'Mort the Undertaker': ('bm_fable', 'en-gb', .88, .88, 'bass=g=3:f=130,' + ROOM.format('55|95', '0.16|0.1')),
    # the monsters in js/dread.js, heard from all around the swimmer: echoes that come before the words as well as after
    'Cthulhu': ('bm_lewis', 'en-gb', .74, .74, 'asplit=3[a][b][c];[b]asetrate=12000,aresample=24000,atempo=2,volume=0.35[b];[c]areverse,aecho=0.8:0.7:180|330|520:0.4|0.28|0.16,areverse,highpass=f=300,volume=0.22[c];[a][b][c]amix=3:duration=longest:normalize=0,' + ROOM.format('230|430|730', '0.2|0.13|0.08')),
    'The Kraken': ('bm_george', 'en-gb', .7, .7, 'asplit[a][b];[b]asetrate=12000,aresample=24000,atempo=2,volume=0.4[b];[a][b]amix=2:duration=longest:normalize=0,bass=g=5:f=90,' + ROOM.format('240|520', '0.2|0.12')),
    'The Leviathan': ('am_adam', 'en-us', .72, .66, 'tremolo=f=23:d=0.35,vibrato=f=4:d=0.15,bass=g=4:f=110,' + ROOM.format('190|370|610', '0.22|0.15|0.08')),
    'Cousin Hammer?': ('am_fenrir', 'en-us', .84, .78, 'vibrato=f=2.3:d=0.7,asplit[a][b];[b]asetrate=25500,aresample=24000,atempo=0.941,adelay=45,volume=0.6[b];[a][b]amix=2:duration=longest:normalize=0,' + ROOM.format('210|480', '0.3|0.2')),
    'The Lamplighter': ('bm_lewis', 'en-gb', .82, .84, 'bass=g=5:f=100,' + ROOM.format('110|230|390', '0.2|0.12|0.07')),
}
NAMES = {'HAM': 'Cousin Hammer', 'MORT': 'Mort the Undertaker', 'LAMPLIGHTER': 'The Lamplighter', 'this.name': 'Dr. Isla Fault'}
SAY_AS = {
    'Ph’nglui mglw’nafh Cthulhu R’lyeh wgah’nagl fhtagn': 'Fuhn gluey, muh glue naff, kuh thoo loo, ruh lee yeh, wuh gah nahgle, fuh tah gun',
    'USS Tartar': 'U.S.S. Tartar', 'cuz': 'cuzz', 'Alcatrawl': 'Alka-trawl', '’': "'"}
RETRY = 'Ready for another go? Same plan as before.'


def key(who, text):  # the same sum as voiceKey() in js/talk.js
    h = 2166136261
    for c in who + '|' + text:
        h = (h ^ ord(c)) * 16777619 & 0xffffffff
    return f'{h:08x}'


def script():
    """Every [speaker, text] pair in the conversations. A line with several versions gives all of them."""
    lines = {}
    string = r"'((?:[^'\\]|\\.)*)'"
    for path in sorted((ROOT / 'js').glob('*.js')):
        source = path.read_text()
        blocks = re.findall(r'\bbrief: \[(.*?\])\],\n', source, re.S) + re.findall(r'Talk\.start\(\{.*?\blines: ?(.*?\]\s*\]) ?\}\)', source, re.S)
        for block in blocks:
            for who, rest in re.findall(r"\[('[^']+'|HAM|MORT|LAMPLIGHTER|this\.name), (.*?)\](?=[,\]\s]|$)", block):
                who = NAMES.get(who, who.strip("'"))
                if who == 'Dr. Isla Fault' and 'missions[0].line' in rest:
                    rest = re.search(r"\bline: ?('(?:[^'\\]|\\.)*')", source).group(1)
                for text in re.findall(string, rest):
                    if len(text) > 9 or ' ' in text:  # not the names of saved choices
                        lines[key(who, text)] = (who, text.replace("\\'", "'"))
                lines[key(who, RETRY)] = (who, RETRY)
    for who, says in re.findall(r"who: '([^']+)'.*?says: \[(.*?)\n {6}\],", (ROOT / 'js' / 'dread.js').read_text(), re.S):  # what the monsters say
        for text in re.findall(r"\['\w+', '([^']+)'\]", says):
            lines[key(who, text)] = (who, text)
    return {k: v for k, v in lines.items() if v != ('Vinnie', RETRY) and v != ('Officer Ray', RETRY)}


def main(model, voices, every=False):
    import numpy as np
    import onnxruntime
    from kokoro_onnx.tokenizer import Tokenizer
    speak, tokens = onnxruntime.InferenceSession(model), Tokenizer()
    lines = script()
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.mp3'):
        if old.stem not in lines:
            old.unlink()
    for name, (who, text) in lines.items():
        target = OUT / f'{name}.mp3'
        if target.exists() and not every:
            continue
        voice, lang, pitch, speed, effects = CAST[who]
        for a, b in SAY_AS.items():
            text = re.sub(rf'\b{a}\b' if a.isalpha() else re.escape(a), b, text)
        ids = tokens.tokenize(tokens.phonemize(text, lang))
        style = np.fromfile(Path(voices) / f'{voice}.bin', np.float32).reshape(-1, 1, 256)[len(ids) - 1]
        sound = speak.run(None, {'input_ids': [[0, *ids, 0]], 'style': style, 'speed': np.array([speed / pitch], np.float32)})[0].ravel()
        loud = np.flatnonzero(np.abs(sound) > .01)
        sound = sound[max(loud[0] - 2400, 0):loud[-1] + 3600]
        chain = f'asetrate={round(24000 * pitch)},aresample=24000,{effects}'
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-af', chain, '-ac', '1', '-f', 'f32le', '-'],
                             input=sound.astype(np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout
        sound = np.frombuffer(raw, np.float32)
        sound = np.tanh(sound * .12 / np.sqrt(np.mean(sound[np.abs(sound) > .01] ** 2)))  # everybody equally loud
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-b:a', '56k', str(target)], input=sound.astype(np.float32).tobytes(), check=True)
        print(name, who, text, flush=True)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        for name, (who, text) in script().items():
            print(name, who, '|', text)
    else:
        main(sys.argv[1], sys.argv[2], '--all' in sys.argv)
