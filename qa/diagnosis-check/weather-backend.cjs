'use strict';
const s=require('../independent-codex/session.cjs');module.exports=async()=>{
 await require('../profile-fix/backend.cjs')();
 ({default:s.Area}=await s.importFile('backend/src/models/CultivationArea.js'));
 const app=s.server.listeners('request')[0],tail=app.router.stack.splice(-2);
 app.router.stack=app.router.stack.filter(x=>x.route?.path!=='/api/weather/overview');
 const old=s.allowed;s.allowed=(m,p)=>old(m,p.split('?')[0])||m==='GET'&&(/^\/api\/weather\/(?:forecast|overview|popular-locations|geocode|area\/[^/]+)$/.test(p.split('?')[0])||p.split('?')[0]==='/api/cultivation-areas');
 app.use('/api/weather',(await s.importFile('backend/src/routes/weatherRoutes.js')).default);
 app.use('/api/cultivation-areas',(await s.importFile('backend/src/routes/cultivationArea.routes.js')).default);
 app.router.stack.push(...tail);
 s.latch=()=>{let release;return {promise:new Promise(r=>release=r),release:()=>release()};};
 s.wait=async g=>{let t;try{await Promise.race([g.promise,new Promise((_,r)=>t=setTimeout(()=>r(Error('WEATHER_LATCH_TIMEOUT')),10000))]);}finally{clearTimeout(t);}};
 let n=0;s.fixture=async()=>{const user=await s.createTestUser(),token=s.createToken(user),areas=[];for(const [i,lat]of [[0,11.31],[1,12.67]])areas.push(await s.Area.create({user:user._id,name:'QA Weather '+(++n),cropType:'rice',areaSize:1,areaUnit:'ha',location:i?'Dak Lak':'Tay Ninh',currentStage:'growing',latitude:lat,longitude:106+i}));return {user,token,area:areas[0],areaB:areas[1]};};
 process.env.OPENWEATHER_API_KEY='synthetic-weather-key';process.env.TZ='UTC';
 s.providerCalls=[];s.providerMode={};const axios=s.br('axios');
 s.providerCurrent=(lat=11.31)=>({dt:1792432800,main:{temp:lat===12.67?31:26,feels_like:28,humidity:70,pressure:1008},wind:{speed:5},weather:[{description:'QA provider clear',icon:'01d'}],sys:{sunrise:1792364400,sunset:1792407600}});
 s.providerForecast=()=>({list:Array.from({length:40},(_,i)=>{const dt=1792432800+i*10800;return {dt,dt_txt:new Date(dt*1000).toISOString().replace('T',' ').slice(0,19),main:{temp:27,temp_min:24,temp_max:32,humidity:70},wind:{speed:5},pop:0.2,weather:[{description:'QA forecast',icon:'02d'}]};})});
 axios.defaults.adapter=async config=>{
  const u=new URL(config.url),kind=u.pathname.endsWith('/weather')?'current':u.pathname.endsWith('/forecast')?'forecast':u.hostname==='nominatim.openstreetmap.org'?'search':'geo';
  s.assert.ok(['api.openweathermap.org','nominatim.openstreetmap.org'].includes(u.hostname),'Undeclared provider');
  s.providerCalls.push({case:s.current?.id,kind,lat:config.params?.lat,lon:config.params?.lon,units:config.params?.units,lang:config.params?.lang,timeout:config.timeout});
  const mode=s.providerMode[kind];if(mode?.gate){mode.seen?.release();await mode.gate.promise;}
  if(mode?.error){const e=new axios.AxiosError('SYNTHETIC_PROVIDER_SECRET_MARKER',mode.error==='timeout'?'ECONNABORTED':'ERR_BAD_RESPONSE',config);if(typeof mode.error==='number')e.response={status:mode.error,data:{message:'SYNTHETIC_PROVIDER_SECRET_MARKER'}};throw e;}
  let data=mode?.data;if(data===undefined){if(kind==='current')data=s.providerCurrent(Number(config.params.lat));if(kind==='forecast')data=s.providerForecast();if(kind==='geo')data=[];if(kind==='search')data=[{lat:'11.31',lon:'106.08',display_name:'QA Search, Vietnam',name:'QA Search',address:{state:'QA Province',country_code:'vn'}}];}
  return {data:structuredClone(data),status:200,statusText:'OK',headers:{},config};
 };
 s.run=(id,expected,fn)=>s.caseRun('WEATHER-'+id,'Real weather router/protect/controller/service, Axios adapter boundary, isolated MongoDB','HTTP + provider call/DB checks; browser includes UI + handler completion + pageerror',expected,async()=>{s.providerMode={};return fn();});
 s.weather=await s.importFile('backend/src/services/weatherService.js');s.advisory=await s.importFile('backend/src/services/weatherAdvisoryService.js');
 (await s.importFile('backend/node_modules/axios/index.js')).default.defaults.adapter=axios.defaults.adapter;
 s.audit.environment.weather={providerBoundary:'Axios adapter, real service/controller',externalRequests:0,serverTimezone:'UTC',cache:'No data cache implemented; only target preferences'};
};
