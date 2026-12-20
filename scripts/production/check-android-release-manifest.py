#!/usr/bin/env python3
"""Read an existing Android XML manifest; never prebuild, sign, or install an app.

Pass the actual merged release manifest after an authorized native build for artifact
validation. A source overlay check alone does not certify the built APK or networking.
"""
import argparse
from pathlib import Path
import sys
import xml.etree.ElementTree as ET


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    args = parser.parse_args()
    try:
        root = ET.parse(args.manifest).getroot()
        apps = root.findall('application')
        if len(apps) != 1 or apps[0].get(
                '{http://schemas.android.com/apk/res/android}usesCleartextTraffic') != 'false':
            raise ValueError('Expected exactly one application with usesCleartextTraffic=false')
    except (OSError, ET.ParseError, ValueError) as exc:
        print('FAIL: release manifest unavailable, invalid, or permits cleartext: ' + str(exc), file=sys.stderr)
        return 1
    print('PASS: supplied manifest application explicitly disables cleartext. Verify the built artifact separately.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
