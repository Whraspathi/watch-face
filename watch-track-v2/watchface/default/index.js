// Watch Track v2, an animated watch face for the 466 x 466 round screen.
// Lane angles: 0 is 12 o'clock, clockwise. Every lane ends at the finish line (360).
const img = (name) => 'images/' + name + '.png'
const digits = (set) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => img(set + '_' + n))
const list = (set, count) => {
  const out = []
  for (let i = 1; i <= count; i++) out.push(img(set + '_' + i))
  return out
}

// ---- Animation settings ----
const FRAME_MS = 80 // one step of the animation
const SWEEP_MS = 1200 // lanes race out when the screen wakes
const FLASH_MS = 900 // finished lanes glow twice
const RUN_POSES = 8
const START_MS = 300 // let the still face appear first

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD

    // ---- Everyday face ----
    hmUI.createWidget(widget.IMG, { x: 0, y: 0, w: 468, h: 466, src: img('bg'), show_level: NORMAL })

    const LANES = [
      { radius: 220, start: 34, color: 0xff5a2b, glow: 0xff9d80, type: data_type.STEP },
      { radius: 198, start: 24, color: 0xffd23f, glow: 0xffe99f, type: data_type.CAL },
      { radius: 176, start: 14, color: 0x7fe3ff, glow: 0xc4f2ff, type: data_type.BATTERY }
    ]
    const arc = (lane, extra) => Object.assign({
      x: 0, y: 0, w: 466, h: 466,
      center_x: 233, center_y: 233,
      radius: lane.radius, start_angle: lane.start, end_angle: 360,
      line_width: 20, color: lane.color,
      show_level: NORMAL
    }, extra)
    // Live lanes follow the watch's own data. The racing copies show only during the wake animation.
    LANES.forEach((lane) => {
      lane.live = hmUI.createWidget(widget.ARC_PROGRESS, arc(lane, { type: lane.type }))
      lane.race = (end, color) => arc(lane, { end_angle: end, color, level: 100, corner_flag: 3 })
      lane.racer = hmUI.createWidget(widget.ARC_PROGRESS, lane.race(lane.start + 1, lane.color))
      lane.racer.setProperty(hmUI.prop.VISIBLE, false)
    })

    // Lane lines, start marks, lane numbers, finish line and labels sit above the lanes.
    hmUI.createWidget(widget.IMG, { x: 0, y: 0, w: 468, h: 466, src: img('overlay'), show_level: NORMAL })

    this.time('time', NORMAL)
    hmUI.createWidget(widget.IMG, { x: 222, y: 172, src: img('colon'), show_level: NORMAL })
    this.date('w', NORMAL)

    const number = (x, y, w, h, set, type, extra) =>
      hmUI.createWidget(widget.TEXT_IMG, Object.assign({
        x, y, w, h, type,
        font_array: digits(set),
        h_space: -2,
        align_h: align.CENTER_H,
        show_level: NORMAL
      }, extra))
    const unit = (src) => ({
      unit_sc: src, unit_tc: src, unit_en: src,
      imperial_unit_sc: src, imperial_unit_tc: src, imperial_unit_en: src
    })
    number(120, 303, 80, 30, 'steps', data_type.STEP)
    number(201, 303, 70, 30, 'kcal', data_type.CAL)
    number(266, 303, 80, 30, 'batt', data_type.BATTERY, unit(img('batt_unit')))
    number(188, 90, 90, 28, 'g', data_type.WEATHER_CURRENT, Object.assign(
      { negative_image: img('g_minus'), invalid_image: img('g_none') }, unit(img('g_deg'))))
    number(225, 363, 46, 28, 'w', data_type.HEART, { invalid_image: img('w_none') })

    // The runner jogs one lap a minute, so he is also the seconds hand.
    // The dot is a stand-in in case the animation cannot start.
    const dot = hmUI.createWidget(widget.TIME_POINTER, {
      second_centerX: 233, second_centerY: 233,
      second_posX: 8, second_posY: 164,
      second_path: img('runner'),
      show_level: NORMAL
    })
    const runner = hmUI.createWidget(widget.IMG, {
      x: 0, y: 0, w: 466, h: 466,
      pos_x: 213, pos_y: 8, center_x: 233, center_y: 233, angle: 0,
      src: img('run_0'), show_level: NORMAL
    })
    runner.setProperty(hmUI.prop.VISIBLE, false)

    // Tap a number to open the matching app.
    const tap = (x, y, w, h, type) =>
      hmUI.createWidget(widget.IMG_CLICK, { x, y, w, h, src: img('tap'), type, show_level: NORMAL })
    tap(116, 298, 76, 58, data_type.STEP)
    tap(198, 298, 72, 58, data_type.CAL)
    tap(193, 358, 80, 40, data_type.HEART)
    tap(193, 84, 80, 40, data_type.WEATHER_CURRENT)

    // ---- Always-on face ----
    hmUI.createWidget(widget.FILL_RECT, { x: 0, y: 0, w: 466, h: 466, color: 0x000000, show_level: AOD })
    hmUI.createWidget(widget.IMG, { x: 0, y: 0, w: 468, h: 466, src: img('aod'), show_level: AOD })
    this.time('line', AOD)
    this.date('g', AOD)

    // The still face above is complete by itself. If the animation fails, it stays on screen
    // with a short message instead of going blank.
    const giveUp = (error) => {
      LANES.forEach((lane) => {
        lane.live.setProperty(hmUI.prop.VISIBLE, true)
        lane.racer.setProperty(hmUI.prop.VISIBLE, false)
      })
      runner.setProperty(hmUI.prop.VISIBLE, false)
      dot.setProperty(hmUI.prop.VISIBLE, true)
      hmUI.createWidget(widget.TEXT, {
        x: 103, y: 60, w: 260, h: 30, text_size: 18, color: 0xff5a2b,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
        text: String(error).slice(0, 40), show_level: NORMAL
      })
    }
    try {
      if (hmSetting.getScreenType() !== hmSetting.screen_type.AOD) this.animate(LANES, runner, dot, giveUp)
    } catch (error) {
      giveUp(error)
    }
  },

  animate(lanes, runner, dot, giveUp) {
    const { prop } = hmUI
    const step = hmSensor.createSensor(hmSensor.id.STEP)
    const calorie = hmSensor.createSensor(hmSensor.id.CALORIE)
    const battery = hmSensor.createSensor(hmSensor.id.BATTERY)
    const part = (now, goal) => (goal > 0 ? Math.max(0, Math.min(1, now / goal)) : 0)
    let clock = null
    let began = 0
    let pose = 0
    let racing = false

    const showLive = (live) => {
      racing = !live
      lanes.forEach((lane) => {
        lane.live.setProperty(prop.VISIBLE, live)
        if (live) lane.racer.setProperty(prop.VISIBLE, false)
      })
    }

    const tick = () => {
      const now = Date.now()
      const age = now - began
      const t = Math.min(1, Math.max(0, age / SWEEP_MS))
      const ease = 1 - (1 - t) * (1 - t) * (1 - t)

      pose = (pose + 1) % RUN_POSES
      runner.setProperty(prop.SRC, img('run_' + pose))
      runner.setProperty(prop.ANGLE, Math.floor(((now % 60000) / 60000) * 360 * ease))

      if (!racing) return
      const finished = lanes.some((lane) => lane.part >= 1)
      if (age >= SWEEP_MS + (finished ? FLASH_MS : 0)) return showLive(true)
      const blink = age > SWEEP_MS && Math.floor((age - SWEEP_MS) / 225) % 2 === 0
      lanes.forEach((lane) => {
        const end = Math.floor(lane.start + (360 - lane.start) * lane.part * ease)
        const drawn = end > lane.start
        lane.racer.setProperty(prop.VISIBLE, drawn)
        if (drawn) lane.racer.setProperty(prop.MORE, lane.race(end, blink && lane.part >= 1 ? lane.glow : lane.color))
      })
    }

    const stop = () => {
      if (clock !== null) timer.stopTimer(clock)
      clock = null
      showLive(true)
    }

    let failed = false
    const guard = (work) => () => {
      if (failed) return
      try {
        work()
      } catch (error) {
        failed = true
        if (clock !== null) timer.stopTimer(clock)
        clock = null
        giveUp(error)
      }
    }

    const start = () => {
      stop()
      lanes[0].part = part(step.current, step.target)
      lanes[1].part = part(calorie.current, calorie.target)
      lanes[2].part = part(battery.current, 100)
      began = Date.now() + START_MS
      showLive(false)
      dot.setProperty(prop.VISIBLE, false)
      runner.setProperty(prop.VISIBLE, true)
      clock = timer.createTimer(START_MS, FRAME_MS, guard(tick), {})
    }

    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, { resume_call: guard(start), pause_call: guard(stop) })
  },

  time(set, level) {
    const font = digits(set)
    const params = { show_level: level }
    ;[['hour', 94], ['minute', 244]].forEach(([part, x]) => {
      params[part + '_zero'] = 1
      params[part + '_startX'] = x
      params[part + '_startY'] = 164
      params[part + '_array'] = font
      params[part + '_space'] = 0
      params[part + '_align'] = hmUI.align.LEFT
    })
    params.minute_follow = 0
    // Shown only when the watch is set to 12-hour time.
    ;['am', 'pm'].forEach((half) => {
      params[half + '_x'] = 262
      params[half + '_y'] = 92
      params[half + '_sc_path'] = img(half)
      params[half + '_en_path'] = img(half)
    })
    hmUI.createWidget(hmUI.widget.IMG_TIME, params)
  },

  date(set, level) {
    const { widget, align } = hmUI
    const week = list(set + '_day', 7)
    const month = list(set + '_month', 12)
    const font = digits(set)
    hmUI.createWidget(widget.IMG_WEEK, {
      x: 157, y: 126, week_en: week, week_tc: week, week_sc: week, show_level: level
    })
    hmUI.createWidget(widget.IMG_DATE, {
      day_startX: 218, day_startY: 126, day_zero: 1, day_space: -2, day_align: align.LEFT,
      day_en_array: font, day_sc_array: font, day_tc_array: font,
      show_level: level
    })
    hmUI.createWidget(widget.IMG_DATE, {
      month_startX: 253, month_startY: 126, month_is_character: true, month_align: align.LEFT,
      month_en_array: month, month_sc_array: month, month_tc_array: month,
      show_level: level
    })
  },

  onInit() {},
  build() {
    this.initView()
  },
  onDestroy() {}
})
