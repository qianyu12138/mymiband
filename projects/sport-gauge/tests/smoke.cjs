// Execute the packaged entry against a device API harness, including missing data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const sensors = {
  TIME: {hour:23,minute:59,second:59,year:2026,month:12,day:31,week:4},
  BATTERY: {current:100}, STEP: {current:99999}, DISTANCE:{current:3420},
  WEATHER: {getForecastWeather(){return forecast}}
};
let forecast = {cityName:'北京',forecastData:{data:[{low:-12,high:0,index:3}]}};
let face, tick, stopped=false;
const widgets=[];
function asset(file){assert(fs.existsSync(path.join(root,'assets/l66',file)), 'Missing asset: '+file)}
const context={console:{log(){}}, __$$hmAppManager$$__:{currentApp:{current:{}}},
 DeviceRuntimeCore:{WatchFace(f){face=f;return f}},
 hmSensor:{id:new Proxy({}, {get:(_,key)=>key}),createSensor(id){return sensors[id]}},
 hmUI:{widget:{IMG:1,TEXT:2,TEXT_IMG:3},data_type:{WEATHER_CURRENT:11},prop:{SRC:'src',TEXT:'text'},align:{CENTER_H:1,CENTER_V:2},show_level:{ONLY_NORMAL:1},
 createWidget(type,config){if(config.src)asset(config.src);if(config.font_array)config.font_array.forEach(asset);const widget={type,config,setProperty(key,value){if(key==='src')asset(value);this.config[key]=value}};widgets.push(widget);return widget}},
 timer:{createTimer(delay,period,fn){assert.equal(period,1000);tick=fn;return 0},stopTimer(id){assert.equal(id,0);stopped=true}}};
vm.runInNewContext(fs.readFileSync(path.join(root,'build/watchface/index.js'),'utf8'), context);
face.onInit();
assert.equal(face.hours.text,'23'); assert.equal(face.minutes.text,'59');
assert.equal(face.seconds.text,'59');assert.equal(face.distance.text,'3.42');
assert.equal(face.steps.text,'99999');assert.equal(face.low.text,'-12°');assert.equal(face.high.text,'0°');
assert.equal(face.batteryText.text,'100');assert(face.batteryArc.config.src.endsWith('battery_arc_100.png'));
assert.equal(face.temperature.config.type,11);assert(!('text' in face.temperature.config));
sensors.TIME.second=0;sensors.TIME.minute=0;sensors.TIME.hour=0;sensors.TIME.day=1;sensors.TIME.month=1;sensors.TIME.year=2027;
tick();assert.equal(face.hours.text,'00');assert.equal(face.minutes.text,'00');assert.equal(face.seconds.text,'00');assert.equal(face.dateText.text,'01.01');assert.equal(face.yearText.text,'2027');
sensors.BATTERY.current=0;sensors.STEP.current=0;sensors.DISTANCE.current=0;forecast={cityName:'',forecastData:{data:[]}};
face.refreshData();assert.equal(face.batteryText.text,'  0');assert.equal(face.steps.text,'0');assert.equal(face.distance.text,'0.00');assert.equal(face.low.text,'--');assert.equal(face.high.text,'--');assert.equal(face.city.config.text,'--');
assert(face.weatherImage.config.src.endsWith('weather_25.png'));
face.onDestroy();assert(stopped);
console.log('PASS: packaged entry, 100%/0% battery, midnight rollover, meters→km, 5-digit steps, negative/zero temperature, missing weather, bound current temperature, asset paths and timer cleanup');
