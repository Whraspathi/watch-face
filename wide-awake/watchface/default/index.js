// Wide Awake: a living eye. It wakes with the screen, watches a firefly that circles
// the rim once a minute, and its pupil beats at your heart rate.
const img = (name) => 'images/' + name + '.png'
const digits = (set) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => img(set + '_' + n))
const list = (set, count) => {
  const out = []
  for (let i = 1; i <= count; i++) out.push(img(set + '_' + i))
  return out
}

const FRAME_MS = 70
const START_MS = 200 // let the still face appear first
const LID_UP = { open: -262, shut: -26 } // y of the lid images
const LID_LOW = { open: 376, shut: 194 }
const ORBIT = 200 // firefly's distance from the center
const REACH = 15 // how far the eye turns

const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3)

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD
    const pic = (name, x, y, level) =>
      hmUI.createWidget(widget.IMG, { x, y, src: img(name), show_level: level || NORMAL })

    // ---- The eye, back to front ----
    pic('ball', 0, 0)
    const eye = {
      iris: pic('iris_calm', 37, 37),
      pupil: pic('pupil_0', 73, 73),
      shine: pic('shine', 118, 88),
      shine2: pic('shine2', 318, 330),
      low: pic('lid_low', 0, LID_LOW.open),
      up: pic('lid_up', 0, LID_UP.open),
      fly: pic('fly_0', 197, 233 - ORBIT - 36)
    }

    // ---- Time and numbers sit above the lids, so a blink never hides them ----
    this.time('time', 'colon', NORMAL)
    this.date(NORMAL)
    const number = (x, y, w, type, side, extra) =>
      hmUI.createWidget(widget.TEXT_IMG, Object.assign({
        x, y, w, h: 28, type, font_array: digits('s'), h_space: 0, align_h: side, show_level: NORMAL
      }, extra))
    const pct = img('pct')
    pic('ic_heart', 166, 278)
    number(189, 274, 36, data_type.HEART, align.LEFT, { invalid_image: img('none') })
    pic('ic_batt', 237, 278)
    number(259, 274, 60, data_type.BATTERY, align.LEFT, {
      unit_sc: pct, unit_tc: pct, unit_en: pct, imperial_unit_sc: pct, imperial_unit_tc: pct, imperial_unit_en: pct
    })
    pic('ic_step', 193, 303)
    number(217, 299, 64, data_type.STEP, align.LEFT)

    // Tap a number to open the matching app. Anywhere else pokes the eye.
    const poke = pic('tap', 183, 62)
    const tap = (x, y, type) =>
      hmUI.createWidget(widget.IMG_CLICK, { x, y, w: 72, h: 26, src: img('tap'), type, show_level: NORMAL })
    tap(162, 274, data_type.HEART)
    tap(193, 301, data_type.STEP)

    // ---- Always-on: fast asleep ----
    hmUI.createWidget(widget.FILL_RECT, { x: 0, y: 0, w: 466, h: 466, color: 0x000000, show_level: AOD })
    pic('asleep', 0, 0, AOD)
    this.time('line', 'colon_line', AOD)
    this.date(AOD)

    // If the animation fails, the open eye stays, with a short message, instead of going blank.
    const giveUp = (error) => {
      hmUI.createWidget(widget.TEXT, {
        x: 103, y: 120, w: 260, h: 26, text_size: 16, color: 0xffffff,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
        text: String(error).slice(0, 40), show_level: NORMAL
      })
    }
    try {
      if (hmSetting.getScreenType() !== hmSetting.screen_type.AOD) this.live(eye, poke, giveUp)
    } catch (error) {
      giveUp(error)
    }
  },

  live(eye, poke, giveUp) {
    const { prop } = hmUI
    const step = hmSensor.createSensor(hmSensor.id.STEP)
    const heart = hmSensor.createSensor(hmSensor.id.HEART)
    let clock = null
    let born = 0
    let poked = -99999
    let gx = 0
    let gy = 0
    let turn = 0

    // Touch a widget only when something about it changed.
    const put = (w, x, y, name) => {
      x = Math.round(x)
      y = Math.round(y)
      if (name && name !== w.name) w.setProperty(prop.SRC, img(name))
      w.name = name
      if (x !== w.px || y !== w.py) w.setProperty(prop.MORE, { x, y })
      w.px = x
      w.py = y
    }

    // 0 is open, 1 is shut, below 0 is wide open
    const lids = (t, sincePoke) => {
      if (sincePoke < 1500) {
        if (sincePoke < 80) return 0.7
        if (sincePoke < 620) return 1
        if (sincePoke < 1050) return 0.62 + 0.03 * (turn % 2) // peeks out, trembling
        return 0.62 * (1 - ease((sincePoke - 1050) / 450))
      }
      if (t < 260) return 1
      if (t < 420) return 0.86 // one lazy twitch
      if (t < 520) return 0.97
      if (t < 1100) return 0.97 - 1.02 * ease((t - 520) / 330) // snaps wide open
      if (t < 1500) return -0.05 * (1 - (t - 1100) / 400)
      const b = (t - 1500) % 5200 // a blink now and then
      if (b > 4700 && b < 4780) return 0.55
      if (b >= 4780 && b < 4920) return 1
      if (b >= 4920 && b < 5060) return 0.4
      return 0
    }

    const tick = () => {
      const now = Date.now()
      const t = now - born
      const hurt = now - poked
      turn++

      // The firefly: spirals in, then keeps the seconds
      const a = ((now % 60000) / 60000) * 2 * Math.PI
      const land = ease((t - 900) / 1100)
      const fa = a - (1 - land) * 4.2
      const fr = ORBIT + (1 - land) * 90 + 3 * Math.sin(t / 170)
      const fx = 233 + fr * Math.sin(fa)
      const fy = 233 - fr * Math.cos(fa) + 2 * Math.sin(t / 90)
      put(eye.fly, fx - 36, fy - 36, 'fly_' + (turn % 2))

      // Where it looks: at you first, then at the firefly, with a glance back at you
      const glance = t < 1500 || (t % 9000 > 7000 && t % 9000 < 8300) || hurt < 1700
      const wantX = glance ? 0 : ((fx - 233) / ORBIT) * REACH
      const wantY = glance ? 0 : ((fy - 233) / ORBIT) * REACH
      gx += (wantX - gx) * 0.42
      gy += (wantY - gy) * 0.42
      const shake = hurt > 620 && hurt < 1050 ? (turn % 2 ? 3 : -3) : 0
      put(eye.iris, 37 + gx + shake, 37 + gy)

      // The pupil: huge in the dark, settles, then beats like your heart
      let size
      if (t < 1700) size = 5 - Math.round(5 * ease((t - 620) / 900))
      else if (hurt < 1500) size = 4
      else {
        const rate = heart.last > 30 && heart.last < 230 ? heart.last : 70
        const beat = (t % (60000 / rate)) / (60000 / rate)
        size = beat < 0.14 ? 2 : beat < 0.3 ? 1 : beat < 0.4 ? 2 : beat < 0.52 ? 1 : 0
      }
      put(eye.pupil, 73 + gx * 1.15 + shake, 73 + gy * 1.15, 'pupil_' + size)

      // Reflections stay with the light, not the eye
      put(eye.shine, 118 + gx * 0.35, 88 + gy * 0.35)
      put(eye.shine2, 318 + gx * 0.35, 330 + gy * 0.35)

      const shut = lids(t, hurt)
      const follow = gy * 0.7 // lids lean with the eye
      put(eye.up, 0, LID_UP.open + (LID_UP.shut - LID_UP.open) * shut + (shut < 0.9 ? follow : 0))
      put(eye.low, 0, LID_LOW.open + (LID_LOW.shut - LID_LOW.open) * shut + (shut < 0.9 ? follow * 0.6 : 0))
    }

    const stop = () => {
      if (clock !== null) timer.stopTimer(clock)
      clock = null
    }
    let failed = false
    const guard = (work) => () => {
      if (failed) return
      try {
        work()
      } catch (error) {
        failed = true
        stop()
        giveUp(error)
      }
    }
    const start = () => {
      stop()
      born = Date.now() + START_MS
      poked = -99999
      gx = 0
      gy = 0
      const won = step.target > 0 && step.current >= step.target // step goal reached
      put(eye.iris, 37, 37, won ? 'iris_gold' : 'iris_calm')
      clock = timer.createTimer(START_MS, FRAME_MS, guard(() => {
        const name = eye.iris.name
        tick()
        eye.iris.name = name
      }), {})
    }
    poke.addEventListener(hmUI.event.CLICK_DOWN, guard(() => { poked = Date.now() }))
    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, { resume_call: guard(start), pause_call: guard(stop) })
  },

  time(set, colon, level) {
    const font = digits(set)
    const params = { show_level: level, minute_follow: 0 }
    ;[['hour', 127], ['minute', 243]].forEach(([part, x]) => {
      params[part + '_zero'] = 1
      params[part + '_startX'] = x
      params[part + '_startY'] = 172
      params[part + '_array'] = font
      params[part + '_space'] = 0
      params[part + '_align'] = hmUI.align.LEFT
    })
    // Shown only when the watch is set to 12-hour time.
    ;['am', 'pm'].forEach((half) => {
      params[half + '_x'] = 219
      params[half + '_y'] = 132
      params[half + '_sc_path'] = img(half)
      params[half + '_en_path'] = img(half)
    })
    hmUI.createWidget(hmUI.widget.IMG_TIME, params)
    hmUI.createWidget(hmUI.widget.IMG, { x: 223, y: 172, src: img(colon), show_level: level })
  },

  date(level) {
    const { widget, align } = hmUI
    const y = 154
    const week = list('day', 7)
    const month = list('month', 12)
    const font = digits('s')
    hmUI.createWidget(widget.IMG_WEEK, { x: 175, y, week_en: week, week_tc: week, week_sc: week, show_level: level })
    hmUI.createWidget(widget.IMG_DATE, {
      day_startX: 221, day_startY: y, day_zero: 1, day_space: 0, day_align: align.LEFT,
      day_en_array: font, day_sc_array: font, day_tc_array: font, show_level: level
    })
    hmUI.createWidget(widget.IMG_DATE, {
      month_startX: 251, month_startY: y, month_is_character: true, month_align: align.LEFT,
      month_en_array: month, month_sc_array: month, month_tc_array: month, show_level: level
    })
  },

  onInit() {},
  build() {
    this.initView()
  },
  onDestroy() {}
})
