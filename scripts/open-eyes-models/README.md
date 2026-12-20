# Eye-opening models (LivePortrait)

These scripts build the ONNX files Fix Closed Eyes uses when there is no second shot. LivePortrait's code and weights are MIT; see `public/models/fix-closed-eyes/LICENSE-LivePortrait.txt`.

The sources are the FasterLivePortrait exports in [warmshao/FasterLivePortrait](https://huggingface.co/warmshao/FasterLivePortrait) at revision `eb937f4bec7186598df2d1f68e1ddbb488ae1de5`, folder `liveportrait_onnx/`. Use `warping_spade.onnx`, not `warping_spade-fix.onnx`, which needs a TensorRT plugin. Leave out the InsightFace models in that repository: they are for non-commercial use only.

```sh
uv run -p 3.12 --with onnx --with onnxruntime --with onnxconverter-common python scripts/open-eyes-models/gridsample_4d.py warping_spade.onnx warper-4d.onnx
uv run -p 3.12 --with onnx --with onnxconverter-common python scripts/open-eyes-models/mixed.py warper-4d.onnx warping-spade-4d-mixed.onnx
uv run -p 3.12 --with onnx --with onnxconverter-common python scripts/open-eyes-models/half.py motion_extractor.onnx motion-extractor-fp16.onnx
```

`appearance_feature_extractor.onnx`, `stitching.onnx` and `stitching_eye.onnx` are used unchanged.

- `gridsample_4d.py`: onnxruntime-web's WebGPU GridSample takes 4D input only. Each 5D GridSample becomes two 4D ones on a volume whose depth is folded into its rows, with a zero row between slices, blended by the depth fraction. The largest difference from the original on onnxruntime CPU is 2.5e-4.
- `mixed.py`: 16-bit weights. The grid maths, the keypoint heatmaps, InstanceNormalization, Softmax, Exp, Pow, ReduceSum, GridSample and Resize stay 32-bit. Its output is within 55 dB PSNR of the 32-bit original on onnxruntime-web 1.31.1 WebGPU.
- `half.py`: 16-bit weights for the motion model, with normalisation and the other sensitive ops at 32-bit.

LivePortrait's 203-point `landmark.onnx` is not used either. The eye ratio the eye model takes comes from MediaPipe's points, fitted to the 203-point model's ratio on 84 eyes (`sourceEyeRatio` in `src/features/fix-closed-eyes/lib/open-eyes/crop.ts`).
