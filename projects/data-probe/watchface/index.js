// Probe one field at a time so an unavailable sensor does not block the others.
const fields = [
  ['当前温度', 'WIDGET', 'WEATHER_CURRENT'],
  ['时间', 'TIME', 'hour'], ['分钟', 'TIME', 'minute'],
  ['秒', 'TIME', 'second'], ['年份', 'TIME', 'year'],
  ['月份', 'TIME', 'month'], ['日期', 'TIME', 'day'],
  ['星期', 'TIME', 'week'],
  ['电量', 'BATTERY', 'current'],
  ['步数', 'STEP', 'current'], ['步数目标', 'STEP', 'target'],
  ['热量', 'CALORIE', 'current'], ['热量目标', 'CALORIE', 'target'],
  ['最近心率', 'HEART', 'last'],
  ['距离(米)', 'DISTANCE', 'current'],
  ['今日PAI', 'PAI', 'dailypai'], ['累计PAI', 'PAI', 'totalpai'],
  ['站立次数', 'STAND', 'current'], ['站立目标', 'STAND', 'target'],
  ['燃脂时长', 'FAT_BURRING', 'current'], ['燃脂目标', 'FAT_BURRING', 'target'],
  ['血氧', 'SPO2', 'current'], ['血氧结果码', 'SPO2', 'retcode'],
  ['压力', 'STRESS', 'current'], ['佩戴状态', 'WEAR', 'current'],
  ['城市', 'WEATHER', 'getForecastWeather', ['cityName']],
  ['天气类型', 'WEATHER', 'getForecastWeather', ['forecastData', 'data', 0, 'index']],
  ['最高温', 'WEATHER', 'getForecastWeather', ['forecastData', 'data', 0, 'high']],
  ['最低温', 'WEATHER', 'getForecastWeather', ['forecastData', 'data', 0, 'low']],
  ['预报天数', 'WEATHER', 'getForecastWeather', ['forecastData', 'count']],
  ['日出小时', 'WEATHER', 'getForecastWeather', ['tideData', 'data', 0, 'sunrise', 'hour']],
  ['日出分钟', 'WEATHER', 'getForecastWeather', ['tideData', 'data', 0, 'sunrise', 'minute']],
  ['日落小时', 'WEATHER', 'getForecastWeather', ['tideData', 'data', 0, 'sunset', 'hour']],
  ['日落分钟', 'WEATHER', 'getForecastWeather', ['tideData', 'data', 0, 'sunset', 'minute']],
  ['睡眠分段数', 'SLEEP', 'getSleepStageData', ['length']]
]

