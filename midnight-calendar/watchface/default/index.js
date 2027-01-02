// Midnight Calendar: a formal blue and gold dial with the date, the moon, heart rate, steps and battery.
// Still first: only the seconds run, as on a hand-wound watch, and two gold markers swing up on waking.
const img = (name) => 'images/' + name + '.png'
const seq = (prefix, from, count) => {
  const out = []
  for (let i = 0; i < count; i++) out.push(img(prefix + (from + i)))
  return out
}

const C = 233
const MOON_Y = 320
const BEAT_MS = 200 // five small steps a second
const SWING_MS = 60 // pace while the markers swing up
const SWING_LASTS = 1000
const DAY_MS = 86400000

const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3)

// 0 new, 0.5 full, counted from the new moon of 6 January 2000, 18:14 UTC
const moonAge = () => {
  const p = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / DAY_MS / 29.530588853) % 1
  return (p + 1) % 1
}

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD
    const clock = hmSensor.createSensor(hmSensor.id.TIME)
    const step = hmSensor.createSensor(hmSensor.id.STEP)
    const battery = hmSensor.createSensor(hmSensor.id.BATTERY)

    const pic = (name, x, y, level) =>
      hmUI.createWidget(widget.IMG, { x, y, src: img(name), show_level: level || NORMAL })
    // A picture turned about its own point px,py, which sits in the middle of a box of half-width r around cx,cy
    const turned = (name, cx, cy, r, px, py, angle, level) => {
      const box = {
        x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, pos_x: r - px, pos_y: r - py, center_x: r, center_y: r,
        angle, src: img(name), show_level: level || NORMAL
      }
      const w = hmUI.createWidget(widget.IMG, box)
      w.box = box
      return w
    }
    // Only touched when something about it changed
    const turn = (w, angle, name) => {
      const src = name ? img(name) : w.box.src
      if (angle === w.box.angle && src === w.box.src) return
      if (src !== w.box.src) w.setProperty(hmUI.prop.SRC, src)
      w.box.angle = angle
      w.box.src = src
      w.setProperty(hmUI.prop.MORE, w.box)
    }

    // ---- The dial. The moon turns behind an opening in it ----
    const moon = turned('x_moon', C, MOON_Y, 40, 40, 40, (moonAge() - 0.5) * 180)
    pic('n_dial', 0, 0)
    pic('n_mouth', C - 45, MOON_Y - 44)

    // ---- Day, month and date ----
    const days = seq('day_', 1, 7)
    const months = seq('mon_', 1, 12)
    hmUI.createWidget(widget.IMG_WEEK, { x: C - 57, y: 102, week_en: days, week_tc: days, week_sc: days, show_level: NORMAL })
    hmUI.createWidget(widget.IMG_DATE, {
      month_startX: C + 3, month_startY: 102, month_is_character: true, month_align: align.LEFT,
      month_en_array: months, month_sc_array: months, month_tc_array: months, show_level: NORMAL
    })

    // ---- Heart rate, steps and battery ----
    const number = (x, y, w, type, extra) =>
      hmUI.createWidget(widget.TEXT_IMG, Object.assign({
        x, y, w, h: 28, type, font_array: seq('fig_', 0, 10), h_space: -1, align_h: align.CENTER_H, show_level: NORMAL
      }, extra))
    const pct = img('fig_pct')
    number(C - 40, 136, 80, data_type.HEART, { invalid_image: img('fig_none') })
    number(108, 215, 90, data_type.STEP)
    number(268, 215, 90, data_type.BATTERY, {
      unit_sc: pct, unit_tc: pct, unit_en: pct, imperial_unit_sc: pct, imperial_unit_tc: pct, imperial_unit_en: pct
    })
    // Tap a figure to open its app
    const tap = (x, y, type) =>
      hmUI.createWidget(widget.IMG_CLICK, { x, y, w: 84, h: 46, src: img('tap'), type, show_level: NORMAL })
    tap(C - 42, 132, data_type.HEART)
    tap(111, 211, data_type.STEP)
    tap(271, 211, data_type.BATTERY)

    // ---- What turns ----
    const stepAngle = () => 222 + 96 * clamp((step.current || 0) / (step.target > 0 ? step.target : 10000))
    const powerAngle = () => 138 - 96 * clamp((battery.current || 0) / 100)
    const dateAngle = () => ((clock.day - 1) * 360) / 31
    const shade = (a) => Math.round(a / 15) % 24 // each hand has 24 pictures, so its slopes catch the light as it goes round
    const now = () => {
      const s = clock.second
      const m = clock.minute + s / 60
      return { min: m * 6, hour: ((clock.hour % 12) + m / 60) * 30 }
    }
    const t0 = now()
    const ui = {
      moon,
      steps: turned('n_mark', C, C, 134, 7, 130, stepAngle()),
      power: turned('n_mark', C, C, 134, 7, 130, powerAngle()),
      date: turned('n_date', C, C, 214, 13, 210, dateAngle()),
      sec: turned('n_sec', C, MOON_Y, 52, 6, 50, clock.second * 6),
      hourShadow: turned('x_hs', C + 2, C + 3, 130, 21, 128, t0.hour),
      hour: turned('x_h' + shade(t0.hour), C, C, 122, 13, 120, t0.hour),
      minShadow: turned('x_ms', C + 3, C + 4, 198, 19, 196, t0.min),
      min: turned('x_m' + shade(t0.min), C, C, 190, 11, 188, t0.min)
    }
    pic('x_cap', C - 7, C - 7)

    // ---- Always-on: thin gold on black, white hands drawn by the watch itself ----
    hmUI.createWidget(widget.FILL_RECT, { x: 0, y: 0, w: 466, h: 466, color: 0x000000, show_level: AOD })
    const restMoon = turned('x_moon', C, MOON_Y, 40, 40, 40, (moonAge() - 0.5) * 180, AOD)
    pic('n_aod', 0, 0, AOD)
    const restDays = seq('restday_', 1, 7)
    const restMonths = seq('restmon_', 1, 12)
    const restFont = seq('rest_', 0, 10)
    hmUI.createWidget(widget.IMG_WEEK, { x: C - 62, y: 103, week_en: restDays, week_tc: restDays, week_sc: restDays, show_level: AOD })
    hmUI.createWidget(widget.IMG_DATE, {
      month_startX: C + 2, month_startY: 103, month_is_character: true, month_align: align.LEFT,
      month_en_array: restMonths, month_sc_array: restMonths, month_tc_array: restMonths, show_level: AOD
    })
    hmUI.createWidget(widget.IMG_DATE, {
      day_startX: C + 45, day_startY: 103, day_zero: 0, day_space: 0, day_align: align.LEFT,
      day_en_array: restFont, day_sc_array: restFont, day_tc_array: restFont, show_level: AOD
    })
    hmUI.createWidget(widget.TIME_POINTER, {
      hour_centerX: C, hour_centerY: C, hour_posX: 13, hour_posY: 120, hour_path: img('x_ho'),
      minute_centerX: C, minute_centerY: C, minute_posX: 11, minute_posY: 188, minute_path: img('x_mo'),
      minute_cover_path: img('x_hub'), minute_cover_x: C - 7, minute_cover_y: C - 7, show_level: AOD
    })

    // If something fails, the dial stays as it was, with a short message, instead of going blank.
    const giveUp = (error) => {
      hmUI.createWidget(widget.TEXT, {
        x: 103, y: 190, w: 260, h: 26, text_size: 16, color: 0xffffff,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
        text: String(error).slice(0, 40), show_level: NORMAL
      })
    }

    let beat = null
    let born = 0
    let slow = false
    let looked = 0
    const halt = () => {
      if (beat !== null) timer.stopTimer(beat)
      beat = null
    }
    const moveHands = () => {
      const t = now()
      turn(ui.hourShadow, t.hour)
      turn(ui.hour, t.hour, 'x_h' + shade(t.hour))
      turn(ui.minShadow, t.min)
      turn(ui.min, t.min, 'x_m' + shade(t.min))
    }
    const readings = (e) => {
      turn(ui.steps, 222 + (stepAngle() - 222) * e)
      turn(ui.power, 138 + (powerAngle() - 138) * e)
    }
    const tick = () => {
      const at = Date.now()
      const t = at - born
      turn(ui.sec, Math.floor((at % 60000) / BEAT_MS) * (BEAT_MS / 1000) * 6)
      if (!slow) {
        readings(ease(t / SWING_LASTS))
        if (t >= SWING_LASTS) run(BEAT_MS)
      }
      if (at - looked >= 5000) {
        looked = at
        moveHands()
        if (slow) readings(1)
        turn(ui.date, dateAngle())
      }
    }
    let failed = false
    const guard = (work) => () => {
      if (failed) return
      try {
        work()
      } catch (error) {
        failed = true
        halt()
        giveUp(error)
      }
    }
    const run = (pace) => {
      halt()
      slow = pace === BEAT_MS
      beat = timer.createTimer(pace, pace, guard(tick), {})
    }
    const start = () => {
      born = looked = Date.now()
      moveHands()
      turn(ui.date, dateAngle())
      const age = (moonAge() - 0.5) * 180
      turn(ui.moon, age)
      turn(restMoon, age)
      readings(0)
      run(SWING_MS)
    }
    const stop = () => {
      halt()
      readings(1)
    }
    hmUI.createWidget(widget.WIDGET_DELEGATE, { resume_call: guard(start), pause_call: guard(stop) })
  },

  onInit() {},
  build() {
    this.initView()
  },
  onDestroy() {}
})
