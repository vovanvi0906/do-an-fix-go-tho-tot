"""Reserve fresh image identities once before inference, across output directories."""
from datetime import datetime, timezone
import fcntl
import json
from pathlib import Path


def claim_holdout(holdout, selection, output, ledger_root):
    root = Path(ledger_root)
    root.mkdir(parents=True, exist_ok=True)
    ledger = root / 'disclosed-images.json'
    with (root / 'disclosure.lock').open('a') as guard:
        fcntl.flock(guard, fcntl.LOCK_EX)
        state = json.loads(ledger.read_text()) if ledger.exists() else {}
        identities = {r['sha256'] for r in holdout['records']}
        if identities.intersection(state):
            raise ValueError('FRESH_IMAGE_ALREADY_RESERVED_OR_DISCLOSED')
        claim = {'holdoutVersion': holdout['version'], 'modelSha256': selection['modelSha256'],
                 'reservedAt': datetime.now(timezone.utc).isoformat(), 'output': str(Path(output).resolve()),
                 'status': 'RESERVED_BEFORE_INFERENCE_NO_AUTOMATIC_RETRY'}
        state.update({identity: claim for identity in identities})
        temporary = root / 'disclosed-images.json.pending'
        temporary.write_text(json.dumps(state, indent=2) + '\n')
        temporary.replace(ledger)
    return claim
