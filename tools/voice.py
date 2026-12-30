"""Says what people at Big Dipper say, for tools/voice.mjs: `voice.py <model.onnx> <list.json>`, a list of {out, text, who}."""
import json
import sys
import wave

import numpy as np
from piper import PiperVoice, SynthesisConfig

voice = PiperVoice.load(sys.argv[1])
for item in json.load(open(sys.argv[2], encoding='utf-8')):
    made = np.concatenate([c.audio_float_array for c in voice.synthesize(item['text'], SynthesisConfig(speaker_id=int(item['who'])))])
    with wave.open(item['out'], 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(voice.config.sample_rate)
        f.writeframes((np.clip(made, -1, 1) * 32767).astype('<i2').tobytes())
