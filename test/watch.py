"""Run watch faces on Zepp's own firmware through a day, and fail on errors, a missing face or a frozen one.

  bash test/setup.sh                                 once: install the simulator
  python3 test/watch.py ../watch-face/stations-53    test a face folder, from any checkout
  python3 test/watch.py stations-53 --only day,poke  just some scenes, while working on it
  python3 test/watch.py --changed                    every face here that differs from origin/main (GitHub runs this)

The face is installed once and that watch is saved. Every scene then boots a copy of it at its own time (the
clock can only be set at boot), two at a time. Look at the sheets in --out: a pass only means it ran and moved.
"""
import argparse, base64, io, os, pathlib, queue, re, shutil, socket, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent
EMU = pathlib.Path('/tmp/emu')  # where setup.sh put the simulator

# name: time of day, steps of 10000, heart rate, battery
SCENES = {
    'morning': ('07:12', 1000, 72, 76),
    'day': ('12:36', 6000, 72, 76),
    'evening': ('18:12', 5500, 72, 76),
    'night': ('21:18', 4200, 72, 76),
    'goal': ('22:48', 12345, 188, 100),
    'poke': ('12:36', 6000, 72, 76),
    'newyear': ('2026-12-31T23:59', 9, 64, 9),  # the date has to change while the face is on
}
POKE = {'wide-awake': (233, 95), 'arcade': (233, 160), 'arcade-ocean': (233, 160), 'arcade-twilight': (233, 160)}  # where to tap; otherwise (215, 320)
WAKE_SHOTS, REST_SHOTS, POKE_SHOTS = 6, 4, 8


def disc_part(im, x0, y0, x1, y1):
    w, h = im.size
    return im.convert('L').crop((int(w * x0), int(h * y0), int(w * x1), int(h * y1)))


def state(im):
    """'dark', 'list' (the app list: a grey icon at the left, black above and below) or 'face'."""
    if disc_part(im, .15, .15, .85, .85).getextrema()[1] < 40:
        return 'dark'
    icon = disc_part(im, .10, .44, .24, .56).resize((1, 1), Image.BOX).getpixel((0, 0))
    around = max(disc_part(im, .3, .1, .7, .3).getextrema()[1], disc_part(im, .3, .7, .7, .9).getextrema()[1])
    return 'list' if icon > 100 and around < 30 else 'face'


