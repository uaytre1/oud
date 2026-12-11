# Export CREPE "tiny" (torchcrepe, MIT; the CREPE model by Kim et al. 2018, MIT) to media/crepe-tiny.bin for the
# browser (js/upload-analyze.js, the fourth pitch voter of My songs). Float16 (was float32), little-endian, in this order:
# conv1..conv6: weight [out, in, k] then bias [out], BN gamma, beta, running mean, running var; classifier weight
# [360, 256] then bias [360]. usage: python export_crepe_tiny.py <repo>
import sys, os, numpy as np, torch, torchcrepe
m = torchcrepe.Crepe('tiny'); m.load_state_dict(torch.load(os.path.join(os.path.dirname(torchcrepe.__file__), 'assets', 'tiny.pth'), map_location='cpu')); m.eval()
parts = []
for i in range(1, 7):
    c, b = getattr(m, f'conv{i}'), getattr(m, f'conv{i}_BN')
    parts += [c.weight.detach().numpy()[..., 0], c.bias.detach().numpy(), b.weight.detach().numpy(), b.bias.detach().numpy(), b.running_mean.numpy(), b.running_var.numpy()]
parts += [m.classifier.weight.detach().numpy(), m.classifier.bias.detach().numpy()]
a = np.concatenate([p.astype('<f2').ravel() for p in parts]); a.tofile(   # CREPE_F16: float16 since 2026-12-11 (js crepeWeights)
    os.path.join(sys.argv[1], 'media', 'crepe-tiny.bin'))
print(a.size, 'floats')
