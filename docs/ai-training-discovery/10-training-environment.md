# Training environment

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Hardware — VERIFIED_RUNTIME

Ubuntu26.04.1LTS, Linux7.0.0-44-generic x86_64;Intel13thGen i5-13420H;lscpu8cores/socket1socket12logicalCPU (hybrid architecture,không suy16threads). IntelUHD RaptorLake-P; nvidia-smi/nvcc/conda không trên PATH. GPU driver version/dedicated VRAM UNKNOWN;shared iGPU memory không dedicated NVIDIA VRAM.

| Resource | Observed |
|---|---|
| MemTotal | 15379100 kB |
| MemAvailable | 4445520 kB |
| SwapTotal | 4194300 kB |
| SwapFree | 4193908 kB |
| Project disk | /dev/nvme0n1p5 mounted /;113G total91G used16G avail85% |
| Python AI .venv | 3.14.4 |
| pip .venv | 26.2.2 |
| Docker | 29.1.3 |
| Torch CUDA build | 13.0 |
| CUDA availability | False |
| XPU availability | False |

| AI package installed | Version |
|---|---|
| torch | 2.14.1 |
| torchvision | 0.29.1 |
| ultralytics | 8.4.188 |
| transformers | 5.20.2 |
| opencv-python-headless | 5.0.0.93 |
| opencv-python | 5.0.0.93 |
| Pillow | 13.0.0 |
| onnxruntime | UNKNOWN |
| roboflow | UNKNOWN |
| fastapi | 0.162.0 |
| pip | 26.2.2 |
| httpx | 0.28.1 |

## Training suitability — INFERRED

PyTorch usable training device CPU trong hiện trạng. CUDA build13.0 không đồng nghĩa có CUDA device. Intel iGPU không được torch.XPU nhận;OpenVINO face inference không YOLO GPU training. Chưa benchmark CPU hoặc cloud. Có thể thử nhỏ sau giải phóng RAM và clean data,nhưng~4GiBavailable và16GiBdisk gây nguy cơ OOM/cache/export/checkpoint hết chỗ. Không khẳng định số ảnh tối đa hay duration. PROPOSED cân nhắc Colab/Kaggle GPU tùy model/dataset;không mặc định bắt buộc cloud,account/quota UNKNOWN. Không cài mới/train thử. Raw lscpu/meminfo/df/package evidence trong environment-report.json;free resources là snapshot biến động.
