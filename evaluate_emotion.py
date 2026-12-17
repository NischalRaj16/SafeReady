"""Recheck Lena's held-out generated disaster messages from All_models.zip.

Usage: python evaluate_emotion.py PATH_TO_All_models.zip
"""
import csv
import io
import json
import os
import sys
import zipfile
from collections import Counter
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
os.environ.setdefault("HF_HOME", str(Path(__file__).resolve().parent / ".model-cache"))

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

archive = Path(sys.argv[1])
with zipfile.ZipFile(archive) as source:
    rows = list(csv.DictReader(io.StringIO(source.read("All_models/chatbot_train/chatbot_train.csv").decode("utf-8-sig"))))
test = [row for row in rows if row["split"] == "test"]
model_dir = Path(__file__).resolve().parent / "models" / "emotion_roberta_base_v2"
tokenizer = AutoTokenizer.from_pretrained(model_dir, local_files_only=True)
model = AutoModelForSequenceClassification.from_pretrained(model_dir, local_files_only=True).eval()
torch.set_num_threads(2)
predictions = []
for start in range(0, len(test), 16):
    batch = test[start:start + 16]
    inputs = tokenizer([row["text"] for row in batch], return_tensors="pt", padding=True, truncation=True, max_length=128)
    with torch.inference_mode():
        logits = model(**inputs).logits
    predictions += [model.config.id2label[int(i)] for i in logits.argmax(dim=-1)]

labels = list(model.config.label2id)
scores = {}
for label in labels:
    tp = sum(row["emotion"] == label and pred == label for row, pred in zip(test, predictions))
    fp = sum(row["emotion"] != label and pred == label for row, pred in zip(test, predictions))
    fn = sum(row["emotion"] == label and pred != label for row, pred in zip(test, predictions))
    scores[label] = 2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else 0
print(json.dumps({"held_out_generated_messages": len(test), "macro_f1": sum(scores.values()) / len(scores),
                  "per_class_f1": scores, "predicted_counts": dict(Counter(predictions))}, indent=2))
