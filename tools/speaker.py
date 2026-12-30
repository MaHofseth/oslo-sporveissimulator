"""The loudspeakers' voice, for tools/voice.mjs: `speaker.py <folder> <announcer.wav> <list.json> <out>`, a list of {id, ways, said}.

VoxCPM2 says each piece several times in the voice of announcer.wav, a man it made up from a description. It never says a thing twice alike, and
cannot be told how: so Piper, which can, says it from the list in tools/pronounce.mjs, and the take nearest to that is kept. `ways` are the
spellings it tries. The farthest quarter gets more tries. The quiet at either end is cut off, soft syllables are lifted a little, and
all are made equally loud. <out>/log.json has how far off each was: listen to the farthest.
"""
import json
import sys
import wave
from pathlib import Path

import librosa
import numpy as np
import torch
from piper import PiperVoice, SynthesisConfig
from voxcpm import VoxCPM

FIRST, MORE, FAR, LIFT, LOUD, PEAK = 3, 4, 0.25, -0.15, 0.12, 0.89
# What is said in announcer.wav.
CLIP = 'Velkommen om bord. Denne trikken går gjennom sentrum. Husk å ta med deg alle eiendelene dine når du går av.'

folder, clip, items, out = Path(sys.argv[1]), sys.argv[2], json.load(open(sys.argv[3], encoding='utf-8')), Path(sys.argv[4])
(out / 'takes').mkdir(parents=True, exist_ok=True)
guide = PiperVoice.load(str(next((folder / 'models/piper').glob('*.onnx'))))
voice = VoxCPM.from_pretrained(str(folder / 'models/voxcpm2'), load_denoiser=False, optimize=False)
rate = voice.tts_model.sample_rate


def loudness(x, seconds, rate):
    """How loud it is around each sample."""
    n = max(1, int(seconds * rate))
    sums = np.concatenate([np.zeros(1), np.cumsum(np.pad(x.astype(np.float64) ** 2, (n // 2, n - n // 2)))])
    return np.sqrt(np.maximum(0, sums[n:n + len(x)] - sums[:len(x)]) / n)


def finish(x, rate):
    level = loudness(x, 0.02, rate)
    heard = np.nonzero(level > level.max() * 0.012)[0]
    x = x[max(0, heard[0] - int(0.015 * rate)):heard[-1] + int(0.05 * rate)].astype(np.float64)
    level = loudness(x, 0.06, rate)
    x = x * (np.maximum(level, level.max() * 0.08) / level.max()) ** LIFT
    level = loudness(x, 0.03, rate)
    x *= LOUD / np.sqrt(np.mean(x[level > level.max() * 0.2] ** 2))
    over = np.abs(x) > 0.6
    x[over] = np.sign(x[over]) * (0.6 + (PEAK - 0.6) * np.tanh((np.abs(x[over]) - 0.6) / (PEAK - 0.6)))
    edge = int(0.012 * rate)
    x[:edge] *= np.linspace(0, 1, edge)
    x[-3 * edge:] *= np.linspace(1, 0, 3 * edge)
    return x


def write(path, x):
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


def sounds(x, rate):
    """What is said, with little of who says it."""
    x = librosa.resample(np.asarray(x, np.float32), orig_sr=rate, target_sr=16000)
    m = librosa.feature.mfcc(y=x, sr=16000, n_mfcc=14, n_fft=512, hop_length=160, n_mels=40, fmin=80, fmax=7000)[1:]
    return (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6)


def guided(item):
    made, r = [], guide.config.sample_rate
    for part in [list(item['said'] + '.')] if item.get('said') else guide.phonemize(item['ways'][0]):
        x = guide.phoneme_ids_to_audio(guide.phonemes_to_ids(part), SynthesisConfig(length_scale=1.15, noise_scale=0.2, noise_w_scale=0.2))
        made.append(x[0] if isinstance(x, tuple) else x)
    return sounds(finish(np.concatenate(made), r), r)


def tries(item, right, numbers):
    for k in numbers:
        text = item['ways'][k % len(item['ways'])]
        torch.manual_seed(100 + k)
        x = finish(voice.generate(text=text, prompt_wav_path=clip, prompt_text=CLIP, reference_wav_path=clip, cfg_value=2.0, inference_timesteps=10), rate)
        d, way = librosa.sequence.dtw(sounds(x, rate), right, metric='cosine')
        write(out / 'takes' / f"{item['id']}-{k}.wav", x)
        yield round(float(d[-1, -1] / len(way)), 4), k, round(len(x) / rate, 2), text


right = {i['id']: guided(i) for i in items}
log = {i['id']: list(tries(i, right[i['id']], range(max(FIRST, 2 * len(i['ways']))))) for i in items}
for i in sorted(items, key=lambda i: -min(log[i['id']])[0])[:max(1, int(len(items) * FAR))]:
    n = len(log[i['id']])
    log[i['id']] += tries(i, right[i['id']], range(n, n + MORE))
for i in items:
    k = min(log[i['id']])[1]
    (out / f"{i['id']}.wav").write_bytes((out / 'takes' / f"{i['id']}-{k}.wav").read_bytes())
json.dump(dict(sorted(((k, sorted(v)) for k, v in log.items()), key=lambda p: -p[1][0][0])), open(out / 'log.json', 'w'), ensure_ascii=False, indent=1)
