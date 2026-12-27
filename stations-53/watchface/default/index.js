// 53 Stations: a traveller walks the Tokaido from Nihonbashi to Kyoto as your steps add up.
// The sky follows the hour. It rains on him in the evening if the goal is still open,
// and petals or fireworks greet him once it is reached.
const img = (name) => 'images/' + name + '.png'
const seq = (prefix, from, count) => {
  const out = []
  for (let i = 0; i < count; i++) out.push(img(prefix + (from + i)))
  return out
}
const digits = (prefix) => seq(prefix + '_', 0, 10)

// ---- Animation settings ----
const FRAME_MS = 70
const START_MS = 200 // the sky is up before he walks in
const WAKE_MS = 1300 // walking in
const RISE_MS = 900 // sun or moon
const RIM_MS = 1200 // station ticks lighting up
const POKE_MS = 1500
const RIM_PER_FRAME = 6 // tick images changed in one frame, at most

const HOME = { x: 162, y: 261 } // walker image; his feet are at (52,98) inside it
// Where hat.png sits on his head, inside the walker image. 8 px further right when he leans into the rain.
const HAT = { x: 26, y: 17 }
const ROAD_Y = 340
const RAIN = 12
const PETALS = 9
const FIREWORKS = [{ x: 52, y: 58, wait: 0 }, { x: 290, y: 52, wait: 900 }, { x: 176, y: 154, wait: 1700 }]

const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3)

// Everything that depends on the hour and the steps.
const look = (clock, step) => {
  const h = clock.hour + clock.minute / 60
  const phase = h >= 5 && h < 9.5 ? 'morning' : h >= 9.5 && h < 16.5 ? 'day' : h >= 16.5 && h < 18.5 ? 'sunset' : 'night'
  const night = phase === 'night'
  const frac = (step.current || 0) / (step.target > 0 ? step.target : 10000)
  const won = frac >= 1
  const stage = won ? 3 : Math.min(3, Math.floor(frac * 4))
  // Sun from 5:00 to 18:30, then the moon until 5:00, both on the same arc
  const p = night ? ((h + 24 - 18.5) % 24) / 10.5 : (h - 5) / 13.5
  const a = ((-74 + 148 * p) * Math.PI) / 180
  const half = night ? 60 : 48
  return {
    night,
    won,
    rain: !won && h >= 18,
    pal: phase === 'morning' || phase === 'day' ? 'l' : 'd',
    lit: Math.min(55, Math.ceil(frac * 55)),
    bodyX: Math.round(233 + 190 * Math.sin(a) - half),
    bodyY: Math.round(285 - 188 * Math.cos(a) - half),
    names: {
      sky: 'sky_' + phase,
      fuji: 'fuji_' + phase,
      mist: 'mist_' + phase,
      scene: 'scene_' + stage + '_' + (night ? 'n' : phase === 'sunset' ? 's' : 'm'),
      road: 'road_' + phase,
      slip: 'slip_' + stage,
      station: won ? 'station_done' : 'station_' + Math.min(53, Math.floor(frac * 53))
    }
  }
}

const stillPose = (s) => {
  if (s.won) return s.night ? 'cheer_lamp' : 'cheer'
  return s.rain ? 'wet_0' : s.night ? 'lamp_0' : 'walk_0'
}

// Widgets remember what they show, so they are only touched when something changes.
const put = (w, x, y, name) => {
  if (name && name !== w.name) {
    w.setProperty(hmUI.prop.SRC, img(name))
    w.name = name
  }
  if (x !== w.px || y !== w.py) {
    w.setProperty(hmUI.prop.MORE, { x, y })
    w.px = x
    w.py = y
  }
}
const show = (w, on) => {
  if (on === w.on) return
  w.setProperty(hmUI.prop.VISIBLE, on)
  w.on = on
}
const rimCode = (s, lit) => (s.pal === 'd' ? 2 : 0) + (lit ? 1 : 0)
const rimName = (s, lit, i) => 'rim_' + s.pal + (lit ? '_on_' : '_off_') + i

