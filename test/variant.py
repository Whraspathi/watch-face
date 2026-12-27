"""Make a throwaway copy of a face for the simulator: Active 2 target, errors sent to the log."""
import json, pathlib, shutil, sys

src, dst, app_id = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), int(sys.argv[3])
shutil.copytree(src, dst)
a = dst / 'app.json'
j = json.loads(a.read_text())
j['app']['appId'] = app_id
j['targets']['default']['platforms'] = [{'name': 'Amazfit Active 2', 'deviceSource': 10092800}]
a.write_text(json.dumps(j))
shutil.copytree(dst / 'assets/default', dst / 'assets/default.r')  # where the simulator tool looks
f = dst / 'watchface/default/index.js'
s = f.read_text()
s = s.replace("    this.initView()\n", "    try { this.initView(); console.log('FACELOG built') } catch (e) { console.log('FACELOG ERROR build ' + e + ' ' + e.stack); throw e }\n")
s = s.replace("const giveUp = (error) => {\n", "const giveUp = (error) => {\n      console.log('FACELOG ERROR animation ' + error + ' ' + (error && error.stack))\n")
f.write_text(s)
