"""Builds public/models/eraser/migan-512.fp16.onnx, the AI Object Eraser's quick model.

Source: migan.onnx from huggingface.co/andraniksargsyan/migan (MIT, MI-GAN by Picsart AI Research).
The weights are stored as fp16 with a Cast back to fp32, which halves the file; the computation is
unchanged (on three test crops PSNR and LPIPS matched the original to the second decimal).

  uv run --with onnx --with numpy python scripts/eraser-models/fp16.py migan.onnx \\
      public/models/eraser/migan-512.fp16.onnx
"""

import sys

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper

source, target = sys.argv[1:]
model = onnx.load(source)
graph = model.graph
casts, weights = [], []
for init in graph.initializer:
    array = numpy_helper.to_array(init)
    # Small tensors are shapes and constants that must keep their type.
    if init.data_type == TensorProto.FLOAT and array.size > 64:
        stored = init.name + '_fp16'
        weights.append(numpy_helper.from_array(array.astype(np.float16), stored))
        casts.append(helper.make_node('Cast', [stored], [init.name], to=TensorProto.FLOAT))
    else:
        weights.append(init)
del graph.initializer[:]
graph.initializer.extend(weights)
nodes = casts + list(graph.node)
del graph.node[:]
graph.node.extend(nodes)
onnx.checker.check_model(model)
onnx.save(model, target)
