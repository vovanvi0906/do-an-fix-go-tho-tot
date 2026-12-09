> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Phương pháp training và smoke execution

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Training runner thực hiện detection-task check, pretrained checksum/source, immutable data pins, ontology match, group-disjoint check, new experiment output, resource gate. Main configuration đề xuất100 epochs640,early stopping,seed42,checkpoint,không test selection. Smoke budget bị giới hạn1 epoch<=320,batch<=2,<=36images; không được dùng nhãn SMOKE để chạy full100 epochs qua data gate.

Artifact YOLOv8n local đã so byte với download release chính thức: SHA256 `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36`,6.549.796bytes. Không ghi đè artifact local/classifier. New model chỉ được load từ nguồn đã xác minh hoặc LOCAL_TRAINED manifest.

## Actual execution

YOLOv8n detection fine-tune1 epoch,320,batch2,cpu,2threads,seed42;2train/1val,1 test untouched.4 ảnh được agent nhìn trong contact sheet, không giả lập dataset. Runtime5.88393653s gồm train+validation/plots. Experiment `.detector-data/experiments/ac-smoke-v1/` có best.pt,last.pt,args.yaml,results.csv,results.png,training-record.json; log ở evidence/smoke-training.txt. best.pt6.460.458bytes,sha `3289688b37bdbb12fecdda0ba56077f302b4718368add79402d8a6db8b2d6d20`. last checksum trong record. Không main train, không cloud train.

Resume runner yêu cầu unfinished local experiment,expected checkpoint SHA và data pins không đổi. Notebook hoàn chỉnh ở ai-service/training/detection/train_colab.ipynb, code/config bundle .detector-data/detector-tools.zip; import, resource, safe download, prepare/export, training/resume/evaluate/register/export cells. Data/criteria gates vẫn chặn khi chưa ready; notebook không bỏ qua review và không được báo là đã chạy.
