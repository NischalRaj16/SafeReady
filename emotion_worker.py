"""Local, offline inference for Lena's English RoBERTa emotion classifier.

One JSON request per stdin line, one JSON response per stdout line. Never log
message text. The Node service owns the HTTP boundary and input validation.
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

MODEL = Path(__file__).resolve().parent / "models" / "emotion_roberta_base_v2"
tokenizer = AutoTokenizer.from_pretrained(MODEL, local_files_only=True)
model = AutoModelForSequenceClassification.from_pretrained(MODEL, local_files_only=True)
model.eval()
torch.set_num_threads(2)

for line in sys.stdin:
    request = None
    try:
        request = json.loads(line)
        text = request["text"]
        if not isinstance(text, str) or not 1 <= len(text) <= 2000:
            raise ValueError("Invalid text")
        inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=128)
        with torch.inference_mode():
            logits = model(**inputs).logits[0]
        index = int(logits.argmax().item())
        response = {"id": request["id"], "emotion": model.config.id2label[index],
                    "model": "emotion_roberta_base_v2", "language": "en"}
    except Exception:
        response = {"id": request.get("id") if isinstance(request, dict) else None,
                    "error": "Inference failed"}
    print(json.dumps(response, ensure_ascii=False), flush=True)
