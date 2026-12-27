// Night Track, a watch face for the 466 x 466 round screen.
// Lane angles: 0 is 12 o'clock, clockwise. Every lane ends at the finish line (360).
const img = (name) => 'images/' + name + '.png'
const digits = (set) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => img(set + '_' + n))
const list = (set, count) => {
  const out = []
  for (let i = 1; i <= count; i++) out.push(img(set + '_' + i))
  return out
}

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD

    // ---- Everyday face ----
    hmUI.createWidget(widget.IMG, { x: 0, y: 0, w: 468, h: 466, src: img('bg'), show_level: NORMAL })

    const lane = (radius, start_angle, color, type) =>
      hmUI.createWidget(widget.ARC_PROGRESS, {
        x: 0, y: 0, w: 466, h: 466,
        center_x: 233, center_y: 233,
        radius, start_angle, end_angle: 360,
        line_width: 20, color, type,
        show_level: NORMAL
      })
    lane(220, 34, 0xff5a2b, data_type.STEP)
    lane(198, 24, 0xffd23f, data_type.CAL)
    lane(176, 14, 0x7fe3ff, data_type.BATTERY)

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

    // The runner: one lap of the inner kerb every minute.
    hmUI.createWidget(widget.TIME_POINTER, {
      second_centerX: 233, second_centerY: 233,
      second_posX: 8, second_posY: 164,
      second_path: img('runner'),
      show_level: NORMAL
    })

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
