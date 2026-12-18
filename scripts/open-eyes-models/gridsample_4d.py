"""Replaces each 5D GridSample in LivePortrait's warping_spade.onnx with two 4D GridSamples on a
depth-folded volume, for onnxruntime-web WebGPU. Usage: gridsample_4d.py in.onnx out.onnx"""
import sys, numpy as np, onnx
from onnx import helper as h, numpy_helper as nh, shape_inference

m = onnx.load(sys.argv[1])
inf = shape_inference.infer_shapes(m)
shape = {v.name: [d.dim_value for d in v.type.tensor_type.shape.dim]
         for v in list(inf.graph.value_info) + list(inf.graph.input)}
g = m.graph
uid = [0]
def c(val, dtype=np.float32):
    uid[0] += 1; name = f"gs4_c{uid[0]}"
    g.initializer.append(nh.from_array(np.array(val, dtype=dtype), name)); return name
def node(op, ins, **attrs):
    uid[0] += 1; out = f"gs4_t{uid[0]}"
    new.append(h.make_node(op, ins, [out], name=f"gs4_n{uid[0]}", **attrs)); return out

nodes = list(g.node); g.ClearField("node")
for n in nodes:
    if n.op_type != "GridSample":
        g.node.append(n); continue
    X, G = n.input; Y = n.output[0]
    N, C, D, H, W = shape[X]; _, Do, Ho, Wo, _ = shape[G]
    new = []
    Xp = node("Pad", [X, c([0,0,0,1,0, 0,0,0,1,0], np.int64)])
    Xf = node("Reshape", [Xp, c([N, C, D*(H+2), W], np.int64)])
    ax = c([-1], np.int64)
    gx = node("Slice", [G, c([0], np.int64), c([1], np.int64), ax])
    gy = node("Slice", [G, c([1], np.int64), c([2], np.int64), ax])
    gz = node("Slice", [G, c([2], np.int64), c([3], np.int64), ax])
    iz = node("Add", [node("Mul", [gz, c(D/2)]), c((D-1)/2)])
    z0 = node("Floor", [iz]); fz = node("Sub", [iz, z0]); z1 = node("Add", [z0, c(1.0)])
    iyc = node("Add", [node("Clip", [node("Add", [node("Mul", [gy, c(H/2)]), c((H-1)/2)]), c(-1.0), c(float(H))]), c(1.0)])
    parts = []
    for z, wz in ((z0, node("Sub", [c(1.0), fz])), (z1, fz)):
        ok = node("Cast", [node("And", [node("GreaterOrEqual", [z, c(0.0)]), node("LessOrEqual", [z, c(D-1.0)])])], to=onnx.TensorProto.FLOAT)
        zc = node("Clip", [z, c(0.0), c(D-1.0)])
        iy = node("Add", [iyc, node("Mul", [zc, c(H+2.0)])])
        rows = D*(H+2)
        gyn = node("Add", [node("Mul", [iy, c(2.0/rows)]), c(1.0/rows - 1.0)])
        g2 = node("Reshape", [node("Concat", [gx, gyn], axis=-1), c([N, Do*Ho, Wo, 2], np.int64)])
        y = node("GridSample", [Xf, g2], mode="bilinear", padding_mode="zeros", align_corners=0)
        y = node("Reshape", [y, c([N, C, Do, Ho, Wo], np.int64)])
        w = node("Reshape", [node("Mul", [wz, ok]), c([N, 1, Do, Ho, Wo], np.int64)])
        parts.append(node("Mul", [y, w]))
    new.append(h.make_node("Add", parts, [Y], name=n.name + "_4d"))
    g.node.extend(new)
    print("replaced", n.name, shape[X], shape[G])
del m.graph.value_info[:]
onnx.checker.check_model(m)
onnx.save(m, sys.argv[2])
