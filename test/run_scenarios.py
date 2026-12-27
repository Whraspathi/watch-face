"""Run 53 Stations on Zepp's own watch firmware in several situations, take screenshots, and fail on errors
or a black screen. The simulator's clock can only be set at boot, so each scenario is a fresh boot."""
import base64, io, os, pathlib, re, socket, subprocess, sys, time
from PIL import Image, ImageChops

EMU = ['node', '/tmp/devkit/zepp_devkit/emu/emu.mjs']
DIR = pathlib.Path('/tmp/emu')
LOG = DIR / 'serial.log'
FACE = sys.argv[1]
KEY = FACE.replace('-', '_')
problems = []

# name, time of day, steps of 10000, heart rate, battery
SCENARIOS = [
    ('morning', '07:12', 1000, 72, 76),
    ('day', '12:36', 6000, 72, 76),
    ('sunset_rain', '18:12', 5500, 72, 76),
    ('night_rain', '21:18', 4200, 72, 76),
    ('goal_fireworks', '22:48', 12345, 188, 100),
]


def emu(*a, check=True):
    print('>', *a, flush=True)
    subprocess.run(EMU + list(a), cwd='/tmp/p', check=check, timeout=300)


def emit(name, im):
    b = io.BytesIO()
    im.resize((360, 360), Image.LANCZOS).save(b, 'JPEG', quality=70)  # GitHub cuts very long log lines
    print(f'IMG {name} ' + base64.b64encode(b.getvalue()).decode(), flush=True)


