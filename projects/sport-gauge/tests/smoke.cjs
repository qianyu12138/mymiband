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
 hmUI:{widget:{IMG:1,TEXT:2,TEXT_IMG:3,IMG_POINTER:4,ARC_PROGRESS:5,FILL_RECT:6},data_type:{WEATHER_CURRENT:11},prop:{SRC:'src',TEXT:'text',COLOR:'color'},align:{CENTER_H:1,CENTER_V:2,LEFT:3},show_level:{ONLY_NORMAL:1},
 createWidget(type,config){if(config.src)asset(config.src);if(config.font_array)config.font_array.forEach(asset);const widget={type,config,setProperty(key,value){if(key==='src')asset(value);this.config[key]=value}};widgets.push(widget);return widget}},
 timer:{createTimer(delay,period,fn){assert.equal(period,1000);tick=fn;return 0},stopTimer(id){assert.equal(id,0);stopped=true}}};
vm.runInNewContext(fs.readFileSync(path.join(root,'build/watchface/index.js'),'utf8'), context);
face.onInit();
assert.equal(face.hours.text,'23'); assert.equal(face.minutes.text,'59');
assert.equal(face.seconds.text,'59');assert.equal(face.distance.text,'3.42');
assert.equal(face.steps.text,'99999');assert.equal(face.low.config.text,'-12°');assert.equal(face.high.config.text,'0°');
assert.equal(face.high.config.color,0x72c8dd);
const dial=widgets.filter(w=>w.type===5);
assert.equal(dial.length,30);assert.notEqual(dial[0].config.color,dial[29].config.color);
for(const [low,high,lowColor,highColor] of [[-30,50,0x4099ff,0xff6949],[0,10,0x72c8dd,0xa7d1b6],[20,20,0xe3c174,0xe3c174]]){
 forecast={forecastData:{data:[{low,high,index:3}]}};face.refreshData();
 assert.equal(face.low.config.color,lowColor);assert.equal(face.high.config.color,highColor);
 assert.equal(face.temperatureRange[0].config.color,lowColor);assert.equal(face.temperatureRange[30].config.color,highColor);
}
forecast={forecastData:{data:[{low:10,high:0}]}};face.refreshData();
assert(face.temperatureRange.every(w=>w.config.color===0x9aa7b5));
assert.equal(face.batteryText.text,'100');assert(face.batteryArc.config.src.endsWith('battery_arc_100.png'));
assert.equal(face.temperature.config.type,11);assert(!('text' in face.temperature.config));
assert.equal(face.temperaturePointer.type,4);
assert.equal(face.temperaturePointer.config.type,face.temperature.config.type);
assert.equal(face.temperaturePointer.config.invalid_visible,false);
assert.equal(face.temperaturePointer.config.start_angle,-90);
assert.equal(face.temperaturePointer.config.end_angle,90);
assert(!('angle' in face.temperaturePointer.config));
sensors.TIME.second=0;sensors.TIME.minute=0;sensors.TIME.hour=0;sensors.TIME.day=1;sensors.TIME.month=1;sensors.TIME.year=2027;
tick();assert.equal(face.hours.text,'00');assert.equal(face.minutes.text,'00');assert.equal(face.seconds.text,'00');assert.equal(face.dateText.text,'01.01');assert.equal(face.yearText.text,'2027');
sensors.BATTERY.current=0;sensors.STEP.current=0;sensors.DISTANCE.current=0;forecast={cityName:'',forecastData:{data:[]}};
face.refreshData();assert.equal(face.batteryText.text,'  0');assert.equal(face.steps.text,'0');assert.equal(face.distance.text,'0.00');assert.equal(face.low.config.text,'--');assert.equal(face.high.config.text,'--');assert.equal(face.city.config.text,'--');
assert.equal(face.low.config.color,0x9aa7b5);assert(face.temperatureRange.every(w=>w.config.color===0x9aa7b5));
assert(face.weatherImage.config.src.endsWith('weather_25.png'));
face.onDestroy();assert(stopped);
console.log('PASS: packaged entry, 100%/0% battery, midnight rollover, meters→km, 5-digit steps, negative/zero temperature, missing weather, bound current temperature, asset paths and timer cleanup');
