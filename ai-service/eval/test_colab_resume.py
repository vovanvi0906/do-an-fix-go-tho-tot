"""Mocked control-flow checks; these do not claim GPU execution."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'training/detection'))
import colab_training as training


class ColabResumeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.package = self.root / 'package'
        self.package.mkdir()
        (self.package / 'stage2-best.pt').write_bytes(b'checkpoint-fixture')
        (self.package / 'gpu-config.json').write_text(json.dumps({'epochs': 45}))
        (self.package / 'provenance.json').write_text(json.dumps({
            'initialSha256': training.digest(self.package / 'stage2-best.pt')}))
        self.run = self.root / 'persistent'
        self.model = Mock()
        for target, value in [('torch.cuda.is_available', True),
                              ('torch.cuda.get_device_name', 'mock-GPU')]:
            patcher = patch.object(training.torch.cuda, target.rsplit('.', 1)[1], return_value=value)
            patcher.start()
            self.addCleanup(patcher.stop)
        patcher = patch.object(training, 'verify_model', return_value=self.model)
        patcher.start()
        self.addCleanup(patcher.stop)
        patcher = patch.object(training, 'persist_run')
        patcher.start()
        self.addCleanup(patcher.stop)

    def invoke(self):
        return training.run_training(self.package, self.root / 'data.yaml',
                                     self.root / 'run', self.run, ['sink'])

    def checkpoint(self, state):
        (self.run / 'weights').mkdir(parents=True)
        training.torch.save(state, self.run / 'weights/last.pt')
        (self.run / 'checkpoint-state.json').write_text(json.dumps({
            'lastSha256': training.digest(self.run / 'weights/last.pt')}))

    def test_warm_start_is_new_optimizer_not_resume(self):
        self.invoke()
        self.assertNotIn('resume', self.model.train.call_args.kwargs)
        self.assertEqual(self.model.train.call_args.kwargs['epochs'], 45)

    def test_interrupted_checkpoint_uses_true_resume(self):
        self.checkpoint({'epoch': 3, 'optimizer': {'state': {}}, 'train_args': {'epochs': 45}})
        (self.run / 'results.csv').write_text('epoch\n1\n2\n3\n4\n')
        self.invoke()
        self.assertTrue(self.model.train.call_args.kwargs['resume'])
        restored = Path(self.model.train.call_args.kwargs['save_dir']) / 'results.csv'
        self.assertEqual(restored.read_text(), 'epoch\n1\n2\n3\n4\n')

    def test_finished_run_does_not_train_again(self):
        self.checkpoint({'epoch': -1, 'optimizer': None})
        self.invoke()
        self.model.train.assert_not_called()

    def test_unfinished_run_requires_optimizer(self):
        self.checkpoint({'epoch': 3, 'optimizer': None, 'train_args': {'epochs': 45}})
        with self.assertRaisesRegex(ValueError, 'MISSING_OPTIMIZER'):
            self.invoke()

    def test_cpu_is_rejected(self):
        with patch.object(training.torch.cuda, 'is_available', return_value=False):
            with self.assertRaisesRegex(RuntimeError, 'CUDA_GPU_REQUIRED'):
                self.invoke()
        self.model.train.assert_not_called()

    def test_modified_resume_checkpoint_is_rejected(self):
        self.checkpoint({'epoch': 3, 'optimizer': {}, 'train_args': {'epochs': 45}})
        (self.run / 'weights/last.pt').write_bytes(b'tampered')
        with self.assertRaisesRegex(ValueError, 'RESUME_CHECKPOINT_CHANGED'):
            self.invoke()


if __name__ == '__main__':
    unittest.main()
