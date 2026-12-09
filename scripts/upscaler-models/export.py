"""Builds the Image Upscaler's ONNX models in public/models/upscaler.

Real-ESRGAN weights: https://github.com/xinntao/Real-ESRGAN/releases (BSD-3-Clause, see LICENSE-Real-ESRGAN.txt).
  v0.2.5.0/realesr-general-x4v3.pth, v0.2.5.0/realesr-general-wdn-x4v3.pth, v0.2.2.4/RealESRGAN_x4plus_anime_6B.pth
RealPLKSR (MIT, see LICENSE-RealPLKSR.txt), saved as realplksr_x4.onnx:
  https://huggingface.co/darktable-org/upscale-realplksr-onnx/resolve/0bb636eeeed5fffd256571c3cc440d9fdf62467e/onnx/model_x4.onnx

Run from the repository root with those four files in WEIGHTS_DIR (default ./weights):
  uv run --with torch --with onnx python scripts/upscaler-models/export.py

realesr-general-x4v3-dni takes a second input, `strength` (0 to 1): the noise cleanup, done as Real-ESRGAN's
`--denoise_strength`, which mixes the weights of the general and the weak-denoise model. Weights are stored as
float16 and cast back to float32 inside the graph, which halves the download; outputs differ from float32 by
under one grey level. RealPLKSR's Softplus nodes are rewritten with operators the WebGPU runtime has, so that
no layer falls back to the processor.
"""
import os
import shutil

import numpy as np
import onnx
import torch
import torch.nn as nn
import torch.nn.functional as F
from onnx import TensorProto, helper, numpy_helper

class SRVGGNetCompact(nn.Module):
    def __init__(self, num_in_ch=3, num_out_ch=3, num_feat=64, num_conv=16, upscale=4):
        super().__init__()
        self.upscale = upscale
        self.body = nn.ModuleList()
        self.body.append(nn.Conv2d(num_in_ch, num_feat, 3, 1, 1))
        self.body.append(nn.PReLU(num_parameters=num_feat))
        for _ in range(num_conv):
            self.body.append(nn.Conv2d(num_feat, num_feat, 3, 1, 1))
            self.body.append(nn.PReLU(num_parameters=num_feat))
        self.body.append(nn.Conv2d(num_feat, num_out_ch * upscale * upscale, 3, 1, 1))
        self.upsampler = nn.PixelShuffle(upscale)

    def forward(self, x):
        out = x
        for layer in self.body:
            out = layer(out)
        out = self.upsampler(out)
        base = F.interpolate(x, scale_factor=self.upscale, mode='nearest')
        return out + base


class ResidualDenseBlock(nn.Module):
    def __init__(self, num_feat=64, num_grow_ch=32):
        super().__init__()
        self.conv1 = nn.Conv2d(num_feat, num_grow_ch, 3, 1, 1)
        self.conv2 = nn.Conv2d(num_feat + num_grow_ch, num_grow_ch, 3, 1, 1)
        self.conv3 = nn.Conv2d(num_feat + 2 * num_grow_ch, num_grow_ch, 3, 1, 1)
        self.conv4 = nn.Conv2d(num_feat + 3 * num_grow_ch, num_grow_ch, 3, 1, 1)
        self.conv5 = nn.Conv2d(num_feat + 4 * num_grow_ch, num_feat, 3, 1, 1)
        self.lrelu = nn.LeakyReLU(negative_slope=0.2, inplace=True)

    def forward(self, x):
        x1 = self.lrelu(self.conv1(x))
        x2 = self.lrelu(self.conv2(torch.cat((x, x1), 1)))
        x3 = self.lrelu(self.conv3(torch.cat((x, x1, x2), 1)))
        x4 = self.lrelu(self.conv4(torch.cat((x, x1, x2, x3), 1)))
        x5 = self.conv5(torch.cat((x, x1, x2, x3, x4), 1))
        return x5 * 0.2 + x


class RRDB(nn.Module):
    def __init__(self, num_feat, num_grow_ch=32):
        super().__init__()
        self.rdb1 = ResidualDenseBlock(num_feat, num_grow_ch)
        self.rdb2 = ResidualDenseBlock(num_feat, num_grow_ch)
        self.rdb3 = ResidualDenseBlock(num_feat, num_grow_ch)

    def forward(self, x):
        out = self.rdb1(x)
        out = self.rdb2(out)
        out = self.rdb3(out)
        return out * 0.2 + x


def pixel_unshuffle(x, scale):
    b, c, hh, hw = x.size()
    h = hh // scale
    w = hw // scale
    x_view = x.view(b, c, h, scale, w, scale)
    return x_view.permute(0, 1, 3, 5, 2, 4).reshape(b, c * scale * scale, h, w)


