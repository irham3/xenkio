"""fp16 weights; the grid maths, keypoint heatmaps and norms stay fp32. mixed.py in.onnx out.onnx"""
import sys, onnx, warnings, numpy as np
from onnx import numpy_helper as nh
from onnxconverter_common import float16
warnings.filterwarnings("ignore")
m = onnx.load(sys.argv[1])
HEAVY = {"Conv", "Relu", "LeakyRelu", "AveragePool", "Resize", "InstanceNormalization"}
nodes = [n.name for n in m.graph.node
         if n.name.startswith("gs4_") or n.name.endswith("_4d")
         or (n.name.startswith("/dense_motion_network") and n.op_type not in HEAVY)]
OPS = list(float16.DEFAULT_OP_BLOCK_LIST) + ["InstanceNormalization", "Softmax", "Exp", "Pow", "ReduceSum", "GridSample"]
half = float16.convert_float_to_float16(m, keep_io_types=True, op_block_list=OPS, node_block_list=nodes)
# Resize scales must stay float32
prod = {o: n for n in half.graph.node for o in n.output}
for n in half.graph.node:
    if n.op_type == "Resize" and len(n.input) > 2 and n.input[2] in prod and prod[n.input[2]].op_type == "Constant":
        a = prod[n.input[2]].attribute[0]
        if a.t.data_type == onnx.TensorProto.FLOAT16:
            a.t.CopyFrom(nh.from_array(nh.to_array(a.t).astype(np.float32), a.t.name))
onnx.save(half, sys.argv[2]); print(len(nodes), "nodes kept fp32")
