# Versioned CLIP reference embedding index

Version `58fb1496efb7be129cf8085a58694e50cede0f99b353dbc5460c7d95de61c78c`; location `.detector-data/catalog-visual-knowledge-base/indexes/58fb1496efb7be129cf8085a58694e50cede0f99b353dbc5460c7d95de61c78c`. 129 reference vectors, 13 target UUIDs, 27 observed subtype IDs. FP32 matrix 264192 bytes (~258.0 KiB), 512 dimensions. NumPy đủ cho quy mô này; không thêm vector database.

Encoder `openai/clip-vit-base-patch32`, local revision `3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268`; config SHA `b575ef3c36f2a057fa19e221650105052d61cc9c1a972ec15019c6261ec98770`. RGB crop → CLIPProcessor center crop 224 → normalized CLIP image feature. Không fine-tune model. CPU 2 torch threads. Index chỉ chứa approved reference, không chứa calibration/test.

`reference_index.py` lưu immutable `vectors.npy` và `metadata.json` theo version hash của encoder identity, ontology hash, catalog version và reference provenance/target/subtype/cache keys. Row metadata giữ UUID, subtype, ảnh nguồn, license, attribution và crop. `evidence/index-current.json` chỉ là pointer **nghiên cứu**, không được service/app đọc.

Cache key = crop pixel SHA + encoder revision/config/preprocessing. Ảnh không đổi tái dùng vector. Hai lần build đã thực hiện: lần hai cache hits 129/129, misses 0; version và vectors SHA không đổi ([builds](evidence/index-builds.json)). Query inference chỉ encode ảnh mới; không encode lại reference.

So sánh các aggregation:

- Nearest reference: max cosine của các exemplar thuộc target.
- Class prototype: normalize mean reference vectors của target, rồi cosine.
- Top-k aggregation: mean của 3 reference similarities lớn nhất, hoặc toàn bộ nếu có ít hơn 3.
- Subtype prototype: normalize mean từng subtype, max similarity giữa các subtype của target.
- Text/image fusion: hai score families được chuẩn hóa bằng mean/std **fit trên calibration**, reference không có ở target nào thì image z-score=0; alpha chọn từ [0,.25,.5,.75,1] trên calibration, không lấy confidence từ test. Alpha được chọn = 0.5. Đây không phải raw cosine cộng tùy tiện hay confidence xác suất.

Score C/D chỉ có 13 target có reference; score A/B/E có 66 target. Không gán lợi ích do giảm vocabulary cho retrieval algorithm. Candidate target thiếu ref có `-inf` trong C/D, vẫn được tính miss nếu có positive. E có image evidence cho subset và text cho toàn bộ 66; phần chưa có reference cần control set riêng trước mở rộng.

Update: thêm approved reference có license và subtype đúng, tạo một manifest/ontology version mới, kiểm tra duplicate và rebuild; vectors cũ lấy cache, ảnh mới mới encode. Không sửa index cũ tại chỗ. Khi target bị deactivate, build lại từ snapshot active và bỏ UUID đó. `verify_index_update.py` đã kiểm tra 128→129 vectors và 12→13 target UUIDs, cùng version restored của index chính. Đây chỉ là structural round-trip dùng reference self-match, **không phải independent accuracy** và không xuất hiện trong metric test.

Ảnh mới đã tập trung vào đối tượng không cần vẽ box: `reference_records.prepare_focused_reference(..., box=None)` dùng toàn bộ kích thước ảnh từ header làm vùng encode. Hàm kiểm tra UUID/subtype/provenance và trả `PENDING_VISUAL_AND_RIGHTS_REVIEW`, không tự phê duyệt ảnh hay đổi index. Validator đã kiểm tra đường nhập full-image này bằng một reference hiện có, không thêm vào benchmark.

Lệnh kiểm tra index hiện hữu:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-visual-knowledge-base/verify_index_update.py
```

Build reference cache được phép lặp; frozen comparison không cho chạy test lại trong cùng run. Thêm target/ảnh cần run version khác và test chưa công bố.
