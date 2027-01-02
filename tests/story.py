"""Run with Python, Playwright and Chromium against a locally served game."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    wanted = argv[2:]  # names after the address run only those
    for scenario in wanted or ['cinder', 'cinder-jobs', 'briefings', 'sounds', 'dread', 'side-jobs', 'act-two', 'deep', 'rift', 'market', 'squid', 'graveyard', 'kraken', 'monsters', 'sun', 'weapons', 'towns', 'rooms', 'solid', 'news', 'swim', 'phone']:
        page = browser.new_page(**(playwright.devices['iPhone 14 landscape'] if scenario == 'phone' else {}))
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda reply: scenario != 'sounds' and '/voices/' in reply.url and reply.status >= 400 and errors.append('No recording: ' + reply.url))
        page.add_init_script('window.TEST = true')
        page.goto(argv[1] if len(argv) > 1 else 'http://localhost:8000/')
        page.wait_for_function("document.getElementById('go').disabled === false", timeout=120000)
        page.evaluate('begin()') if scenario == 'phone' else page.keyboard.press('Enter')
        print(scenario, page.evaluate((root / (scenario + '.js')).read_text()))
        assert not errors, errors
        page.close()
    browser.close()
