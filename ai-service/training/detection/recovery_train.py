"""Execute pinned, bounded CPU main training using the reviewed Sink subset."""
import json
from pathlib import Path
from .records import write_json
from .train_run import train


def main():
    docs=Path('docs/ai-object-detection-implementation/recovery')
    read=lambda name:json.loads((docs/name).read_text())
    config={'purpose':'TRAINING','epochs':30,'imageSize':640,'batch':2,'device':'cpu','cpuThreads':2,
            'seed':42,'patience':8,'selectionSplit':'val','experimentRoot':str(Path('.detector-data/experiments').resolve()),
            'pretrainedPath':str(Path('ai-service/weights/yolov8n.pt').resolve()),
            'pretrainedSha256':'f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36',
            'pretrainedSourceVerified':True}
    write_json(docs/'sink-training-config.json',config)
    result=train(read('sink-dataset-manifest.json'),read('sink-quality.json'),
                 Path('.detector-data/recovery/sink-yolo-v1'),read('sink-ontology.json'),config,
                 Path('.detector-data/experiments/sink-main-v1'))
    write_json(docs/'sink-training-result.json',result)


if __name__=='__main__':
    main()