def grab():
    """A screenshot straight from QEMU's monitor: several times faster than `emu shot`."""
    ppm = DIR / 'quick.ppm'
    ppm.unlink(missing_ok=True)
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
        s.settimeout(10)
        s.connect(str(DIR / 'monitor.sock'))
        s.sendall(f'screendump {ppm}\n'.encode())
        size, until = -1, time.time() + 5
        while time.time() < until:
            time.sleep(0.05)
            now = ppm.stat().st_size if ppm.exists() else -1
            if now > 0 and now == size:
                break
            size = now
    im = Image.open(ppm)
    w, h = im.size
    raw = im.tobytes()
    # the firmware pads each row to 4 bytes, which QEMU does not know about (see emu.mjs)
    stride = (w * 3 + 3) // 4 * 4
    h = min(h, len(raw) // stride)
    if stride != w * 3:
        im = Image.frombytes('RGB', (w, h), b''.join(raw[r * stride:r * stride + w * 3] for r in range(h)))
    return im.convert('RGB')


def shots(prefix, count, pause=0.15):
    ims = []
    for _ in range(count):  # take them all first, encode afterwards
        ims.append(grab())
        time.sleep(pause)
    for i, im in enumerate(ims):
        emit(f'{prefix}_{i}', im)
    return ims


def lit(im):
    h = im.convert('L').histogram()
    return sum(h[40:]) / sum(h)


def stop():
    emu('stop', check=False)
    for _ in range(50):
        if subprocess.run(['pgrep', '-f', 'qemu-system-arm'], stdout=subprocess.DEVNULL).returncode:
            return
        time.sleep(0.2)
    subprocess.run(['pkill', '-9', '-f', 'qemu-system-arm'])
    time.sleep(1)


def boot(clock):
    stop()
    # a fresh watch every time, so one scenario cannot change the next
    (DIR / 'flash.bin').unlink(missing_ok=True)
    try:
        emu('start', '--time', f'2026-12-27T{clock}:00')
    except subprocess.CalledProcessError:
        # say why: missing libraries, the simulator's own message, and the watch's boot log
        env = 'LD_LIBRARY_PATH=/tmp/emu/qemu/lib DISPLAY=:99'
        subprocess.run(f'{env} ldd /tmp/emu/qemu/qemu-system-arm | grep "not found"; ls -la /tmp/emu /tmp/emu/fw; '
                       f'cd /tmp/emu; {env} timeout 20 qemu/qemu-system-arm -M mps2-an521 -semihosting '
                       '-drive file=flash.bin,bus=0,unit=0,format=raw -kernel fw/main.elf -display gtk '
                       '-serial file:/tmp/emu/serial2.log; tail -c 1500 serial.log; echo; tail -c 1500 serial2.log', shell=True)
        raise


def on_face(im):
    """The app list is an icon and a word on black. This face paints the whole disc."""
    w, h = im.size
    box = im.convert('L').crop((w // 5, h // 5, w * 4 // 5, h * 4 // 5)).histogram()
    return sum(box[12:]) / sum(box) > 0.8


def to_face(name):
    """A fresh watch opens on the app list, where the face runs unseen. Its back button leads to the face."""
    for _ in range(6):
        if on_face(grab()):
            return
        emu('key', 'backspace')
        time.sleep(2.5)
    problems.append(f'{name}: the face never came on screen')


built_once = False


def load(clock, steps, hr, battery):
    """Boot at `clock`, set the values, then install, so the face is built with them and is the active one."""
    global built_once
    boot(clock)
    emu('set', f'walkstep={steps}', 'goal_walkstep=10000', 'calorie=412', 'goal_calorie=600', f'battery={battery}',
        f'heartrate={hr}', 'temp=31')
    emu('install', FACE, *(['--no-build'] if built_once else []))
    built_once = True
    to_face(clock)
    time.sleep(6)  # walking in takes 1.5 s, and new values are read every 5 s


def check_log(name, need_built=True):
    log = LOG.read_bytes().decode('utf8', 'replace')  # QEMU starts a new log at every boot
    lines = [l for l in log.splitlines() if re.search(r'FACELOG|TypeError|ReferenceError|SyntaxError|HardFault|assert', l)]
    print('\n'.join('LOG ' + l[:400] for l in lines[-40:]), flush=True)
    if need_built and 'FACELOG built' not in log:
        problems.append(f'{name}: never reported that it was built')
    if 'FACELOG ERROR' in log:
        problems.append(f'{name}: error in the log')


def rest_and_quick(name):
    emit(f'{KEY}_{name}_rest', grab())
    ims = shots(f'{KEY}_{name}', 5)
    moved = ImageChops.difference(ims[-1], ims[-2]).getbbox()
    print(f'RESULT {name}: on screen {on_face(ims[-1])}, moving area {moved}', flush=True)
    if not on_face(ims[-1]):
        problems.append(f'{name}: the face is not on screen')
    if not moved:
        problems.append(f'{name}: nothing moves')


began = time.time()
for name, clock, steps, hr, battery in SCENARIOS:
    print(f'=== {name} {clock} {steps} steps ({time.time() - began:.0f} s) ===', flush=True)
    try:
        load(clock, steps, hr, battery)
        rest_and_quick(name)
        check_log(name)
    except (subprocess.SubprocessError, OSError) as e:
        problems.append(f'{name}: {e}')
        if not built_once:
            break

# poke the traveller, then sleep and wake: the face must come back
print(f'=== poke and wake ({time.time() - began:.0f} s) ===', flush=True)
try:
    load('12:36', 6000, 72, 76)
    emit(f'{KEY}_poke_before', grab())
    # xdotool directly: `emu tap` only returns after the reaction is over. The window has a 25 px menu bar.
    env = dict(os.environ, DISPLAY=':99')
    subprocess.run(['xdotool', 'mousemove', '215', str(320 + 25), 'mousedown', '1'], env=env, check=True)
    time.sleep(0.15)
    subprocess.run(['xdotool', 'mouseup', '1'], env=env, check=True)
    shots(f'{KEY}_poke', 9, 0.02)
    time.sleep(1.5)
    emit(f'{KEY}_poke_after', grab())
    emu('rest')
    time.sleep(4)
    emit(f'{KEY}_asleep', grab())
    emu('key', 'ret')
    awake = shots(f'{KEY}_awake', 14, 0.05)
    if not on_face(awake[-1]):
        to_face('wake')
    time.sleep(2)
    awake.append(grab())
    emit(f'{KEY}_awake_rest', awake[-1])
    print(f'RESULT wake: on screen {on_face(awake[-1])}', flush=True)
    if not on_face(awake[-1]):
        problems.append(f'{FACE}: black after waking')
    check_log('poke and wake')
except (subprocess.SubprocessError, OSError) as e:
    problems.append(f'poke and wake: {e}')
stop()
print(f'took {time.time() - began:.0f} s')
print('PROBLEMS', problems or 'none')
sys.exit(bool(problems))
