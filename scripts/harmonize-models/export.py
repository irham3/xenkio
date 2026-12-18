"""Builds the Photo Compositor's harmonization model (PCT-Net CNN, MPL-2.0, see
public/models/photo-compositor/LICENSE-PCTNet.txt).

Needs the PCT-Net source, which carries the weights:
  git clone https://github.com/rakutentech/PCT-Net-Image-Harmonization pctnet
  git -C pctnet checkout 1572176ed1a72217dad7395391615329b98d30c7
  pctnet/pretrained_models/PCTNet_CNN.pth (sha256 38492a24d9a87677...)

Run from the repository root with PCTNET_DIR (default ./pctnet):
  uv run -p 3.12 --with torch --with torchvision --with kornia --with onnx --with onnxsim \
      --with onnxruntime --with numpy python scripts/harmonize-models/export.py

Writes pctnet-cnn-256.onnx: only the low-resolution network. Inputs: image 1 x 3 x 256 x 256 (RGB 0 to 1,
ImageNet-normalised) and mask 1 x 1 x 256 x 256 (0 to 1). Outputs: params 1 x 12 x 256 x 256 (a 3 x 3
colour matrix, row-major, then a 3-vector offset, both applied to the normalised pixel) and attention
1 x 1 x 256 x 256. The browser scales both up to the full picture and applies them per pixel, as
PCTNet.forward does for its full-resolution branch.
"""

import hashlib
import os
import sys
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import onnxsim
import torch

PCTNET_DIR = Path(os.environ.get("PCTNET_DIR", "pctnet"))
WEIGHTS = PCTNET_DIR / "pretrained_models" / "PCTNet_CNN.pth"
WEIGHTS_SHA256 = "38492a24d9a876777a30a844d7563c7514fa11c0914728e104eb28af222291aa"
SIZE = 256
OUT = Path("pctnet-cnn-256.onnx")

sys.path.insert(0, str(PCTNET_DIR))
from iharm.mconfigs import ALL_MCONFIGS  # noqa: E402


class LowRes(torch.nn.Module):
    """PCTNet's low-resolution branch, returning the colour parameters and attention map."""

    def __init__(self, net):
        super().__init__()
        self.net = net

    def forward(self, image, mask):
        net = self.net
        latent, attention = net.decoder(net.encoder(torch.cat((image, mask), dim=1), None), image, mask)
        return net.get_params(latent), attention


def load():
    digest = hashlib.sha256(WEIGHTS.read_bytes()).hexdigest()
    if digest != WEIGHTS_SHA256:
        sys.exit(f"{WEIGHTS} has sha256 {digest}, expected {WEIGHTS_SHA256}")
    config = ALL_MCONFIGS["CNN_pct"]
    net = config["model"](**config["params"])
    # Tensors only: the checkpoint is never unpickled as code.
    state = torch.load(WEIGHTS, map_location="cpu", weights_only=True)
    net.load_state_dict(state.get("state_dict", state))
    return net.eval()


def main():
    model = LowRes(load()).eval()
    generator = torch.Generator().manual_seed(0)
    image = torch.rand(1, 3, SIZE, SIZE, generator=generator)
    mean = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
    std = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)
    image = (image - mean) / std
    mask = torch.zeros(1, 1, SIZE, SIZE)
    mask[:, :, 64:192, 96:160] = 1

    torch.onnx.export(
        model,
        (image, mask),
        OUT,
        input_names=["image", "mask"],
        output_names=["params", "attention"],
        opset_version=17,
        dynamo=False,
    )
    simplified, ok = onnxsim.simplify(onnx.load(OUT))
    if not ok:
        sys.exit("onnxsim could not check the simplified model")
    onnx.save(simplified, OUT)

    with torch.no_grad():
        expected = [t.numpy() for t in model(image, mask)]
    session = ort.InferenceSession(str(OUT), providers=["CPUExecutionProvider"])
    got = session.run(None, {"image": image.numpy(), "mask": mask.numpy()})
    for name, a, b in zip(["params", "attention"], expected, got):
        print(f"{name}: max difference {np.abs(a - b).max():.2e}")
    print(f"{OUT}: {OUT.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
