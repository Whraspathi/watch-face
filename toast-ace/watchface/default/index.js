// Toast Ace: an 8-bit mouse holds A site, 1 v 5, against angry toast.
// Everything is placed on a grid of big pixels: 1 cell = 4 screen px.
const C = 4
const img = (name) => 'images/' + name + '.png'
const digits = (set) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => img(set + '_' + n))
const list = (set, count) => {
  const out = []
  for (let i = 1; i <= count; i++) out.push(img(set + '_' + i))
  return out
}

// ---- The round, in frames ----
const FRAME_MS = 80
const START_MS = 250 // let the still face appear first
const FIRST = 5 // first toast appears
const EACH = 9 // frames per toast
const WIN = FIRST + EACH * 5 + 2 // ACE!
const CALM = WIN + 24 // banner and squad leave
const LOOP = CALM + 26 // next round

const HERO = { x: 8, y: 62 }
const MUZZLE = { x: 39, y: 83 }
// Where each toast stands, and how far down it hides
const SPOTS = [
  { x: 73, y: 61, hide: 17 }, // toaster, left slot
  { x: 46, y: 47, hide: 16 }, // behind the milk
  { x: 87, y: 61, hide: 17 }, // toaster, right slot
  { x: 60, y: 66, hide: 15 }, // behind the jam
  { x: 80, y: 47, hide: 30 } // launched into the air
]
const SQUAD = [
  { name: 'frog', x: 47, y: 48, hide: 17 },
  { name: 'chick', x: 61, y: 65, hide: 15 },
  { name: 'cat', x: 75, y: 62, hide: 17 },
  { name: 'bun', x: 88, y: 62, hide: 17 }
]

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD
    const pic = (name, x, y, level) =>
      hmUI.createWidget(widget.IMG, { x: x * C, y: y * C, src: img(name), show_level: level || NORMAL })

    // ---- Everyday face, back to front ----
    pic('bg', 0, 0)
    const cast = {}
    cast.squad = SQUAD.map((s) => pic('ghost_' + s.name, s.x, s.y))
    cast.squad.forEach((w) => w.setProperty(hmUI.prop.VISIBLE, false))
    cast.toasts = SPOTS.map((s) => pic('toast_mad', s.x, s.y))
    pic('props', 0, 58)
    cast.hero = pic('hero_idle0', HERO.x, HERO.y)
    cast.crown = pic('crown', HERO.x + 9, HERO.y - 4)
    pic('cover', 22, 82)
    cast.pips = SPOTS.map((s, i) => pic('pip_1', 37 + i * 9, 6))

    this.time('time', 'colon', NORMAL)
    this.date('w', NORMAL)

    const number = (x, y, w, set, type, side, extra) =>
      hmUI.createWidget(widget.TEXT_IMG, Object.assign({
        x: x * C, y: y * C, w: w * C, h: 7 * C, type,
        font_array: digits(set), h_space: 0, align_h: side, show_level: NORMAL
      }, extra))
    const deg = img('w_deg')
    number(73, 14, 20, 'w', data_type.WEATHER_CURRENT, align.LEFT, {
      h: 5 * C, negative_image: img('w_minus'), invalid_image: img('w_none'),
      unit_sc: deg, unit_tc: deg, unit_en: deg, imperial_unit_sc: deg, imperial_unit_tc: deg, imperial_unit_en: deg
    })
    pic('ic_hr', 23, 99)
    number(29, 98, 15, 'hr', data_type.HEART, align.LEFT, { invalid_image: img('hr_none') })
    hmUI.createWidget(widget.IMG_LEVEL, {
      x: 45 * C, y: 99 * C, image_length: 8, type: data_type.CAL,
      image_array: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => img('orb_' + n)), show_level: NORMAL
    })
    pic('ic_hp', 74, 98)
    number(80, 98, 15, 'hp', data_type.BATTERY, align.LEFT)
    pic('ic_gold', 42, 107)
    number(50, 107, 25, 'gold', data_type.STEP, align.CENTER_H)

    cast.burst = pic('burst_0', 0, 0)
    cast.pea = pic('pea', 0, 0)
    cast.cross = pic('cross', SPOTS[0].x - 3, SPOTS[0].y - 3)
    cast.banner = pic('banner', 60, 47)
    ;[cast.burst, cast.pea, cast.banner, cast.crown].forEach((w) => w.setProperty(hmUI.prop.VISIBLE, false))

    // Tap a number to open the matching app.
    const tap = (x, y, type) =>
      hmUI.createWidget(widget.IMG_CLICK, { x: x * C, y: y * C, w: 80, h: 56, src: img('tap'), type, show_level: NORMAL })
    tap(23, 95, data_type.HEART)
    tap(49, 104, data_type.STEP)
    tap(68, 9, data_type.WEATHER_CURRENT)

    // ---- Always-on face: lights out, the mouse naps ----
    hmUI.createWidget(widget.FILL_RECT, { x: 0, y: 0, w: 466, h: 466, color: 0x000000, show_level: AOD })
    this.time('line', 'colon_line', AOD)
    this.date('d', AOD)
    pic('sleeper', 41, 58, AOD)
    pic('zz', 72, 54, AOD)

    // If the animation fails, the still face stays, with a short message, instead of going blank.
    const giveUp = (error) => {
      hmUI.createWidget(widget.TEXT, {
        x: 103, y: 184, w: 260, h: 30, text_size: 18, color: 0xffffff,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
        text: String(error).slice(0, 40), show_level: NORMAL
      })
    }
    try {
      if (hmSetting.getScreenType() !== hmSetting.screen_type.AOD) this.play(cast, giveUp)
    } catch (error) {
      giveUp(error)
    }
  },

  play(cast, giveUp) {
    const { prop } = hmUI
    const step = hmSensor.createSensor(hmSensor.id.STEP)
    let clock = null
    let frame = 0
    let crowned = false

    // Touch a widget only when something about it changed.
    const put = (w, x, y, name) => {
      const src = name || w.name
      if (w.off !== false) w.setProperty(prop.VISIBLE, true)
      w.off = false
      if (src && src !== w.name) w.setProperty(prop.SRC, img(src))
      w.name = src
      x = Math.round(x) * C
      y = Math.round(y) * C
      if (x !== w.px || y !== w.py) w.setProperty(prop.MORE, { x, y })
      w.px = x
      w.py = y
    }
    const hide = (w) => {
      if (w.off !== true) w.setProperty(prop.VISIBLE, false)
      w.off = true
    }
    const out = (t) => 1 - (1 - t) * (1 - t) // fast start, soft landing
    const between = (v) => Math.max(0, Math.min(1, v))

    const draw = (f) => {
      const k = Math.floor((f - FIRST) / EACH) // whose turn
      const r = (f - FIRST) - k * EACH // frame within the turn
      const fighting = f >= FIRST && k < SPOTS.length
      const winning = f >= WIN && f < CALM

      // Toast: pops up, takes aim, gets hit
      SPOTS.forEach((s, i) => {
        const own = f - FIRST - i * EACH
        if (own < 0 || own > 8) return hide(cast.toasts[i])
        put(cast.toasts[i], s.x + (own === 8 ? 1 : 0), s.y + s.hide * (1 - out(between((own + 1) / 4))), own >= 7 ? 'toast_hit' : 'toast_mad')
      })
      // Crumbs, one beat after each hit
      const crumbs = f - FIRST - 9
      const last = Math.floor(crumbs / EACH)
      const puff = crumbs - last * EACH
      if (crumbs >= 0 && last < SPOTS.length && puff < 3) put(cast.burst, SPOTS[last].x, SPOTS[last].y, 'burst_' + puff)
      else hide(cast.burst)

      // Crosshair flicks to the next target
      if (fighting) {
        const to = SPOTS[k]
        const from = SPOTS[Math.max(0, k - 1)]
        const t = out(between((r - 1) / 3))
        put(cast.cross, from.x + (to.x - from.x) * t - 3, from.y + (to.y - from.y) * t - 3)
      } else hide(cast.cross)

      // One pea per toast
      if (fighting && (r === 5 || r === 6)) {
        const t = r === 5 ? 0.3 : 0.75
        put(cast.pea, MUZZLE.x + (SPOTS[k].x + 5 - MUZZLE.x) * t, MUZZLE.y + (SPOTS[k].y + 5 - MUZZLE.y) * t)
      } else hide(cast.pea)

      // The mouse
      let pose = f % 12 < 6 ? 'idle0' : 'idle1'
      let x = HERO.x
      let y = HERO.y
      if (f < 4) x -= Math.round(26 * (1 - out((f + 1) / 4))) // dashes in
      if (fighting && (r === 5 || r === 6)) pose = 'shoot'
      if (winning) {
        pose = 'cheer'
        y -= [0, 2, 3, 3, 2, 0][f % 6]
      } else if (f >= CALM && f % 17 < 2) pose = 'blink'
      put(cast.hero, x, y, 'hero_' + pose)
      if (crowned) put(cast.crown, x + 9, y - 4 + (pose === 'idle1' ? 1 : 0))
      else hide(cast.crown)

      // Enemies left, along the top
      const down = f < FIRST ? 0 : Math.min(5, Math.floor((f - FIRST + 2) / EACH))
      cast.pips.forEach((w, i) => put(w, 37 + i * 9, 6, i < down ? 'pip_0' : 'pip_1'))

      // ACE: the banner lands and the squad pops up to cheer
      if (winning) {
        const t = out(between((f - WIN + 1) / 4))
        put(cast.banner, 60 + 50 * (1 - t), 47)
        SQUAD.forEach((s, i) => {
          const up = out(between((f - WIN - i) / 4)) * between((CALM - f) / 3)
          if (up > 0) put(cast.squad[i], s.x, s.y + s.hide * (1 - up) + ((f + i * 2) % 6 < 3 ? 0 : 1))
          else hide(cast.squad[i])
        })
      } else {
        hide(cast.banner)
        cast.squad.forEach(hide)
      }
    }

    const tick = () => {
      draw(frame)
      frame = (frame + 1) % LOOP
      if (frame === 0) frame = 4 // already in position for the next round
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
      frame = 0
      crowned = step.target > 0 && step.current >= step.target // step goal reached
      clock = timer.createTimer(START_MS, FRAME_MS, guard(tick), {})
    }
    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, { resume_call: guard(start), pause_call: guard(stop) })
  },

  time(set, colon, level) {
    const font = digits(set)
    const params = { show_level: level, minute_follow: 0 }
    ;[['hour', 26], ['minute', 61]].forEach(([part, x]) => {
      params[part + '_zero'] = 1
      params[part + '_startX'] = x * C
      params[part + '_startY'] = 21 * C
      params[part + '_array'] = font
      params[part + '_space'] = 0
      params[part + '_align'] = hmUI.align.LEFT
    })
    // Shown only when the watch is set to 12-hour time.
    ;['am', 'pm'].forEach((half) => {
      params[half + '_x'] = 93 * C
      params[half + '_y'] = 22 * C
      params[half + '_sc_path'] = img(half)
      params[half + '_en_path'] = img(half)
    })
    hmUI.createWidget(hmUI.widget.IMG_TIME, params)
    hmUI.createWidget(hmUI.widget.IMG, { x: 56 * C, y: 21 * C, src: img(colon), show_level: level })
  },

  date(set, level) {
    const { widget, align } = hmUI
    const y = 14 * C
    const week = list(set + '_day', 7)
    const month = list(set + '_month', 12)
    const font = digits(set)
    hmUI.createWidget(widget.IMG_WEEK, { x: 31 * C, y, week_en: week, week_tc: week, week_sc: week, show_level: level })
    hmUI.createWidget(widget.IMG_DATE, {
      day_startX: 46 * C, day_startY: y, day_zero: 1, day_space: 0, day_align: align.LEFT,
      day_en_array: font, day_sc_array: font, day_tc_array: font, show_level: level
    })
    hmUI.createWidget(widget.IMG_DATE, {
      month_startX: 57 * C, month_startY: y, month_is_character: true, month_align: align.LEFT,
      month_en_array: month, month_sc_array: month, month_tc_array: month, show_level: level
    })
  },

  onInit() {},
  build() {
    this.initView()
  },
  onDestroy() {}
})
