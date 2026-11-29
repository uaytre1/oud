#!/usr/bin/env python3
# SPDX-License-Identifier: LGPL-3.0-only
"""Export the official PESTO mir-1k_g7 parameters to little-endian float32."""
from pathlib import Path
import sys

import numpy as np
import pesto
import torch

root = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "media" / "pesto")
root.mkdir(parents=True, exist_ok=True)
torch.set_num_threads(2)
model = pesto.load_model("mir-1k_g7", 10, sampling_rate=22050)
params = model.state_dict()
pre = model.preprocessor.hcqt_kernels.cqt_kernels[0]
kernels = pre.conv.weight.detach().numpy()[:, 0, :]
lengths = pre.sqrt_lengths.numpy().ravel()
packed = []
for k in range(model.crop_cqt.max_steps, len(lengths) + model.crop_cqt.min_steps):
    length = lengths[k]
    real, imag = kernels[k], kernels[k + len(lengths)]
    nz = np.flatnonzero((real != 0) | (imag != 0))
    lo, hi = nz[0], nz[-1] + 1
    packed.extend((np.array([lo, hi - lo]), real[lo:hi] * length, imag[lo:hi] * length))
cqt = np.concatenate(packed).astype("<f4")
cqt.tofile(root / "cqt.bin")

names = ["encoder.layernorm", "encoder.conv1.0", "encoder.prefilt_layers.0.0",
         "encoder.prefilt_layers.1.0", "encoder.conv_layers.0", "encoder.conv_layers.3",
         "encoder.conv_layers.6", "encoder.conv_layers.9", "encoder.fc"]
with (root / "model.bin").open("wb") as f:
    for name in names:
        for param in ("weight", "bias"):
            if name + "." + param in params:
                params[name + "." + param].numpy().astype("<f4").tofile(f)
print("CQT bytes", cqt.nbytes, "crop", model.crop_cqt.max_steps, model.crop_cqt.min_steps,
      "shift", model.shift.item(), "hop", pre.hop_length, "residual", model.encoder.residual,
      "bins per semitone", model.bins_per_semitone)
