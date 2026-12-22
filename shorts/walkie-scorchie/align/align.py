import sys, json, os, pocketsphinx as ps
from pocketsphinx import Decoder
here = os.path.dirname(os.path.abspath(__file__))
model = os.path.join(os.path.dirname(ps.__file__), "model", "en-us")
text = open(os.path.join(here, "text.txt")).read().split()
d = Decoder(hmm=os.path.join(model, "en-us"), dict=os.path.join(here, "dict.dict"), samprate=16000, loglevel="ERROR")
d.set_align_text(" ".join(text))
raw = open(os.path.join(here, "voice16.raw"), "rb").read()
d.start_utt(); d.process_raw(raw, full_utt=True); d.end_utt()
words = [{"w": s.word, "start": s.start_frame / 100, "end": (s.end_frame + 1) / 100} for s in d.seg() if s.word not in ("<s>", "</s>", "<sil>", "(NULL)")]
print(len(words), "aligned of", len(text), file=sys.stderr)
json.dump(words, open(os.path.join(here, "..", "voice", "words.json"), "w"), indent=0)
