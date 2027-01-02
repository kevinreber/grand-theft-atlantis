"""Run with Python, Playwright and Chromium against a locally served game."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=which('chromium'), args=['--enable-unsafe-swiftshader'])
    for scenario in ['cinder', 'cinder-jobs', 'briefings', 'side-jobs', 'act-two', 'deep', 'rift', 'market', 'squid', 'graveyard', 'kraken', 'monsters', 'sun', 'weapons', 'towns', 'rooms', 'solid', 'news', 'swim', 'wear', 'phone']:
        page = browser.new_page(**(playwright.devices['iPhone 14 landscape'] if scenario == 'phone' else {}))
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script('window.TEST = true')
        page.goto(argv[1] if len(argv) > 1 else 'http://localhost:8000/')
        page.wait_for_function("document.getElementById('go').disabled === false", timeout=120000)
        page.evaluate('begin()') if scenario == 'phone' else page.keyboard.press('Enter')
        print(scenario, page.evaluate((root / (scenario + '.js')).read_text()))
        assert not errors, errors
        page.close()
    browser.close()