WatchFace({
  initView() {
    const { widget, align, data_type, show_level } = hmUI
    const NORMAL = show_level.ONLY_NORMAL
    // Zepp's samples spell this ONAL_AOD, the docs ONLY_AOD.
    const AOD = show_level.ONAL_AOD !== undefined ? show_level.ONAL_AOD : show_level.ONLY_AOD
    const clock = hmSensor.createSensor(hmSensor.id.TIME)
    const step = hmSensor.createSensor(hmSensor.id.STEP)
    // The face is built already showing this moment, so it is complete without any animation.
    const s = look(clock, step)

    const pic = (name, x, y, level) => {
      const w = hmUI.createWidget(widget.IMG, { x, y, src: img(name), show_level: level || NORMAL })
      Object.assign(w, { name, px: x, py: y, on: true })
      return w
    }
    const spare = (name, x, y) => {
      const w = pic(name, x, y)
      show(w, false)
      return w
    }

    // ---- The scenery and the traveller, back to front ----
    const ui = {}
    ui.sky = pic(s.names.sky, 0, 0)
    ui.sun = pic('sun', s.night ? 185 : s.bodyX, s.night ? 49 : s.bodyY)
    ui.moon = pic('moon', s.night ? s.bodyX : 173, s.night ? s.bodyY : 37)
    show(s.night ? ui.sun : ui.moon, false)
    ui.fuji = pic(s.names.fuji, 0, 190)
    ui.mist = pic(s.names.mist, -30, 262)
    ui.scene = pic(s.names.scene, 0, 250)
    ui.road = pic(s.names.road, 0, ROAD_Y)
    ui.glow = pic('glow', 127, 276)
    show(ui.glow, s.night || s.rain)
    ui.walker = pic(stillPose(s), HOME.x, HOME.y)
    ui.hat = spare('hat', HOME.x + HAT.x, HOME.y + HAT.y)
    ui.bang = spare('bang', 258, 262)
    ui.rain = []
    for (let i = 0; i < RAIN; i++) ui.rain.push(spare('rain_' + (i % 3), 0, 0))
    ui.petals = []
    for (let i = 0; i < PETALS; i++) ui.petals.push(spare('petal_' + (i % 4), 0, 0))
    ui.fireworks = FIREWORKS.map((f, k) => spare('fw_' + k + '_0', f.x, f.y))
    // The 53 stations around the rim
    ui.rim = []
    for (let i = 0; i < 55; i++) {
      const d = ((-142 + (i * 284) / 54) * Math.PI) / 180
      const x = Math.round(233 + 222 * Math.sin(d) - 10)
      const y = Math.round(233 - 222 * Math.cos(d) - 10)
      const tickWidget = pic(rimName(s, i < s.lit, i), x, y)
      tickWidget.code = rimCode(s, i < s.lit)
      ui.rim.push(tickWidget)
    }
    ui.slip = pic(s.names.slip, 60, 206)
    pic('tag', 364, 208)

    // ---- Time and date, one set in ink and one in cream ----
    ui.text = {}
    ;['l', 'd'].forEach((pal) => {
      ui.text[pal] = this.time('time_' + pal, 'colon_' + pal, pal, NORMAL).concat(this.date(pal, NORMAL))
      if (pal !== s.pal) ui.text[pal].forEach((w) => w.setProperty(hmUI.prop.VISIBLE, false))
    })
    ui.pal = s.pal
    const seals = seq('seal_', 1, 7)
    hmUI.createWidget(widget.IMG_WEEK, {
      x: 288, y: 64, week_en: seals, week_tc: seals, week_sc: seals, show_level: NORMAL
    })

    // ---- Live numbers ----
    const number = (x, y, w, h, set, type, side, extra) =>
      hmUI.createWidget(widget.TEXT_IMG, Object.assign({
        x, y, w, h, type, font_array: digits(set), h_space: 0, align_h: side, show_level: NORMAL
      }, extra))
    const deg = img('t_deg')
    number(366, 212, 60, 24, 't', data_type.WEATHER_CURRENT, align.CENTER_H, {
      negative_image: img('t_minus'), invalid_image: img('t_none'),
      unit_sc: deg, unit_tc: deg, unit_en: deg,
      imperial_unit_sc: deg, imperial_unit_tc: deg, imperial_unit_en: deg
    })
    pic('ic_heart', 113, 394)
    number(135, 391, 40, 24, 'v', data_type.HEART, align.LEFT, { invalid_image: img('v_none') })
    number(178, 386, 110, 32, 'n', data_type.STEP, align.CENTER_H)
    pic('ic_batt', 292, 396)
    number(319, 391, 40, 24, 'v', data_type.BATTERY, align.LEFT)
    ui.station = pic(s.names.station, 153, 418)

    // Poke the traveller. Tap a number to open the matching app.
    const poke = pic('tap', 113, 214)
    const tap = (x, y, w, h, type) =>
      hmUI.createWidget(widget.IMG_CLICK, { x, y, w, h, src: img('tap_s'), type, show_level: NORMAL })
    tap(108, 386, 68, 32, data_type.HEART)
    tap(180, 386, 106, 32, data_type.STEP)
    tap(364, 206, 64, 36, data_type.WEATHER_CURRENT)

    // ---- Always-on: thin lines on black ----
    hmUI.createWidget(widget.FILL_RECT, { x: 0, y: 0, w: 466, h: 466, color: 0x000000, show_level: AOD })
    pic('aod', 0, 0, AOD)
    this.time('line', 'line_colon', 'd', AOD)
    this.date('d', AOD)

    // If the animation fails, the still face stays, with a short message, instead of going blank.
    const giveUp = (error) => {
      hmUI.createWidget(widget.TEXT, {
        x: 103, y: 30, w: 260, h: 26, text_size: 16, color: 0xcf3f27,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
        text: String(error).slice(0, 40), show_level: NORMAL
      })
    }
    try {
      if (hmSetting.getScreenType() !== hmSetting.screen_type.AOD) this.live(ui, s, clock, step, poke, giveUp)
    } catch (error) {
      giveUp(error)
    }
  },

  live(ui, first, clockSensor, stepSensor, poke, giveUp) {
    let s = first
    let clock = null
    let born = 0
    let checked = 0
    let poked = -99999
    let turn = 0
    let roll = 0
    let rainAge = 0

    // Swap the scenery to a new hour or step stage. Sprites are handled by tick().
    const apply = (next) => {
      s = next
      Object.keys(s.names).forEach((part) => {
        const w = ui[part]
        put(w, w.px, w.py, s.names[part])
      })
      const body = s.night ? ui.moon : ui.sun
      put(body, s.bodyX, s.bodyY)
      show(body, true)
      show(s.night ? ui.sun : ui.moon, false)
      if (s.pal !== ui.pal) {
        ui.text[s.pal].forEach((w) => w.setProperty(hmUI.prop.VISIBLE, true))
        ui.text[ui.pal].forEach((w) => w.setProperty(hmUI.prop.VISIBLE, false))
        ui.pal = s.pal
      }
    }

    // Bring the rim to `count` lit ticks, changing at most `budget` of them.
    const rim = (count, budget) => {
      for (let i = 0; i < 55 && budget > 0; i++) {
        const w = ui.rim[i]
        const code = rimCode(s, i < count)
        if (w.code === code) continue
        put(w, w.px, w.py, rimName(s, i < count, i))
        w.code = code
        budget--
      }
    }

    const tick = () => {
      const now = Date.now()
      const t = now - born
      if (now - checked >= 5000) {
        checked = now
        apply(look(clockSensor, stepSensor))
      }
      turn++
      const hurt = now - poked
      const hurting = hurt < POKE_MS

      // The traveller walks in, then walks on the spot while the road moves
      const x = Math.round(-96 + (HOME.x + 96) * ease(t / WAKE_MS))
      const hop = s.won && !hurting
        ? -Math.round(Math.abs(Math.sin((now - Math.max(born, poked + POKE_MS)) / 170)) * 13)
        : 0
      const j = hurt / 500
      const jump = hurting && j < 1 ? Math.round(88 * j * (1 - j)) : 0
      let pose = stillPose(s)
      if (hurting) pose = 'ouch_' + (Math.floor(hurt / 140) % 2)
      else if (!s.won) pose = pose.slice(0, -1) + (turn % 8)
      put(ui.walker, x, HOME.y + hop - jump, pose)
      put(ui.glow, x - (HOME.x - 127), 276 + hop)
      show(ui.glow, (s.night || s.rain) && !hurting) // he drops the lantern when poked

      // His hat flies off and lands as he gets back up
      if (hurting) {
        const u = hurt / POKE_MS
        const rise = Math.max(jump, Math.round(248 * u * (1 - u)))
        put(ui.hat, x + HAT.x + (s.rain ? 8 : 0) + Math.round(12 * Math.sin(2 * Math.PI * u)), Math.max(200, HOME.y + HAT.y - rise))
        put(ui.bang, 258, hurt < 140 ? 268 : 262)
      }
      show(ui.hat, hurting)
      show(ui.bang, hurt >= 60 && hurt < 1100)

      if (!s.won && !hurting) roll = (roll + (s.rain ? 6 : 3)) % 120
      put(ui.road, -roll, ROAD_Y)
      put(ui.mist, -30 + Math.round(8 * Math.sin(now / 5200)), 262)
      put(s.night ? ui.moon : ui.sun, s.bodyX, s.bodyY + Math.round(60 * (1 - ease(t / RISE_MS))))
      rim(Math.floor(s.lit * clamp(t / RIM_MS)), RIM_PER_FRAME)

      // Rain: each streak first falls in from above the screen, then repeats
      rainAge = s.rain ? rainAge + 1 : 0
      for (let i = 0; i < RAIN; i++) {
        const fallen = rainAge * 22 - ((i * 5) % RAIN) * 31
        const on = s.rain && fallen >= 0
        if (on) {
          const y = -72 + (fallen % 372)
          put(ui.rain[i], 46 + i * 43 - Math.round(0.22 * (y + 72)), y)
        }
        show(ui.rain[i], on)
      }

      const petals = s.won && !s.night
      for (let i = 0; i < PETALS; i++) {
        if (petals) {
          const y = -16 + Math.floor((now * (0.035 + 0.006 * (i % 4)) + i * 127) % 366)
          const px = 34 + ((i * 4) % PETALS) * 48 + Math.round(14 * Math.sin(now / 900 + i))
          put(ui.petals[i], px, y, 'petal_' + ((Math.floor(turn / 4) + i) % 4))
        }
        show(ui.petals[i], petals)
      }

      for (let k = 0; k < FIREWORKS.length; k++) {
        const f = FIREWORKS[k]
        const q = ((Math.max(0, t) + f.wait) % 2600) / 2600
        const on = s.won && s.night && q < 0.85
        if (on) put(ui.fireworks[k], f.x, f.y, 'fw_' + k + '_' + Math.floor((q / 0.85) * 8))
        show(ui.fireworks[k], on)
      }
    }

    const halt = () => {
      if (clock !== null) timer.stopTimer(clock)
      clock = null
    }
    // Back to the complete still face: no stray sprite, everyone in place.
    const rest = () => {
      halt()
      poked = -99999
      const loose = [ui.hat, ui.bang].concat(ui.rain, ui.petals, ui.fireworks)
      loose.forEach((w) => show(w, false))
      put(ui.walker, HOME.x, HOME.y, stillPose(s))
      put(ui.glow, 127, 276)
      show(ui.glow, s.night || s.rain)
      put(s.night ? ui.moon : ui.sun, s.bodyX, s.bodyY)
      rim(s.lit, 55)
    }

    let failed = false
    const guard = (work) => () => {
      if (failed) return
      try {
        work()
      } catch (error) {
        failed = true
        try {
          rest()
        } catch (again) {
          halt()
        }
        giveUp(error)
      }
    }

    const start = () => {
      halt()
      born = Date.now() + START_MS
      checked = Date.now()
      poked = -99999
      rainAge = 0
      apply(look(clockSensor, stepSensor))
      rim(0, 55)
      tick() // places everything at the start of the wake before the screen is drawn
      clock = timer.createTimer(START_MS, FRAME_MS, guard(tick), {})
    }

    // Ignored while he is still walking in, or already reacting.
    poke.addEventListener(hmUI.event.CLICK_DOWN, guard(() => {
      const now = Date.now()
      if (clock !== null && now - born >= WAKE_MS && now - poked >= POKE_MS) poked = now
    }))
    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, { resume_call: guard(start), pause_call: guard(rest) })
  },

  time(set, colon, pal, level) {
    const font = digits(set)
    const params = { show_level: level, minute_follow: 0 }
    ;[['hour', 98], ['minute', 244]].forEach(([part, x]) => {
      params[part + '_zero'] = 1
      params[part + '_startX'] = x
      params[part + '_startY'] = 96
      params[part + '_array'] = font
      params[part + '_space'] = 0
      params[part + '_align'] = hmUI.align.LEFT
    })
    // Shown only when the watch is set to 12-hour time.
    ;['am', 'pm'].forEach((half) => {
      params[half + '_x'] = 376
      params[half + '_y'] = 150
      params[half + '_sc_path'] = img(half + '_' + pal)
      params[half + '_en_path'] = img(half + '_' + pal)
    })
    return [
      hmUI.createWidget(hmUI.widget.IMG_TIME, params),
      hmUI.createWidget(hmUI.widget.IMG, { x: 225, y: 96, src: img(colon), show_level: level })
    ]
  },

  date(pal, level) {
    const { widget, align } = hmUI
    const y = 63
    const week = seq('day_' + pal + '_', 1, 7)
    const month = seq('month_' + pal + '_', 1, 12)
    const font = digits('date_' + pal)
    return [
      hmUI.createWidget(widget.IMG_WEEK, { x: 138, y, week_en: week, week_tc: week, week_sc: week, show_level: level }),
      hmUI.createWidget(widget.IMG_DATE, {
        day_startX: 197, day_startY: y, day_zero: 1, day_space: -3, day_align: align.LEFT,
        day_en_array: font, day_sc_array: font, day_tc_array: font, show_level: level
      }),
      hmUI.createWidget(widget.IMG_DATE, {
        month_startX: 232, month_startY: y, month_is_character: true, month_align: align.LEFT,
        month_en_array: month, month_sc_array: month, month_tc_array: month, show_level: level
      })
    ]
  },

  onInit() {},
  build() {
    this.initView()
  },
  onDestroy() {}
})
