# HiFiNVS homepage preview

The Research entry reuses the existing non-highlighted `paper-row` layout.
Paper title, author order and links were checked against the authors' pages on
2026-12-29. The venue is ICLR 2027, as confirmed by the site owner.

- Reference homepage: https://zhangxin-cg.github.io/
- Project: https://zhangxin-cg.github.io/hifinvs/
- Paper: https://arxiv.org/abs/2612.44226
- Code: https://github.com/zhangxin-cg/HiFiNVS
- Original video: https://zhangxin-cg.github.io/videos/hifinvs.mp4
- Poster: https://zhangxin-cg.github.io/images/hifinvs_preview.jpg

`preview.jpg` is the original poster. `preview-web.mp4` is a lightly compressed
copy of the original silent preview. It retains 704×396 pixels, 30 fps, all
300 frames and the 10-second duration. The file uses H.264/yuv420p and fast-start
MP4 for browser playback.

Encoding: FFmpeg/libx264, `-preset veryslow -crf 22 -pix_fmt yuv420p -an -movflags +faststart`.
Size decreased from 2,665,507 to 2,152,146 bytes (19.3%). Compared with the
original over all 300 frames, mean VMAF is 99.60 and mean SSIM is 0.9848.
Frames at 3 and 8 seconds were also visually compared at their original size.
This is lossy compression with a small perceptual difference, not lossless encoding.
