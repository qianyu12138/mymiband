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
 hmUI:{widget:{IMG:1,TEXT:2,TEXT_IMG:3,IMG_POINTER:4,FILL_RECT:6,ARC:7},data_type:{WEATHER_CURRENT:11},prop:{SRC:'src',TEXT:'text',COLOR:'color',MORE:'more'},align:{LEFT:0,CENTER_H:1,CENTER_V:2},show_level:{ONLY_NORMAL:1},
 createWidget(type,config){if(config.src)asset(config.src);if(config.font_array)config.font_array.forEach(asset);const widget={type,config,setProperty(key,value){if(key==='src')asset(value);if(key==='more')this.config={...value};else this.config[key]=value}};widgets.push(widget);return widget}},
 timer:{createTimer(delay,period,fn){assert.equal(period,1000);tick=fn;return 0},stopTimer(id){assert.equal(id,0);stopped=true}}};
vm.runInNewContext(fs.readFileSync(path.join(root,'build/watchface/index.js'),'utf8'), context);
face.onInit();
assert.equal(face.hours.text,'23'); assert.equal(face.minutes.text,'59');
assert.equal(face.seconds.text,'59');assert.equal(face.distance.text,'3.42');
assert.equal(face.steps.text,'99999');assert.equal(face.low.config.text,'-12°');assert.equal(face.high.config.text,'0°');
assert.equal(face.high.config.color,0x72c8dd);
assert.equal(face.temperatureRange[30].config.color,face.high.config.color);
assert.equal(face.temperatureRange[0].config.color,face.low.config.color);
assert(face.temperatureRange.every(w=>(w.config.color & 255) > (w.config.color >> 16)));
forecast={forecastData:{data:[{low:0,high:20,index:3}]}};
face.refreshData();
assert.equal(face.temperatureRange[15].config.color,0xa7d1b6);
assert.equal(face.temperatureRange[30].config.color,0xe3c174);
const [batteryTrack,batteryFill,secondTrack,secondFill]=widgets.filter(w=>w.type===7);
function checkArc(track,fill,end,color){
  for(const key of ['x','y','w','h','radius','line_width','start_angle']){
    assert.equal(fill.config[key],track.config[key],key);
  }
  assert.equal(fill.config.end_angle,end);
  assert.equal(fill.config.color,color);
}
assert.equal(face.batteryText.text,'100');
checkArc(batteryTrack,batteryFill,338,0xff7c43);
checkArc(secondTrack,secondFill,264,0xff7c43);
assert.equal(face.temperature.config.type,11);assert(!('text' in face.temperature.config));
assert.equal(face.temperaturePointer.type,4);
assert.equal(face.temperaturePointer.config.type,face.temperature.config.type);
assert.equal(face.temperaturePointer.config.invalid_visible,false);
// Reuse the native progress seen on the user's band at -4°C (formerly the 0°C mark).
const pointer = face.temperaturePointer.config;
const observedProgress = (0 - (-20)) / 60;
const calibratedAngle = pointer.start_angle + observedProgress * (pointer.end_angle - pointer.start_angle);
assert.equal(calibratedAngle,-42); // -4°C on the printed semicircle (noon = 0°).
assert.equal(pointer.end_angle - pointer.start_angle,180);
assert(!('angle' in face.temperaturePointer.config));
sensors.TIME.second=0;sensors.TIME.minute=0;sensors.TIME.hour=0;sensors.TIME.day=1;sensors.TIME.month=1;sensors.TIME.year=2027;
tick();assert.equal(face.hours.text,'00');assert.equal(face.minutes.text,'00');assert.equal(face.seconds.text,'00');assert.equal(face.dateText.text,'01.01');assert.equal(face.yearText.text,'2027');
sensors.BATTERY.current=0;sensors.STEP.current=0;sensors.DISTANCE.current=0;forecast={cityName:'',forecastData:{data:[]}};
face.refreshData();assert.equal(face.batteryText.text,'  0');assert.equal(face.steps.text,'0');assert.equal(face.distance.text,'0.00');assert.equal(face.low.config.text,'--');assert.equal(face.high.config.text,'--');assert.equal(face.city.config.text,'--');
assert(face.weatherImage.config.src.endsWith('weather_25.png'));
assert(face.temperatureRange.every(w=>w.config.color===0x9aa7b5));
checkArc(batteryTrack,batteryFill,338,batteryTrack.config.color);
checkArc(secondTrack,secondFill,270,secondTrack.config.color);
for(let second=1;second<60;second++){
  sensors.TIME.second=second;tick();
  checkArc(secondTrack,secondFill,-90+6*second,0xff7c43);
}
sensors.BATTERY.current=47;face.refreshData();
checkArc(batteryTrack,batteryFill,266,0xff7c43);
assert.equal(widgets.filter(w=>w.type===7).length,4);
face.onDestroy();assert(stopped);
console.log('PASS: packaged entry, 100%/0% battery, midnight rollover, meters→km, 5-digit steps, negative/zero temperature, missing weather, bound current temperature, asset paths and timer cleanup');