class Watch:
    """One simulated watch with its own files, port and display."""

    def __init__(self, slot):
        self.dir, self.port, self.display = pathlib.Path(f'/tmp/watch{slot}'), 7833 + slot, f':{90 + slot}'
        shutil.rmtree(self.dir, ignore_errors=True)
        self.dir.mkdir()
        for part in ('fw', 'qemu'):
            (self.dir / part).symlink_to(EMU / part)
        self.env = dict(os.environ, DISPLAY=self.display, ZEPP_EMU_DIR=str(self.dir), ZEPP_EMU_PORT=str(self.port),
                        ZEPP_EMU_MODEL='Active 2', ZEPP_DEVICE_SOURCE='10092800')
        self.x = subprocess.Popen(['Xvfb', self.display, '-screen', '0', '800x700x24'],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.qemu = None

    def boot(self, clock, flash):
        self.off()
        shutil.copyfile(flash, self.dir / 'flash.bin')
        for _ in range(100):
            if pathlib.Path(f'/tmp/.X11-unix/X{self.display[1:]}').exists():
                break
            time.sleep(.1)
        self.qemu = subprocess.Popen([
            str(self.dir / 'qemu/qemu-system-arm'), '-M', 'mps2-an521', '-semihosting',
            '-drive', f'file={self.dir}/flash.bin,bus=0,unit=0,format=raw', '-kernel', str(self.dir / 'fw/main.elf'),
            '-nic', f'user,id=usernet,hostfwd=tcp::{self.port}-:7833,model=lan9118',
            '-display', 'gtk,show-cursor=on', '-monitor', f'unix:{self.dir}/monitor.sock,server,nowait',
            '-serial', f'file:{self.dir}/serial.log', '-rtc', f'base={clock if "T" in clock else "2026-12-27T" + clock}:00'],
            env=dict(self.env, LD_LIBRARY_PATH=str(self.dir / 'qemu/lib')),
            stdout=subprocess.DEVNULL, stderr=(self.dir / 'qemu.log').open('w'))

    def off(self):
        if self.qemu and self.qemu.poll() is None:
            try:
                self.monitor('quit')
                self.qemu.wait(10)
            except (OSError, subprocess.TimeoutExpired):
                self.qemu.kill()
                self.qemu.wait()
        self.qemu = None

    def close(self):
        self.off()
        self.x.terminate()

    def monitor(self, command):
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
            s.settimeout(10)
            s.connect(str(self.dir / 'monitor.sock'))
            s.recv(4096)
            s.sendall(f'{command}\n'.encode())
            time.sleep(.05)

    def emu(self, *a):
        r = subprocess.run(['node', '/tmp/devkit/zepp_devkit/emu/emu.mjs', *a], cwd='/tmp/p', env=self.env,
                           capture_output=True, text=True, timeout=300)
        if r.returncode:
            raise RuntimeError(f'emu {a[0]}: {(r.stderr or r.stdout).strip()[-300:]}')

    def grab(self):
        ppm = self.dir / 'shot.ppm'
        ppm.unlink(missing_ok=True)
        self.monitor(f'screendump {ppm}')
        for _ in range(100):  # wait for the whole file
            try:
                im = Image.open(ppm)
                raw = im.tobytes()
                break
            except (OSError, SyntaxError, ValueError):
                time.sleep(.02)
        else:
            raise RuntimeError('no screenshot')
        # the firmware pads each row to 4 bytes, which QEMU does not know about (see emu.mjs)
        (w, h), stride = im.size, (im.size[0] * 3 + 3) // 4 * 4
        h = min(h, len(raw) // stride)
        return Image.frombytes('RGB', (w, h), b''.join(raw[r * stride:r * stride + w * 3] for r in range(h)))

    def wait_up(self):
        """Up means the simulator's port answers and something is drawn, twice in a row."""
        steady, until = 0, time.time() + 120
        while time.time() < until:
            if self.qemu.poll() is not None:
                raise RuntimeError('the simulator quit: ' + (self.dir / 'qemu.log').read_text()[-300:])
            time.sleep(.5)
            if 'Get IP' not in self.log():
                continue
            try:
                steady = steady + 1 if state(self.grab()) != 'dark' else 0
            except (OSError, RuntimeError):
                steady = 0
            if steady >= 4:
                return
        raise RuntimeError('the watch did not start')

    def log(self):
        p = self.dir / 'serial.log'
        return p.read_bytes().decode('utf8', 'replace') if p.exists() else ''

    def go(self, want):
        """The back button switches between the app list and the face. Look twice, so a passing frame cannot fool us."""
        for _ in range(8):
            if state(self.grab()) == want:
                time.sleep(.4)
                if state(self.grab()) == want:
                    return
                continue
            self.monitor('sendkey backspace 100')
            until = time.time() + 2.5
            while time.time() < until and state(self.grab()) != want:
                time.sleep(.1)
        raise RuntimeError(f'could not reach the {want}')

    def tap(self, x, y):
        run = lambda *a: subprocess.run(['xdotool', *a], env=self.env, check=True)
        run('mousemove', str(x), str(y + 25), 'mousedown', '1')  # the window has a 25 px menu bar
        time.sleep(.12)
        run('mouseup', '1')


def prepare(watch, src):
    """Build the test copy, install it on a new watch, and keep that watch's memory as the start of every scene."""
    name = src.name
    copy = pathlib.Path('/tmp/p') / name
    shutil.rmtree(copy, ignore_errors=True)
    subprocess.run([sys.executable, str(HERE / 'variant.py'), str(src), str(copy), str(8739000 + sum(name.encode()) % 900)], check=True)
    watch.boot('12:00', EMU / 'fw/norflash.bin')
    watch.wait_up()
    watch.emu('install', name)
    try:
        watch.go('face')
    except RuntimeError as e:
        errors = [l[-300:] for l in watch.log().splitlines() if 'FACELOG ERROR' in l]
        raise RuntimeError(errors[0] if errors else str(e))
    time.sleep(2)
    watch.off()
    saved = pathlib.Path(f'/tmp/{name}.flash')
    shutil.copyfile(watch.dir / 'flash.bin', saved)
    return saved


def play(watch, name, saved, scene):
    """One scene. Returns its screenshots and what went wrong."""
    clock, steps, heart, battery = SCENES[scene]
    shots, wrong = [], []
    snap = lambda label: (shots.append((f'{scene} {label}', watch.grab())), shots[-1][1])[1]
    try:
        watch.boot(clock, saved)
        booted = time.time()
        watch.wait_up()
        watch.emu('set', f'walkstep={steps}', 'goal_walkstep=10000', 'calorie=412', 'goal_calorie=600',
                  f'battery={battery}', f'heartrate={heart}', 'temp=31')
        watch.go('list')  # leave and come back, so the face wakes with the new values
        watch.monitor('sendkey backspace 100')
        time.sleep(.4)  # the app list is still there
        for i in range(WAKE_SHOTS):
            snap(f'wake {i}')
            time.sleep(.12)
        watch.go('face')
        time.sleep(2)
        if scene == 'newyear':
            time.sleep(max(0, booted + 66 - time.time()))
        rest = [snap(f'rest {i}') for i in range(REST_SHOTS)]
        if state(rest[-1]) != 'face':
            wrong.append('the face is not on screen')
        moves = lambda: any(ImageChops.difference(a, b).getbbox() for a, b in zip(rest, rest[1:]))
        if not moves():
            time.sleep(2)  # a still face may only have a seconds hand
            rest.append(watch.grab())
        if not moves():
            wrong.append('nothing moves')
        if scene == 'poke':
            watch.tap(*POKE.get(name, (215, 320)))
            for i in range(POKE_SHOTS):
                snap(f'tap {i}')
                time.sleep(.1)
            time.sleep(1.5)
            if state(snap('after')) != 'face':
                wrong.append('the tap left the face')
        log = watch.log()
        for line in log.splitlines():
            if re.search(r'FACELOG ERROR|TypeError|ReferenceError|SyntaxError|HardFault', line):
                wrong.append(line[-300:])
        if 'FACELOG built' not in log:
            wrong.append('never reported that it was built')
    except (OSError, RuntimeError, subprocess.SubprocessError) as e:
        wrong.append(str(e))
    finally:
        watch.off()
    return shots, wrong


def sheet(shots, path, size=300, columns=5):
    im = Image.new('RGB', (columns * size, -(-len(shots) // columns) * (size + 18)), (50, 50, 50))
    d = ImageDraw.Draw(im)
    for i, (label, shot) in enumerate(shots):
        x, y = i % columns * size, i // columns * (size + 18)
        d.text((x + 5, y + 3), label, fill='white')
        im.paste(shot.resize((size, size), Image.LANCZOS), (x, y + 18))
    im.save(path)


def changed():
    """Faces that differ from the released ones. If none do, the test itself changed: run them all."""
    diff = subprocess.run(['git', 'diff', '--name-only', 'origin/main', 'HEAD'], cwd=REPO, check=True,
                          capture_output=True, text=True).stdout.splitlines()
    found = sorted({p.split('/')[0] for p in diff if (REPO / p.split('/')[0] / 'app.json').exists()})
    return found or sorted(p.parent.name for p in REPO.glob('*/app.json'))


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('faces', nargs='*', help='face folders')
    a.add_argument('--changed', action='store_true')
    a.add_argument('--only', default=','.join(SCENES), help='scenes: ' + ', '.join(SCENES))
    a.add_argument('--jobs', type=int, default=2, help='watches at the same time')
    a.add_argument('--out', default='/tmp/watch-test')
    o = a.parse_args()
    faces = [pathlib.Path(f) if (pathlib.Path(f) / 'app.json').exists() else REPO / f for f in o.faces or (changed() if o.changed else [])]
    if not faces:
        a.error('name a face folder, or use --changed')
    faces = [f.resolve() for f in faces]
    out = pathlib.Path(o.out)
    out.mkdir(parents=True, exist_ok=True)
    print('Testing', ', '.join(f.name for f in faces), flush=True)
    began, failed = time.time(), []
    watches = [Watch(i) for i in range(1, o.jobs + 1)]
    free = queue.Queue()
    for w in watches:
        free.put(w)

    def on_a_watch(work, *args):
        w = free.get()
        try:
            return work(w, *args)
        finally:
            free.put(w)

    try:
        with ThreadPoolExecutor(o.jobs) as pool:
            ready = [(f, pool.submit(on_a_watch, prepare, f)) for f in faces]
            for face, saved in ready:
                try:
                    saved = saved.result()
                except (OSError, RuntimeError, subprocess.SubprocessError) as e:
                    failed.append(f'{face.name}: {e}')
                    continue
                print(f'{face.name}: installed after {time.time() - began:.0f} s', flush=True)
                runs = [(s, pool.submit(on_a_watch, play, face.name, saved, s)) for s in o.only.split(',')]
                everything = []
                for scene, run in runs:
                    shots, wrong = run.result()
                    everything += shots
                    print(f'  {scene}: {"; ".join(wrong) or "ok"} ({time.time() - began:.0f} s)', flush=True)
                    failed += [f'{face.name} {scene}: {w}' for w in wrong]
                if everything:
                    sheet(everything, out / f'{face.name}.png')
                    if os.environ.get('GITHUB_ACTIONS'):  # screenshots go to the log: the workflow is read-only
                        for label, im in everything:
                            b = io.BytesIO()
                            im.save(b, 'PNG', optimize=True)  # flat pixel faces stay sharp at full size
                            if b.tell() > 40000:
                                b = io.BytesIO()
                                im.resize((360, 360), Image.LANCZOS).save(b, 'JPEG', quality=70)
                            print(f'IMG {face.name}/{label.replace(" ", "_")} {base64.b64encode(b.getvalue()).decode()}', flush=True)
    finally:
        for w in watches:
            w.close()
    print(f'Took {time.time() - began:.0f} s. Sheets are in {out}')
    print('PROBLEMS\n  ' + '\n  '.join(failed) if failed else 'All passed')
    sys.exit(bool(failed))


main()
