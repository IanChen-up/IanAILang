from setuptools import setup

APP = ['app.py']
DATA_FILES = []
OPTIONS = {
    'argv_emulation': True,
    'plist': {
        'LSUIElement': True, # Runs strictly as a menu bar app (no Dock icon)
        'CFBundleName': 'MacClipboard',
        'CFBundleDisplayName': 'MacClipboard',
        'CFBundleIdentifier': 'com.custom.macclipboard',
        'CFBundleVersion': '1.0.0',
        'CFBundleShortVersionString': '1.0.0',
    },
    'packages': ['rumps', 'pyperclip'],
}

setup(
    app=APP,
    data_files=DATA_FILES,
    options={'py2app': OPTIONS},
    setup_requires=['py2app'],
)