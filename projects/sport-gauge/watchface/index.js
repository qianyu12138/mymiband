const ROOT = 'images/'
// The dial spans -20..40°C. Outside values retain their actual reading,
// while the colour saturates at the cold/warm endpoint.
const TEMPERATURE_STOPS = [
  [-20, 0x4099ff], [-10, 0x56b8ef], [0, 0x72c8dd], [10, 0xa7d1b6],
  [20, 0xe3c174], [30, 0xf89a54], [40, 0xff6949]
]

function temperatureColor(value) {
  if (typeof value !== 'number' || !isFinite(value)) return 0x9aa7b5
  if (value <= -20) return TEMPERATURE_STOPS[0][1]
  for (let i = 1; i < TEMPERATURE_STOPS.length; i++) {
    const low = TEMPERATURE_STOPS[i - 1]
    const high = TEMPERATURE_STOPS[i]
    if (value <= high[0]) {
      const fraction = (value - low[0]) / (high[0] - low[0])
      let color = 0
      for (const shift of [16, 8, 0]) {
        const a = (low[1] >> shift) & 255
        const b = (high[1] >> shift) & 255
        color += Math.round(a + (b - a) * fraction) * Math.pow(2, shift)
      }
      return color
    }
  }
  return TEMPERATURE_STOPS[TEMPERATURE_STOPS.length - 1][1]
}

// Both layers use the same native ARC bounds, including on every refresh.
function createDial(x, y, radius, width, start, end, trackColor) {
  const bounds = {
    x, y, w: radius * 2, h: radius * 2, radius, line_width: width,
    start_angle: start, end_angle: end, show_level: hmUI.show_level.ONLY_NORMAL
  }
  hmUI.createWidget(hmUI.widget.ARC, { ...bounds, color: trackColor })
  const fill = hmUI.createWidget(hmUI.widget.ARC, { ...bounds, color: trackColor })
  return function update(fraction) {
    // At zero, paint the track colour to avoid ambiguous equal start/end angles.
    fill.setProperty(hmUI.prop.MORE, {
      ...bounds, end_angle: fraction ? Math.round(start + (end - start) * fraction) : end,
      color: fraction ? 0xff7c43 : trackColor
    })
  }
}

