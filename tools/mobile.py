"""Measure a fresh Chromium touch context against the local game server."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright

tools = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', nargs='?', default='http://localhost:8000/')
parser.add_argument('--tier', choices=['low', 'medium', 'high', 'ultra'], default='medium')
length = parser.add_mutually_exclusive_group()
length.add_argument('--short', action='store_true', help='Profile 12 frames per route after 3 warm-up frames')
length.add_argument('--smoke', action='store_true', help='Check the routes with two samples each')
parser.add_argument('--software', action='store_true', help='Use SwiftShader on machines without a GPU')
args = parser.parse_args()
with sync_playwright() as pw:
    flags = ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] if args.software else []
    browser = pw.chromium.launch(executable_path=which('chromium'), args=flags)
    width, height = (480, 270) if args.smoke else (844, 390)
    warm, frames = (1, 2) if args.smoke else (3, 12) if args.short else (30, 120)
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True,
                            is_mobile=True, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(600000)
    page.add_init_script("""window.TEST=true;
      let benchSeed=7;
      Math.random=()=> (benchSeed=benchSeed*16807%2147483647)/2147483647;
    """)
    page.goto(args.url, wait_until='domcontentloaded')
    page.wait_for_function("document.getElementById('go')?.disabled === false")
    for script in ['scenes.js', 'bench.js', 'mobile.js']:
        page.add_script_tag(path=tools / script)
    result = page.evaluate('options => mobileBench(options)', dict(
        w=width, h=height, tiers=[args.tier], frames=frames, warm=warm))
    result.update(browser='Chromium '+browser.version, emulated=True, smoke=args.smoke, warm=warm)
    browser.close()
    if errors or result.get('error') or len(result['rows']) != 3:
        raise RuntimeError(errors or result.get('error') or 'Incomplete benchmark')
    if any(row['calls'] <= 0 for row in result['rows']):
        raise RuntimeError('No draw calls recorded')
    if args.smoke:
        # Two frames establish that each route works, not a useful FPS estimate.
        result.pop('firstFrameMs')
        for row in result['rows']:
            for key in ('ms', 'fps', 'p50', 'p99', 'cpu50', 'low1', 'heap'):
                row.pop(key)
    print(json.dumps(result, indent=2))
