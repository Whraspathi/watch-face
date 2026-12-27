"""Run each face on Zepp's own watch firmware, take screenshots, and fail on errors or a black screen."""
import base64, io, pathlib, re, subprocess, sys, time
from PIL import Image, ImageChops

EMU = ['node', '/tmp/devkit/zepp_devkit/emu/emu.mjs']
LOG = pathlib.Path('/tmp/emu/serial.log')
problems = []

def emu(*a, check=True):
    print('>', *a, flush=True)
    subprocess.run(EMU + list(a), cwd='/tmp/p', check=check, timeout=300)

def shot(name):
    p = f'/tmp/{name}.png'
    subprocess.run(EMU + ['shot', p], cwd='/tmp/p', check=True, stdout=subprocess.DEVNULL, timeout=60)
    im = Image.open(p).convert('RGB')
    b = io.BytesIO()
    im.resize((360, 360), Image.LANCZOS).save(b, 'JPEG', quality=70)  # GitHub cuts very long log lines
    print(f'IMG {name} ' + base64.b64encode(b.getvalue()).decode(), flush=True)
    return im

def lit(im):
    h = im.convert('L').histogram()
    return sum(h[40:]) / sum(h)

try:
    emu('start', '--time', '2026-12-27T20:24:00')
except subprocess.CalledProcessError:
    # say why: missing libraries, the simulator's own message, and the watch's boot log
    env = 'LD_LIBRARY_PATH=/tmp/emu/qemu/lib DISPLAY=:99'
    subprocess.run(f'{env} ldd /tmp/emu/qemu/qemu-system-arm | grep "not found"; ls -la /tmp/emu /tmp/emu/fw; '
                   f'cd /tmp/emu; {env} timeout 20 qemu/qemu-system-arm -M mps2-an521 -semihosting '
                   '-drive file=flash.bin,bus=0,unit=0,format=raw -kernel fw/main.elf -display gtk '
                   '-serial file:/tmp/emu/serial2.log; tail -c 1500 serial.log; echo; tail -c 1500 serial2.log', shell=True)
    raise
emu('set', 'walkstep=7842', 'goal_walkstep=10000', 'calorie=412', 'goal_calorie=600', 'battery=76', 'heartrate=72', 'temp=31')
shot('boot')
for face in sys.argv[1:]:
    at = LOG.stat().st_size
    emu('install', face)
    key = face.replace('-', '_')
    ims = []
    for i in range(10):
        ims.append(shot(f'{key}_{i}'))
        time.sleep(0.4)
    if lit(ims[-1]) < 0.1:
        emu('key', 'backspace')
        time.sleep(3)
        ims += [shot(f'{key}_10'), shot(f'{key}_11')]
    log = LOG.read_bytes()[at:].decode('utf8', 'replace')
    lines = [l for l in log.splitlines() if re.search(r'FACELOG|TypeError|ReferenceError|SyntaxError|HardFault|assert', l)]
    print('\n'.join('LOG ' + l[:400] for l in lines[-40:]))
    moved = ImageChops.difference(ims[-1], ims[-2]).getbbox()
    print(f'RESULT {face}: lit {lit(ims[-1]):.0%}, moving area {moved}', flush=True)
    if lit(ims[-1]) < 0.1:
        problems.append(f'{face}: screen is black')
    if 'FACELOG built' not in log:
        problems.append(f'{face}: never reported that it was built')
    if 'FACELOG ERROR' in log:
        problems.append(f'{face}: error in the log')
# poke the middle of the screen, near the top
subprocess.Popen(EMU + ['tap', '233', '95'], cwd='/tmp/p')
time.sleep(0.5)
for i in range(6):
    shot(f'poke_{i}')
# asleep, then awake: the face must come back
emu('rest')
time.sleep(4)
shot('asleep')
emu('key', 'ret')
awake = [shot(f'awake_{i}') for i in range(10)]
print(f'RESULT wake: lit {lit(awake[-1]):.0%}', flush=True)
if lit(awake[-1]) < 0.1:
    problems.append(f'{sys.argv[-1]}: black after waking')
emu('stop', check=False)
print('PROBLEMS', problems or 'none')
sys.exit(bool(problems))