class RRDBNet(nn.Module):
    def __init__(self, num_in_ch=3, num_out_ch=3, scale=4, num_feat=64, num_block=23, num_grow_ch=32):
        super().__init__()
        self.scale = scale
        if scale == 2:
            num_in_ch = num_in_ch * 4
        elif scale == 1:
            num_in_ch = num_in_ch * 16
        self.conv_first = nn.Conv2d(num_in_ch, num_feat, 3, 1, 1)
        self.body = nn.Sequential(*[RRDB(num_feat, num_grow_ch) for _ in range(num_block)])
        self.conv_body = nn.Conv2d(num_feat, num_feat, 3, 1, 1)
        self.conv_up1 = nn.Conv2d(num_feat, num_feat, 3, 1, 1)
        self.conv_up2 = nn.Conv2d(num_feat, num_feat, 3, 1, 1)
        self.conv_hr = nn.Conv2d(num_feat, num_feat, 3, 1, 1)
        self.conv_last = nn.Conv2d(num_feat, num_out_ch, 3, 1, 1)
        self.lrelu = nn.LeakyReLU(negative_slope=0.2, inplace=True)

    def forward(self, x):
        if self.scale == 2:
            feat = pixel_unshuffle(x, scale=2)
        elif self.scale == 1:
            feat = pixel_unshuffle(x, scale=4)
        else:
            feat = x
        feat = self.conv_first(feat)
        body_feat = self.conv_body(self.body(feat))
        feat = feat + body_feat
        feat = self.lrelu(self.conv_up1(F.interpolate(feat, scale_factor=2, mode='nearest')))
        feat = self.lrelu(self.conv_up2(F.interpolate(feat, scale_factor=2, mode='nearest')))
        return self.conv_last(self.lrelu(self.conv_hr(feat)))


def load(path, net):
    state = torch.load(path, map_location='cpu', weights_only=True)
    net.load_state_dict(state.get('params_ema', state.get('params', state)), strict=True)
    return net.eval()


class DenoiseMix(nn.Module):
    """realesr-general-x4v3 whose weights are strength * general + (1 - strength) * weak-denoise."""

    def __init__(self, general, weak):
        super().__init__()
        self.a = nn.ParameterList(list(general.parameters()))
        self.b = nn.ParameterList(list(weak.parameters()))
        self.kinds = [type(m).__name__ for m in general.body]
        self.upscale = general.upscale

    def forward(self, x, strength):
        mix = lambda i: strength * self.a[i] + (1 - strength) * self.b[i]
        out, i = x, 0
        for kind in self.kinds:
            if kind == 'Conv2d':
                out = F.conv2d(out, mix(i), mix(i + 1), padding=1)
                i += 2
            else:
                # Written out because the WebGPU runtime has no PRelu kernel and would run it on the CPU.
                slope = mix(i).view(1, -1, 1, 1)
                out = F.relu(out) - slope * F.relu(-out)
                i += 1
        out = F.pixel_shuffle(out, self.upscale)
        return out + F.interpolate(x, scale_factor=self.upscale, mode='nearest')


def store_half(path):
    model = onnx.load(path)
    graph = model.graph
    casts = []
    for init in list(graph.initializer):
        if init.data_type != TensorProto.FLOAT or np.prod(init.dims) < 16:
            continue
        half = numpy_helper.from_array(numpy_helper.to_array(init).astype(np.float16), init.name + '_fp16')
        graph.initializer.remove(init)
        graph.initializer.append(half)
        casts.append(helper.make_node('Cast', [half.name], [init.name], to=TensorProto.FLOAT))
    for index, cast in enumerate(casts):
        graph.node.insert(index, cast)
    onnx.checker.check_model(model)
    onnx.save(model, path)


def expand_softplus(path):
    """softplus(x) = relu(x) + log(1 + exp(-|x|)), which stays exact and finite for any x."""
    model = onnx.load(path)
    one = numpy_helper.from_array(np.array(1, np.float32), 'softplus_one')
    model.graph.initializer.append(one)
    nodes = []
    for node in model.graph.node:
        if node.op_type != 'Softplus':
            nodes.append(node)
            continue
        x, y = node.input[0], node.output[0]
        name = lambda step: f'{node.name or y}/{step}'
        nodes += [
            helper.make_node('Relu', [x], [name('relu')]),
            helper.make_node('Abs', [x], [name('abs')]),
            helper.make_node('Neg', [name('abs')], [name('neg')]),
            helper.make_node('Exp', [name('neg')], [name('exp')]),
            helper.make_node('Add', [name('exp'), one.name], [name('add')]),
            helper.make_node('Log', [name('add')], [name('log')]),
            helper.make_node('Add', [name('relu'), name('log')], [y]),
        ]
    del model.graph.node[:]
    model.graph.node.extend(nodes)
    onnx.checker.check_model(model)
    onnx.save(model, path)


def export(net, path, inputs, names):
    dynamic = {'input': {2: 'height', 3: 'width'}, 'output': {2: 'height4', 3: 'width4'}}
    torch.onnx.export(net, inputs, path, input_names=names, output_names=['output'], dynamic_axes=dynamic,
                      opset_version=17, dynamo=False)
    store_half(path)
    print(path, os.path.getsize(path))


def main():
    weights = os.environ.get('WEIGHTS_DIR', 'weights')
    out = 'public/models/upscaler'
    sample = torch.rand(1, 3, 64, 64)
    with torch.no_grad():
        general = load(f'{weights}/realesr-general-x4v3.pth', SRVGGNetCompact(num_conv=32))
        weak = load(f'{weights}/realesr-general-wdn-x4v3.pth', SRVGGNetCompact(num_conv=32))
        export(DenoiseMix(general, weak).eval(), f'{out}/realesr-general-x4v3-dni.fp16.onnx',
               (sample, torch.tensor([0.3])), ['input', 'strength'])
        anime = load(f'{weights}/RealESRGAN_x4plus_anime_6B.pth', RRDBNet(num_block=6))
        export(anime, f'{out}/realesrgan-x4plus-anime-6b.fp16.onnx', (sample,), ['input'])
    faithful = f'{out}/realplksr-x4.fp16.onnx'
    shutil.copyfile(f'{weights}/realplksr_x4.onnx', faithful)
    expand_softplus(faithful)
    store_half(faithful)
    print(faithful, os.path.getsize(faithful))


if __name__ == '__main__':
    main()