WatchFace({
  onInit() {
    this.sensors = {}
    this.errors = {}
    this.ticks = 0
    this.timerId = undefined
    this.image(0, 0, 192, 490, 'background.png')
    this.updateBatteryArc = createDial(16, 22, 80, 5, 202, 338, 0x25303b)
    this.batteryText = this.row(58, 40, 3, 'battery', 13, 32)
    this.dateText = this.row(18, 96, 5, 'date', [14, 14, 6, 14, 14], 34)
    this.week = this.image(83, 105, 36, 22, 'week_1.png')
    this.yearText = this.row(142, 106, 4, 'year', 8, 20)
    this.hours = this.row(17, 133, 2, 'time', 34, 78)
    this.minutes = this.row(107, 133, 2, 'time', 34, 78)
    this.updateSecondRing = createDial(60, 215, 36, 3, -90, 270, 0x222e39)
    this.seconds = this.row(80, 232, 2, 'second', 16, 38)
    this.distance = this.row(19, 320, 5, 'metric', 14, 32)
    this.steps = this.row(108, 320, 5, 'metric_small', 12, 32)
    this.low = this.temperatureLabel(18)
    this.high = this.temperatureLabel(87)
    this.temperatureRange = []
    for (let i = 0; i < 31; i++) {
      this.temperatureRange.push(hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: 52 + i, y: 371, w: 1, h: 4, color: 0x9aa7b5,
        show_level: hmUI.show_level.ONLY_NORMAL
      }))
    }
    this.weatherImage = this.image(121, 360, 53, 22, 'weather_25.png')
    this.draw(this.distance, '--')
    this.draw(this.steps, '--')
    try {
      this.city = hmUI.createWidget(hmUI.widget.TEXT, {
        x: 46, y: 459, w: 100, h: 22, text: '--', text_size: 12,
        color: 0x9aa7b5, align_h: hmUI.align.CENTER_H,
        align_v: hmUI.align.CENTER_V, show_level: hmUI.show_level.ONLY_NORMAL
      })
    } catch (error) { this.report('city widget', error) }
    try {
      const font = []
      for (let i = 0; i < 10; i++) font.push(ROOT + 'temp_' + (48 + i) + '.png')
      this.temperature = hmUI.createWidget(hmUI.widget.TEXT_IMG, {
        x: 35, y: 417, w: 122, h: 40, type: hmUI.data_type.WEATHER_CURRENT,
        font_array: font, h_space: 0, align_h: hmUI.align.CENTER_H,
        negative_image: ROOT + 'temp_45.png', invalid_image: ROOT + 'invalid.png',
        unit_sc: ROOT + 'celsius.png', unit_en: ROOT + 'celsius.png',
        unit_tc: ROOT + 'celsius.png', show_level: hmUI.show_level.ONLY_NORMAL
      })
    } catch (error) { this.report('temperature widget', error) }
    try {
      // On the Band 7 NFC, -4°C appeared at the 0°C tick. One dial degree C
      // spans 3 angular degrees. Preserve the sweep until a second reading is available.
      const temperatureOffset = -4 * 3
      this.temperaturePointer = hmUI.createWidget(hmUI.widget.IMG_POINTER, {
        src: ROOT + 'temperature_pointer.png',
        center_x: 96, center_y: 448, x: 4, y: 57,
        start_angle: -90 + temperatureOffset, end_angle: 90 + temperatureOffset,
        type: hmUI.data_type.WEATHER_CURRENT, invalid_visible: false,
        show_level: hmUI.show_level.ONLY_NORMAL
      })
    } catch (error) { this.report('temperature pointer', error) }
    this.refreshTime()
    this.refreshData()
    this.timerId = timer.createTimer(1000, 1000, () => {
      this.refreshTime()
      if (++this.ticks % 15 === 0) this.refreshData()
    })
  },

  image(x, y, w, h, file) {
    return hmUI.createWidget(hmUI.widget.IMG, {
      x, y, w, h, src: ROOT + file, show_level: hmUI.show_level.ONLY_NORMAL
    })
  },

  row(x, y, count, style, width, height) {
    const slots = []
    for (let i = 0; i < count; i++) {
      const cell = Array.isArray(width) ? width[i] : width
      slots.push(this.image(x, y, cell, height, style + '_32.png'))
      x += cell
    }
    return { slots, style, text: undefined }
  },

  temperatureLabel(x) {
    return hmUI.createWidget(hmUI.widget.TEXT, {
      x, y: 359, w: 33, h: 26, text: '--', text_size: 16,
      color: 0x9aa7b5, align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V, show_level: hmUI.show_level.ONLY_NORMAL
    })
  },

  paintTemperature(widget, value) {
    const valid = typeof value === 'number' && isFinite(value)
    widget.setProperty(hmUI.prop.TEXT, valid ? value + '°' : '--')
    widget.setProperty(hmUI.prop.COLOR, temperatureColor(value))
  },

  paintTemperatureRange(low, high) {
    const valid = typeof low === 'number' && isFinite(low) &&
      typeof high === 'number' && isFinite(high) && low <= high
    for (let i = 0; i < this.temperatureRange.length; i++) {
      const value = valid ? low + (high - low) * i / 30 : undefined
      this.temperatureRange[i].setProperty(hmUI.prop.COLOR, temperatureColor(value))
    }
  },

  draw(row, text) {
    text = String(text)
    if (row.text === text) return
    row.text = text
    for (let i = 0; i < row.slots.length; i++) {
      const code = i < text.length ? text.charCodeAt(i) : 32
      row.slots[i].setProperty(hmUI.prop.SRC, ROOT + row.style + '_' + code + '.png')
    }
  },

  sensor(name) {
    if (!this.sensors[name]) this.sensors[name] = hmSensor.createSensor(hmSensor.id[name])
    return this.sensors[name]
  },

  report(key, error) {
    if (this.errors[key]) return
    this.errors[key] = true
    console.log('[sport-gauge] ' + key + ': ' + String(error))
  },

  refreshTime() {
    try {
      const time = this.sensor('TIME')
      const pad = value => ('0' + value).slice(-2)
      this.draw(this.hours, pad(time.hour))
      this.draw(this.minutes, pad(time.minute))
      this.draw(this.seconds, pad(time.second))
      this.updateSecondRing(time.second / 60)
      this.draw(this.dateText, pad(time.month) + '.' + pad(time.day))
      this.draw(this.yearText, time.year)
      this.week.setProperty(hmUI.prop.SRC, ROOT + 'week_' + time.week + '.png')
    } catch (error) { this.report('time', error) }
  },

  refreshData() {
    try {
      const value = this.sensor('BATTERY').current
      if (typeof value === 'number' && isFinite(value)) {
        this.updateBatteryArc(Math.max(0, Math.min(100, Math.round(value))) / 100)
        this.draw(this.batteryText, ('   ' + Math.round(value)).slice(-3))
      }
    } catch (error) { this.report('battery', error) }
    try {
      const value = this.sensor('STEP').current
      this.draw(this.steps, typeof value === 'number' && isFinite(value) && value >= 0 ? Math.min(99999, Math.floor(value)) : '--')
    } catch (error) { this.report('steps', error) }
    try {
      const value = this.sensor('DISTANCE').current
      // The legacy DISTANCE sensor returns meters; show kilometers.
      this.draw(this.distance, typeof value === 'number' && isFinite(value) && value >= 0 ? (value / 1000).toFixed(2) : '--')
    } catch (error) { this.report('distance', error) }
    try {
      const data = this.sensor('WEATHER').getForecastWeather()
      if (this.city) this.city.setProperty(hmUI.prop.TEXT, data.cityName || '--')
      const today = data.forecastData && data.forecastData.data && data.forecastData.data[0]
      if (!today) {
        this.paintTemperature(this.low, undefined)
        this.paintTemperature(this.high, undefined)
        this.paintTemperatureRange(undefined, undefined)
        this.weatherImage.setProperty(hmUI.prop.SRC, ROOT + 'weather_25.png')
        return
      }
      this.paintTemperature(this.low, today.low)
      this.paintTemperature(this.high, today.high)
      this.paintTemperatureRange(today.low, today.high)
      const index = typeof today.index === 'number' && today.index >= 0 && today.index <= 28 ? today.index : 25
      this.weatherImage.setProperty(hmUI.prop.SRC, ROOT + 'weather_' + index + '.png')
    } catch (error) {
      this.paintTemperature(this.low, undefined)
      this.paintTemperature(this.high, undefined)
      this.paintTemperatureRange(undefined, undefined)
      this.report('weather', error)
    }
  },

  build() {},

  onDestroy() {
    if (this.timerId !== undefined) timer.stopTimer(this.timerId)
    this.sensors = {}
  }
})
