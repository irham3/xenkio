"""Plain fp16 weights with fp32 IO and norms. half.py in.onnx out.onnx"""
import sys, onnx, warnings, collections
from onnxconverter_common import float16
warnings.filterwarnings("ignore")
m = onnx.load(sys.argv[1]); print(collections.Counter(n.op_type for n in m.graph.node))
OPS = list(float16.DEFAULT_OP_BLOCK_LIST) + ["InstanceNormalization", "BatchNormalization", "LayerNormalization", "Softmax", "Exp", "Pow", "ReduceMean", "Sqrt", "Erf"]
onnx.save(float16.convert_float_to_float16(m, keep_io_types=True, op_block_list=OPS), sys.argv[2])
