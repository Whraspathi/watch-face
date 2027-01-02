// Arcade: 8-bit numbers on black, with bands of color climbing through them one row of blocks at a time.
// The big numbers, the date and the icons are holes in black tiles. Only the color behind them moves.
const img = (name) => 'images/' + name + '.png'
const seq = (prefix, from, count) => {
  const out = []
  for (let i = 0; i < count; i++) out.push(img(prefix + (from + i)))
  return out
}

const BLOCK = 9
const LEFT = 71 // the time
const TOP = 106
const LINE_X = 84
const LINE_Y = 228
const DATE_Y = 250
const STEP_MS = 150 // one row of blocks
const FAST_MS = 60 // after a tap and while the numbers appear
const FAST_LASTS = 1100
const APPEAR_MS = 110 // between one number and the next
const COLORS = [0xf0fdff, 0xb4f1ff, 0x74dcff, 0x3dbcff, 0x2497ff, 0x2a74ff, 0x2f58f5, 0x2f58f5, 0x2a74ff, 0x2497ff, 0x3dbcff, 0x74dcff, 0xb4f1ff]
const COLUMNS = [104, 193, 275, 361]
// Widths of the letters, from art/art.py
const WEEK_W = [48, 45, 45, 45, 39, 45, 45]
const MONTH_W = [45, 42, 45, 42, 48, 45, 42, 42, 42, 45, 48, 42]

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD
    const clock = hmSensor.createSensor(hmSensor.id.TIME)
    const heart = hmSensor.createSensor(hmSensor.id.HEART)
    const battery = hmSensor.createSensor(hmSensor.id.BATTERY)

    const pic = (name, x, y, level) => {
      const w = hmUI.createWidget(widget.IMG, { x, y, src: img(name), show_level: level || NORMAL })
      w.px = x
      w.py = y
      w.name = name
      return w
    }
    const rect = (x, y, w, h, color, level) => {
      const r = hmUI.createWidget(widget.FILL_RECT, { x, y, w, h, color, show_level: level || NORMAL })
      r.now = { x, y, w, h, color }
      return r
    }
    // Only touched when something about it changed
    const slide = (w, x, y) => {
      if (x === w.px && y === w.py) return
      w.px = x
      w.py = y
      w.setProperty(hmUI.prop.MORE, { x, y })
    }
    const swap = (w, name) => {
      if (name === w.name) return
      w.name = name
      w.setProperty(hmUI.prop.SRC, img(name))
    }
    const paint = (r, color, x, w) => {
      const n = r.now
      if (x === undefined) x = n.x
      if (w === undefined) w = n.w
      if (color === n.color && x === n.x && w === n.w) return
      r.now = { x, y: n.y, w, h: n.h, color }
      r.setProperty(hmUI.prop.MORE, r.now)
    }
    const color = (k) => COLORS[((k % 13) + 13) % 13]
    const time = (prefix, level, half) => {
      const font = seq(prefix, 0, 10)
      hmUI.createWidget(widget.IMG_TIME, {
        hour_zero: 1, hour_startX: LEFT, hour_startY: TOP, hour_array: font, hour_space: 0, hour_align: align.LEFT,
        minute_zero: 1, minute_startX: LEFT + 180, minute_startY: TOP, minute_array: font, minute_space: 0, minute_align: align.LEFT, minute_follow: 0,
        // Shown only when the watch is set to 12-hour time
        am_x: 356, am_y: 80, am_sc_path: img(half + 'am'), am_en_path: img(half + 'am'),
        pm_x: 356, pm_y: 80, pm_sc_path: img(half + 'pm'), pm_en_path: img(half + 'pm'),
        show_level: level
      })
      pic(prefix + 'c', LEFT + 144, TOP, level)
    }

    // ---- The time: a tall picture of color rows, black above and below it, and the numbers as holes on top ----
    const sheet = pic('sheet', LEFT, TOP)
    rect(0, 0, 466, TOP, 0x000000)
    rect(0, TOP + 108, 466, 252, 0x000000)
    time('t_', NORMAL, '')

    // ---- The line: 30 blocks, one every two seconds ----
    const line = pic('line', LINE_X, LINE_Y)
    const dim = pic('dim', LINE_X + 300, LINE_Y)
    rect(0, LINE_Y, LINE_X, 6, 0x000000)
    rect(LINE_X + 300, LINE_Y, 466 - LINE_X - 300, 6, 0x000000)

    // ---- The date ----
    const dateInk = rect(160, DATE_Y, 146, 21, color(9))
    const week = pic('d_w1', 156, DATE_Y)
    const tens = pic('d_0', 219, DATE_Y)
    const ones = pic('d_1', 234, DATE_Y)
    const month = pic('d_m1', 249, DATE_Y)

    // ---- Steps, heart rate, calories and battery ----
    const icons = [['steps', 30], ['heart', 27], ['kcal', 27], ['power', 30]].map(([name, w], i) => {
      const x = COLUMNS[i] - Math.floor(w / 2)
      const ink = rect(x, 292, w, 24, color(i * 3))
      pic('i_' + name, x, 292)
      return ink
    })
    const charge = rect(COLUMNS[3] - 9, 298, 15, 12, color(9))
    ;[150, 232, 314].forEach((x) => rect(x, 290, 3, 62, 0x2a3fb8))
    const pct = img('v_pct')
    ;[
      [data_type.STEP, 84, {}],
      [data_type.HEART, 76, { invalid_image: img('v_none') }],
      [data_type.CAL, 76, {}],
      [data_type.BATTERY, 90, { unit_sc: pct, unit_tc: pct, unit_en: pct, imperial_unit_sc: pct, imperial_unit_tc: pct, imperial_unit_en: pct }]
    ].forEach(([type, w, extra], i) => {
      hmUI.createWidget(widget.TEXT_IMG, Object.assign({
        x: COLUMNS[i] + 1 - w / 2, y: 329, w, h: 21, type, font_array: seq('v_', 0, 10), h_space: 0, align_h: align.CENTER_H, show_level: NORMAL
      }, extra))
      // Tap a figure to open its app
      hmUI.createWidget(widget.IMG_CLICK, { x: COLUMNS[i] - 38, y: 284, w: 76, h: 76, src: img('tap'), type, show_level: NORMAL })
    })

    // Black covers over the time, taken away one by one on waking
    const covers = [[0, 72], [72, 72], [144, 36], [180, 72], [252, 72]].map(([x, w]) => {
      const c = rect(LEFT + x, TOP, w, 108, 0x000000)
      c.setProperty(hmUI.prop.VISIBLE, false)
      c.on = false
      return c
    })
    const cover = (c, on) => {
      if (c.on === on) return
      c.on = on
      c.setProperty(hmUI.prop.VISIBLE, on)
    }
    const poke = pic('tap_time', LEFT, TOP)

    // ---- Always-on: the same numbers as small gold dots on black, kept right by the watch itself ----
    rect(0, 0, 466, 466, 0x000000, AOD)
    time('r_', AOD, 'r_')
    const restDays = seq('r_w', 1, 7)
    const restMonths = seq('r_m', 1, 12)
    const restFont = seq('r_s', 0, 10)
    hmUI.createWidget(widget.IMG_WEEK, { x: 156, y: DATE_Y, week_en: restDays, week_tc: restDays, week_sc: restDays, show_level: AOD })
    hmUI.createWidget(widget.IMG_DATE, {
      day_startX: 219, day_startY: DATE_Y, day_zero: 1, day_space: 0, day_align: align.LEFT,
      day_en_array: restFont, day_sc_array: restFont, day_tc_array: restFont, show_level: AOD
    })
    hmUI.createWidget(widget.IMG_DATE, {
      month_startX: 258, month_startY: DATE_Y, month_is_character: true, month_align: align.LEFT,
      month_en_array: restMonths, month_sc_array: restMonths, month_tc_array: restMonths, show_level: AOD
    })

    // If something fails, the face stays as it was, with a short message, instead of going blank.
    const giveUp = (error) => {
      covers.forEach((c) => c.setProperty(hmUI.prop.VISIBLE, false))
      hmUI.createWidget(widget.TEXT, {
        x: 103, y: 380, w: 260, h: 26, text_size: 16, color: 0xffffff,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
        text: String(error).slice(0, 40), show_level: NORMAL
      })
    }

    let beat = null
    let pace = 0
    let step = 0
    let born = 0
    let quick = 0 // fast until this moment
    let pulse = 0
    const halt = () => {
      if (beat !== null) timer.stopTimer(beat)
      beat = null
    }
    const showDate = () => {
      const day = String(clock.day)
      const before = WEEK_W[clock.week - 1]
      const whole = before + 15 + 15 * day.length + MONTH_W[clock.month - 1]
      const x = 233 - Math.floor(whole / 2)
      const from = x + before // the end of the weekday
      paint(dateInk, dateInk.now.color, x, whole)
      swap(week, 'd_w' + clock.week)
      slide(week, from - 51, DATE_Y)
      swap(tens, 'd_' + day[0])
      slide(tens, from + 9, DATE_Y)
      ones.setProperty(hmUI.prop.VISIBLE, day.length > 1)
      if (day.length > 1) {
        swap(ones, 'd_' + day[1])
        slide(ones, from + 24, DATE_Y)
      }
      swap(month, 'd_m' + clock.month)
      slide(month, from + 6 + 15 * day.length, DATE_Y)
    }
    const draw = (at) => {
      const row = step % 13
      slide(sheet, LEFT, TOP - row * BLOCK)
      slide(line, LINE_X - row * 20, LINE_Y)
      slide(dim, LINE_X + (Math.floor(clock.second / 2) + 1) * 10, LINE_Y)
      // The small things change color more slowly, each in its own
      const slow = Math.floor(step / 4)
      paint(dateInk, color(slow + 9))
      const rate = heart.last > 30 && heart.last < 230 ? heart.last : 0
      const count = Math.floor((at / 60000) * rate)
      const flash = rate > 0 && count !== pulse // white for a moment at every heartbeat
      pulse = count
      icons.forEach((ink, i) => paint(ink, i === 1 && flash ? 0xffffff : color(slow + i * 3)))
      const bars = Math.max(1, Math.min(5, Math.round((battery.current || 0) / 20)))
      paint(charge, color(slow + 9), COLUMNS[3] - 9, bars * 3)
    }
    const tick = () => {
      const at = Date.now()
      step = (step + 1) % 52
      draw(at)
      covers.forEach((c, i) => cover(c, at - born < 120 + i * APPEAR_MS))
      if (step % 13 === 0) showDate()
      const want = at < quick ? FAST_MS : STEP_MS
      if (want !== pace) run(want)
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
    const run = (ms) => {
      halt()
      pace = ms
      beat = timer.createTimer(ms, ms, guard(tick), {})
    }
    const hurry = (ms) => {
      quick = Date.now() + ms
      run(FAST_MS)
    }
    const start = () => {
      born = Date.now()
      covers.forEach((c) => cover(c, true))
      showDate()
      draw(born)
      hurry(700)
    }
    const stop = () => {
      halt()
      covers.forEach((c) => cover(c, false))
    }
    poke.addEventListener(hmUI.event.CLICK_DOWN, guard(() => hurry(FAST_LASTS)))
    hmUI.createWidget(widget.WIDGET_DELEGATE, { resume_call: guard(start), pause_call: guard(stop) })
  },

  onInit() {},
  build() {
    this.initView()
  },
  onDestroy() {}
})
