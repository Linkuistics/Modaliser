import { run } from './drive.mjs';
run('file', 'exec', 'killall Modaliser', '--timeout', '5');
run('file', 'upload', '/tmp/modaliser-k145-final/Modaliser', '/Applications/Modaliser.app/Contents/MacOS/Modaliser');
run('file', 'exec', 'chmod +x /Applications/Modaliser.app/Contents/MacOS/Modaliser && codesign --force --deep --sign - /Applications/Modaliser.app && open /Applications/Modaliser.app', '--timeout', '10');