WatchFace({
  onInit() {
    this.index = 0
    this.sensors = {}
    this.timerId = undefined
    this.temperature = undefined
    const img = (x, y, w, h, src) => hmUI.createWidget(hmUI.widget.IMG, {
      x, y, w, h, src: 'images/probe/' + src,
      show_level: hmUI.show_level.ONLY_NORMAL
    })
    // Display static images before accessing any sensor or optional timer API.
    this.label = img(10, 65, 172, 48, 'label_0.png')
    this.status = img(10, 225, 172, 32, 'READY.png')
    img(10, 348, 172, 30, 'hint.png')
    const glyphs = (y, rows) => {
      const result = []
      for (let i = 0; i < rows * 15; i++) {
        result.push(img(13 + (i % 15) * 11, y + Math.floor(i / 15) * 26,
          11, 26, 'char_32.png'))
      }
      return result
    }
    this.counter = glyphs(30, 1)
    this.value = glyphs(120, 4)
    this.detail = glyphs(265, 3)
    img(16, 390, 160, 62, 'next.png').addEventListener(hmUI.event.CLICK_UP, () => {
      this.index = (this.index + 1) % fields.length
      this.read()
    })
    this.read()
    // The button remains usable if timers are absent on the device firmware.
    if (typeof timer !== 'undefined' && typeof timer.createTimer === 'function') {
      try {
        this.timerId = timer.createTimer(2000, 2000, () => this.read())
      } catch (error) {
        console.log('[probe] timer unavailable: ' + String(error))
      }
    }
  },

  drawText(widgets, value) {
    // Escape non-ASCII values (e.g. city names) instead of relying on device fonts.
    const raw = String(value).replace(/[^ -~]/g, c =>
      '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4))
    let text = ''
    for (let row = 0; row < widgets.length / 15; row++) {
      const line = raw.slice(row * 15, row * 15 + 15)
      const left = Math.floor((15 - line.length) / 2)
      text += '               '.slice(0, left) + line +
        '               '.slice(0, 15 - left - line.length)
    }
    for (let i = 0; i < widgets.length; i++) {
      widgets[i].setProperty(hmUI.prop.SRC,
        'images/probe/char_' + (i < text.length ? text.charCodeAt(i) : 32) + '.png')
    }
  },

  read() {
    const field = fields[this.index]
    const name = field[1]
    const member = field[2]
    let status = 'OK'
    let value
    let detail = name + '.' + member
    try {
      if (this.temperature) this.temperature.setProperty(hmUI.prop.VISIBLE, name === 'WIDGET')
      if (name === 'WIDGET') {
        detail = 'WEATHER_CURRENT'
        if (hmUI.widget.TEXT_IMG === undefined || hmUI.data_type.WEATHER_CURRENT === undefined) {
          status = 'UNSUPPORTED'
        } else {
          if (!this.temperature) {
            const font = []
            for (let i = 0; i < 10; i++) font.push('images/probe/temp_' + i + '.png')
            this.temperature = hmUI.createWidget(hmUI.widget.TEXT_IMG, {
              x: 10, y: 140, w: 172, h: 50,
              type: hmUI.data_type.WEATHER_CURRENT,
              font_array: font, h_space: 1, align_h: hmUI.align.CENTER_H,
              negative_image: 'images/probe/temp_minus.png',
              invalid_image: 'images/probe/temp_invalid.png',
              unit_sc: 'images/probe/temp_degree.png',
              unit_en: 'images/probe/temp_degree.png',
              unit_tc: 'images/probe/temp_degree.png',
              show_level: hmUI.show_level.ONLY_NORMAL
            })
          }
          // A bound widget does not expose its value to JS; verify on screen.
          status = 'VISUAL CHECK'
          value = ''
        }
      } else if (hmSensor.id[name] === undefined) {
        status = 'UNSUPPORTED'
      } else {
        if (!this.sensors[name]) this.sensors[name] = hmSensor.createSensor(hmSensor.id[name])
        const sensor = this.sensors[name]
        if (!sensor || sensor[member] === undefined) {
          status = 'UNSUPPORTED'
        } else {
          value = field[3] ? sensor[member]() : sensor[member]
          if (field[3]) {
            for (const key of field[3]) {
              if (value === undefined || value === null) break
              value = value[key]
            }
          }
          if (value === undefined || value === null || value === '' ||
              (typeof value === 'number' && !isFinite(value))) status = 'NO DATA'
        }
      }
    } catch (error) {
      status = 'ERROR'
      detail = String(error.message || error).slice(0, 90)
    }
    this.drawText(this.counter, (this.index + 1) + ' / ' + fields.length)
    this.label.setProperty(hmUI.prop.SRC, 'images/probe/label_' + this.index + '.png')
    this.drawText(this.value, status === 'VISUAL CHECK' ? '' : status === 'OK' ? String(value) : '--')
    this.status.setProperty(hmUI.prop.SRC, 'images/probe/' + status.replace(' ', '_') + '.png')
    this.drawText(this.detail, detail)
    console.log('[probe] ' + name + '.' + member + ' ' + status + ' ' + String(value))
  },

  build() {},

  onDestroy() {
    if (this.timerId !== undefined && typeof timer !== 'undefined') timer.stopTimer(this.timerId)
    this.sensors = {}
  }
})
