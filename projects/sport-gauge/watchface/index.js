const ROOT = 'images/'
const INK = 0xeef1f4

WatchFace({
  onInit() {
    this.sensors = {}
    this.errors = {}
    this.ticks = 0
    this.timerId = undefined
    this.image(0, 0, 192, 490, 'background.png')
    this.batteryArc = this.image(0, 0, 192, 82, 'battery_arc_0.png')
    this.image(99, 40, 54, 32, 'battery_label.png')
    this.batteryText = this.row(58, 40, 3, 'battery', 13, 32)
    this.dateText = this.row(18, 96, 5, 'date', 14, 34)
    this.week = this.image(99, 100, 36, 22, 'week_1.png')
    this.yearText = this.row(146, 104, 4, 'year', 7, 18)
    this.hours = this.row(17, 133, 2, 'time', 34, 78)
    this.minutes = this.row(107, 133, 2, 'time', 34, 78)
    this.secondRing = this.image(60, 215, 72, 72, 'second_ring_0.png')
    this.seconds = this.row(80, 232, 2, 'second', 16, 38)
    this.distance = this.row(19, 320, 5, 'metric', 14, 32)
    this.steps = this.row(108, 320, 5, 'metric_small', 12, 32)
    this.low = this.row(18, 359, 4, 'low', 8, 26)
    this.high = this.row(87, 359, 4, 'high', 8, 26)
    this.weatherImage = this.image(121, 360, 53, 22, 'weather_25.png')
    this.draw(this.distance, '--')
    this.draw(this.steps, '--')
    this.draw(this.low, '--')
    this.draw(this.high, '--')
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
    for (let i = 0; i < count; i++) slots.push(this.image(x + i * width, y, width, height, style + '_32.png'))
    return { slots, style, text: undefined }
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
      this.secondRing.setProperty(hmUI.prop.SRC, ROOT + 'second_ring_' + time.second + '.png')
      this.draw(this.dateText, pad(time.month) + '.' + pad(time.day))
      this.draw(this.yearText, time.year)
      this.week.setProperty(hmUI.prop.SRC, ROOT + 'week_' + time.week + '.png')
    } catch (error) { this.report('time', error) }
  },

  refreshData() {
    try {
      const value = this.sensor('BATTERY').current
      if (typeof value === 'number' && isFinite(value)) {
        this.batteryArc.setProperty(hmUI.prop.SRC, ROOT + 'battery_arc_' + Math.max(0, Math.min(100, Math.round(value))) + '.png')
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
        this.draw(this.low, '--'); this.draw(this.high, '--')
        this.weatherImage.setProperty(hmUI.prop.SRC, ROOT + 'weather_25.png')
        return
      }
      this.draw(this.low, typeof today.low === 'number' && isFinite(today.low) ? today.low + '°' : '--')
      this.draw(this.high, typeof today.high === 'number' && isFinite(today.high) ? today.high + '°' : '--')
      const index = typeof today.index === 'number' && today.index >= 0 && today.index <= 28 ? today.index : 25
      this.weatherImage.setProperty(hmUI.prop.SRC, ROOT + 'weather_' + index + '.png')
    } catch (error) { this.report('weather', error) }
  },

  build() {},

  onDestroy() {
    if (this.timerId !== undefined) timer.stopTimer(this.timerId)
    this.sensors = {}
  }
})
