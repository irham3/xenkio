"""Builds the Photo Colorizer's ONNX models (DDColor, Apache-2.0, see public/models/colorize-photo/LICENSE-DDColor.txt).

Needs the DDColor source and weights:
  git clone https://github.com/piddnad/DDColor ddcolor && git -C ddcolor checkout 2adb63f2656ac41cbdf7b894cddd94121a3faf13
  weights from https://huggingface.co/piddnad/DDColor-models at e9e7b527709c8aeb2f5e1bf701e72fd468a13baa:
    ddcolor_paper_tiny.pth (sha256 81dd6439...), ddcolor_modelscope.pth (sha256 17c460d7...),
    ddcolor_artistic.pth (sha256 a591ee5b...), ddcolor_paper.pth (sha256 78978178...)

Run from the repository root with DDCOLOR_DIR (default ./ddcolor) and WEIGHTS_DIR (default ./weights):
  uv run -p 3.12 --with torch --with timm --with onnx --with onnxsim --with onnxconverter-common \
      --with scikit-image --with opencv-python-headless python scripts/colorize-models/export.py

Writes ddcolor-{tiny,large,artistic,paper}-512-mixed.onnx; name variants as arguments to build only those. Input: 1 x 3 x 512 x 512 grey RGB (Lab lightness, no colour, 0 to 1).
Output: 1 x 2 x 512 x 512 Lab a and b. Weights are 16-bit; normalisation, softmax, erf and the divisions stay
32-bit, because a fully 16-bit graph gives wrong colours on WebGPU (mean error 14 to 27 grey levels, on
onnxruntime-web 1.22 and 1.31) while this one is within one grey level of PyTorch. Split nodes become Slice
nodes, which the older WebGPU runtime gets wrong.
"""

import os
import sys
from pathlib import Path

import numpy as np
import onnx
import onnxsim
import torch
from onnx import helper, numpy_helper, shape_inference
from onnxconverter_common import float16

DDCOLOR_DIR = Path(os.environ.get("DDCOLOR_DIR", "ddcolor"))
WEIGHTS_DIR = Path(os.environ.get("WEIGHTS_DIR", "weights"))
SIZE = 512
KEEP_32_BIT = ["ReduceMean", "Pow", "Sqrt", "LayerNormalization", "Softmax", "Erf", "Div", "Sub"]
VARIANTS = {
    "tiny": ("ddcolor_paper_tiny.pth", "convnext-t"),
    "large": ("ddcolor_modelscope.pth", "convnext-l"),
    "artistic": ("ddcolor_artistic.pth", "convnext-l"),
    "paper": ("ddcolor_paper.pth", "convnext-l"),
}

sys.path.insert(0, str(DDCOLOR_DIR))
from basicsr.archs.ddcolor_arch import DDColor  # noqa: E402


def build(weights: str, encoder: str) -> torch.nn.Module:
    model = DDColor(
        encoder_name=encoder,
        decoder_name="MultiScaleColorDecoder",
        input_size=[SIZE, SIZE],
        num_output_channels=2,
        last_norm="Spectral",
        do_normalize=False,
        num_queries=100,
        num_scales=3,
        dec_layers=9,
    )
    state = torch.load(WEIGHTS_DIR / weights, map_location="cpu", weights_only=True)["params"]
    # The encoder's ImageNet classifier head is in the file and unused.
    model.load_state_dict(state, strict=False)
    return model.eval()


def splits_to_slices(model: onnx.ModelProto) -> None:
    shapes = {
        v.name: [d.dim_value for d in v.type.tensor_type.shape.dim]
        for v in shape_inference.infer_shapes(model).graph.value_info
    }
    inits = {i.name: i for i in model.graph.initializer}
    nodes = []
    for node in model.graph.node:
        if node.op_type != "Split":
            nodes.append(node)
            continue
        attrs = {a.name: a for a in node.attribute}
        axis = attrs["axis"].i if "axis" in attrs else 0
        if len(node.input) > 1 and node.input[1]:
            sizes = numpy_helper.to_array(inits[node.input[1]]).tolist()
        else:
            sizes = [shapes[node.input[0]][axis] // len(node.output)] * len(node.output)
        start = 0
        for i, (out, size) in enumerate(zip(node.output, sizes)):
            names = [f"{node.name}_{i}_{k}" for k in ("starts", "ends", "axes")]
            for name, value in zip(names, (start, start + size, axis)):
                model.graph.initializer.append(numpy_helper.from_array(np.array([value], np.int64), name))
            nodes.append(helper.make_node("Slice", [node.input[0], *names], [out], name=f"{node.name}_slice{i}"))
            start += size
    del model.graph.node[:]
    model.graph.node.extend(nodes)


def main() -> None:
    wanted = sys.argv[1:] or list(VARIANTS)
    for variant, (weights, encoder) in VARIANTS.items():
        if variant not in wanted:
            continue
        full = Path(f"ddcolor-{variant}-{SIZE}.onnx")
        torch.onnx.export(
            build(weights, encoder),
            torch.rand(1, 3, SIZE, SIZE),
            full,
            opset_version=17,
            input_names=["input"],
            output_names=["output"],
            dynamo=False,
        )
        model, ok = onnxsim.simplify(onnx.load(full))
        assert ok, "onnxsim could not check the simplified graph"
        splits_to_slices(model)
        mixed = float16.convert_float_to_float16(model, keep_io_types=True, op_block_list=KEEP_32_BIT)
        onnx.save(mixed, f"ddcolor-{variant}-{SIZE}-mixed.onnx")
        full.unlink()
        print(f"ddcolor-{variant}-{SIZE}-mixed.onnx")


if __name__ == "__main__":
    main()
