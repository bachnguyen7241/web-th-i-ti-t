const $=s=>document.querySelector(s), LS=localStorage;
const read=(k,d)=>{try{return JSON.parse(LS.getItem(k))??d}catch{return d}};
const write=(k,v)=>LS.setItem(k,JSON.stringify(v));
const WMO={0:['☀️','Trời quang'],1:['🌤️','Ít mây'],2:['⛅','Mây rải rác'],3:['☁️','Nhiều mây'],45:['🌫️','Sương mù'],48:['🌫️','Sương giá'],51:['🌦️','Mưa phùn nhẹ'],53:['🌦️','Mưa phùn'],55:['🌧️','Mưa phùn dày'],61:['🌧️','Mưa nhẹ'],63:['🌧️','Mưa vừa'],65:['🌧️','Mưa to'],80:['🌦️','Mưa rào nhẹ'],81:['🌧️','Mưa rào'],82:['⛈️','Mưa rào lớn'],95:['⛈️','Dông'],96:['⛈️','Dông, mưa đá'],99:['⛈️','Dông mạnh']};
const wmo=c=>WMO[c]||WMO[Object.keys(WMO).filter(k=>k<=c).pop()]||['🌡️','Không rõ'];
const DAYS=['CN','T2','T3','T4','T5','T6','T7'];
let place={name:'Hải Phòng',lat:20.86,lon:106.68}, data=null;

function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),2400)}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}

/* ===== API ===== */
async function geocode(q){
  const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=vi`);
  const j=await r.json(); if(!j.results?.length) throw new Error('Không tìm thấy thành phố "'+q+'".');
  const p=j.results[0]; return {name:p.name+(p.country?', '+p.country:''),lat:p.latitude,lon:p.longitude};
}
async function load(p){
  $('#status').textContent='Đang tải dữ liệu thời tiết…';
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&timezone=auto`;
    const r=await fetch(u); if(!r.ok) throw 0; data=await r.json(); place=p; render(); $('#status').textContent='';
  }catch{$('#status').textContent='Không tải được dữ liệu. Kiểm tra kết nối mạng rồi thử lại.'}
}

/* ===== Render ===== */
function render(){
  const c=data.current,d=data.daily,[ic,tx]=wmo(c.weather_code);
  $('#cityName').textContent=place.name; $('#temp').textContent=Math.round(c.temperature_2m);
  $('#desc').textContent=tx;
  $('#feels').textContent='Cảm giác: '+Math.round(c.apparent_temperature)+'°C';
  $('#range').textContent=`Cao/Thấp: ${Math.round(d.temperature_2m_max[0])}° / ${Math.round(d.temperature_2m_min[0])}°`;
  $('#upd').textContent='Cập nhật: '+c.time.slice(11,16);
  $('#hum').textContent=c.relative_humidity_2m+'%'; $('#wind').textContent=Math.round(c.wind_speed_10m)+' km/h';
  $('#uv').textContent=Math.round(d.uv_index_max[0]); $('#rain').textContent=(d.precipitation_probability_max[0]??0)+'%';
  const rainy=c.weather_code>=51, sky=!c.is_day?'night':rainy?'rain':c.temperature_2m>=33?'hot':'day';
  $('#now').dataset.sky=sky;
  const h=$('#hours'); h.replaceChildren(); const i0=data.hourly.time.findIndex(t=>t>=c.time);
  for(let i=i0;i<i0+24&&i<data.hourly.time.length;i++){
    const li=el('li','card hover'); li.append(el('div','lo',data.hourly.time[i].slice(11,16)),el('span','ico',wmo(data.hourly.weather_code[i])[0]),el('div','hi',Math.round(data.hourly.temperature_2m[i])+'°'),el('div','lo','💧'+(data.hourly.precipitation_probability[i]??0)+'%'));
    li.style.animation=`rise .5s ${(i-i0)*.03}s both`; h.append(li);
  }
  const dl=$('#days'); dl.replaceChildren();
  d.time.forEach((t,i)=>{
    const li=el('li','card hover reveal'); const dt=new Date(t);
    li.append(el('div','lo',i?DAYS[dt.getDay()]+' '+dt.getDate()+'/'+(dt.getMonth()+1):'Hôm nay'),el('span','ico',wmo(d.weather_code[i])[0]),el('div','hi',Math.round(d.temperature_2m_max[i])+'°'),el('div','lo',Math.round(d.temperature_2m_min[i])+'°'),el('div','lo',wmo(d.weather_code[i])[1]));
    dl.append(li); io.observe(li);
  });
  botSay('Xin chào! '+advice('tổng quan')+'\nBạn có thể hỏi mình về trang phục, mưa, chống nắng, giờ đẹp để ra ngoài hoặc dự báo ngày mai.',true); renderFav();
}

/* ===== Scroll reveal ===== */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.reveal').forEach(n=>io.observe(n));

/* ===== Search ===== */
$('#searchForm').addEventListener('submit',async e=>{e.preventDefault();
  try{await load(await geocode($('#q').value.trim()));$('#q').value=''}catch(er){$('#status').textContent=er.message}});

/* ===== AI assistant (gợi ý thông minh dựa trên dữ liệu thời tiết) ===== */
const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const fmtDay=dt=>DAYS[dt.getDay()]+' '+dt.getDate()+'/'+(dt.getMonth()+1);
function ctx(){
  const c=data.current,h=data.hourly,d=data.daily,i0=Math.max(0,h.time.findIndex(t=>t>=c.time));
  const idx=Array.from({length:24},(_,k)=>i0+k).filter(i=>i<h.time.length);
  return {c,h,d,idx,t:Math.round(c.apparent_temperature),temp:Math.round(c.temperature_2m),hum:c.relative_humidity_2m,
    pr:d.precipitation_probability_max[0]||0,uv:Math.round(d.uv_index_max[0]),w:Math.round(c.wind_speed_10m),
    maxT:Math.round(d.temperature_2m_max[0]),minT:Math.round(d.temperature_2m_min[0]),
    rainSoon:Math.max(0,...idx.slice(0,6).map(i=>h.precipitation_probability[i]||0))};
}
function bestHour(X){
  let best=null;
  X.idx.forEach(i=>{const hr=+X.h.time[i].slice(11,13);if(hr<5||hr>21)return;
    const p=X.h.precipitation_probability[i]||0,tp=X.h.temperature_2m[i],sc=p+Math.abs(tp-25)*4;
    if(!best||sc<best.sc)best={sc,time:X.h.time[i].slice(11,16),tp:Math.round(tp),p}});
  return best;
}
function advice(raw){
  if(!data) return 'Mình đang chờ dữ liệu thời tiết, bạn thử lại sau giây lát nhé.';
  const q=norm(raw),X=ctx(),{c,d,t,temp,hum,pr,uv,w,maxT,minT,rainSoon}=X,city=place.name.split(',')[0];
  const rainy=c.weather_code>=51||rainSoon>=50||pr>=60, tx=wmo(c.weather_code)[1].toLowerCase(), best=bestHour(X);
  const feel=t<=15?'khá lạnh':t<=22?'mát mẻ':t<=28?'dễ chịu':t<=33?'nóng':'rất nóng';

  if(/\b(xin chao|chao|hello|hi|alo)\b/.test(q)) return `Chào bạn! Mình là trợ lý thời tiết của ${city}. Bạn muốn hỏi về trang phục, mưa, chống nắng hay kế hoạch ra ngoài?`;
  if(/cam on|thanks|tuyet voi/.test(q)) return 'Rất vui được giúp bạn! Cần gì thêm cứ hỏi mình nhé 😊';

  if(/ngay mai|\bmai\b/.test(q)){
    const i=1,tp=Math.round(d.temperature_2m_max[i]),lo=Math.round(d.temperature_2m_min[i]),p=d.precipitation_probability_max[i]||0;
    return `Ngày mai ở ${city}: ${wmo(d.weather_code[i])[1].toLowerCase()}, ${lo}–${tp}°C, khả năng mưa ${p}%, UV ${Math.round(d.uv_index_max[i])}.\n${p>=50?'Nên chuẩn bị ô hoặc áo mưa.':tp>=33?'Trời khá nóng, nhớ mang đủ nước.':'Thời tiết ổn, bạn yên tâm lên kế hoạch.'}`;
  }
  if(/tuan|7 ngay|may ngay|cuoi tuan|sap toi/.test(q)){
    const days=d.time.map((tm,i)=>({dt:new Date(tm),max:Math.round(d.temperature_2m_max[i]),min:Math.round(d.temperature_2m_min[i]),pr:d.precipitation_probability_max[i]||0}));
    const wet=days.filter(x=>x.pr>=50),hot=days.reduce((a,b)=>b.max>a.max?b:a),dry=days.reduce((a,b)=>b.pr<a.pr?b:a);
    return `7 ngày tới: nhiệt độ từ ${Math.min(...days.map(x=>x.min))}° đến ${Math.max(...days.map(x=>x.max))}°C.\n${wet.length?'Có khả năng mưa: '+wet.map(x=>fmtDay(x.dt)).join(', ')+'.':'Gần như không có ngày mưa đáng kể.'}\nNóng nhất: ${fmtDay(hot.dt)} (${hot.max}°C). Ít mưa nhất: ${fmtDay(dry.dt)} (${dry.pr}%).`;
  }
  if(/khi nao|luc nao|may gio|gio nao|thoi diem|khung gio/.test(q))
    return best?`Khung giờ dễ chịu nhất sắp tới là khoảng ${best.time} (${best.tp}°C, khả năng mưa ${best.p}%).${uv>=6?'\nUV cao vào 10h–15h, bạn nên tránh giờ này.':''}`:'Trong 24 giờ tới chưa có khung giờ thật sự lý tưởng, bạn nên theo dõi mục dự báo theo giờ.';
  if(/mac|trang phuc|quan ao/.test(q)||(/\bao\b/.test(q)&&!/ao mua/.test(q)))
    return `${t>=33?`Cảm giác ${t}°C, rất nóng: chọn đồ cotton hoặc linen mỏng, màu sáng, đội mũ rộng vành.`:t>=25?`Cảm giác ${t}°C, ấm áp: áo thun, quần nhẹ và giày thoáng là đủ.`:t>=17?`Cảm giác ${t}°C, mát: áo dài tay mỏng hoặc áo khoác nhẹ.`:`Cảm giác ${t}°C, lạnh: mặc nhiều lớp, thêm khăn và áo ấm.`}${rainy?'\nCó thể mưa, nên mang theo áo mưa hoặc ô gấp.':''}`;
  if(/mua|\bo\b|\bdu\b/.test(q))
    return rainy?`Khả năng mưa hôm nay ${pr}%${rainSoon>=50?`, và ${rainSoon}% trong vài giờ tới`:''}. Bạn nên mang ô hoặc áo mưa.`:`Khả năng mưa chỉ ${pr}%, bạn có thể không cần mang ô. ${rainSoon>=30?'Tuy vậy vài giờ tới vẫn có chút mây mưa, mang ô gấp cho chắc.':''}`;
  if(/chay|tap|the duc|dap xe|bong|boi/.test(q))
    return rainy||t>=34||w>35?`Điều kiện chưa lý tưởng để tập ngoài trời (${rainy?'có mưa':t>=34?'quá nóng':'gió mạnh'}). Hãy chọn phòng tập hoặc dời sang buổi khác.`:`Điều kiện khá tốt để vận động ngoài trời.${best?` Khung giờ đẹp: khoảng ${best.time}.`:''}${t>=30?'\nHãy uống nước thường xuyên và khởi động kỹ.':''}`;
  if(/nang|uv|kem chong/.test(q)){
    const lv=uv<3?'thấp':uv<6?'trung bình':uv<8?'cao':uv<11?'rất cao':'cực cao';
    return `Chỉ số UV hôm nay là ${uv} (${lv}).\n${uv>=8?'Bôi kem SPF 50+, đội mũ, đeo kính và tránh ra ngoài 10h–15h.':uv>=3?'Nên bôi kem SPF 30 trở lên nếu ở ngoài lâu.':'Bạn có thể yên tâm, chỉ cần che chắn nhẹ.'}`;
  }
  if(/phoi|giat/.test(q))
    return rainy?'Hôm nay có khả năng mưa, không nên phơi đồ ngoài trời.':hum>=85?`Độ ẩm ${hum}% khá cao nên đồ sẽ lâu khô, nên phơi nơi thoáng gió.`:`Rất hợp để phơi đồ: mưa ${pr}%, độ ẩm ${hum}%, đồ sẽ khô nhanh.`;
  if(/choi|da ngoai|picnic|du lich|di dau|cam trai/.test(q))
    return rainy?'Có khả năng mưa, bạn nên chọn quán cà phê, bảo tàng hoặc trung tâm thương mại hôm nay.':`Thời tiết thuận lợi để đi chơi.${best?` Khung giờ đẹp: khoảng ${best.time}.`:''}\nNhớ mang nước${uv>=6?', mũ và kem chống nắng':''}.`;
  if(/gio\b|bao\b|toc do/.test(q))
    return `Gió hiện khoảng ${w} km/h, ${w<10?'rất nhẹ':w<25?'vừa phải':w<40?'khá mạnh, cẩn thận khi đi xe máy':'rất mạnh, hạn chế ra ngoài'}.`;
  if(/do am|am uot|nom|\boi\b/.test(q))
    return `Độ ẩm ${hum}%: ${hum>=85?'rất ẩm, dễ oi bức và nồm, đồ lâu khô':hum>=60?'ở mức bình thường':'khá khô, nên uống đủ nước và dưỡng ẩm da'}.`;
  if(/suc khoe|cam cum|di ung|\bho\b|met moi/.test(q)){
    const tips=[];
    if(t>=35)tips.push('Nắng nóng gay gắt, dễ say nắng: tránh ra ngoài giữa trưa, uống nước đều.');
    if(t<=15)tips.push('Trời lạnh, hãy giữ ấm cổ và ngực, đặc biệt với người già và trẻ nhỏ.');
    if(maxT-minT>=10)tips.push(`Chênh lệch nhiệt trong ngày ${maxT-minT}°C, dễ cảm lạnh nếu mặc không phù hợp.`);
    if(hum>=85)tips.push('Độ ẩm cao dễ gây mốc, người dị ứng nên giữ nhà thoáng.');
    if(uv>=6)tips.push('UV cao, hãy bảo vệ da và mắt.');
    return tips.length?tips.join('\n'):'Thời tiết khá ổn cho sức khỏe, bạn chỉ cần uống đủ nước và giữ nếp sinh hoạt bình thường.';
  }
  if(/nong|lanh|nhiet do|bao nhieu do/.test(q))
    return `Nhiệt độ thực tế ${temp}°C, cảm giác như ${t}°C (${feel}). Hôm nay dao động ${minT}–${maxT}°C.`;
  if(/hien tai|the nao|thoi tiet|tong quan|hom nay|nhu nao/.test(q))
    return `Hiện tại ${city}: ${tx}, ${temp}°C (cảm giác ${t}°C), độ ẩm ${hum}%, gió ${w} km/h.\n${rainy?'Có khả năng mưa, nhớ mang ô.':'Không lo mưa.'} ${uv>=6?'UV cao, cần chống nắng.':''}`;
  return 'Mình chưa hiểu rõ câu hỏi này. Bạn thử hỏi: "hôm nay mặc gì?", "có cần mang ô không?", "giờ nào đẹp để ra ngoài?", "ngày mai thế nào?", "7 ngày tới ra sao?" hoặc "có nên phơi đồ không?".';
}
function addMsg(t,cls){const m=el('p','msg '+cls,t),l=$('#log');l.append(m);l.scrollTop=l.scrollHeight;return m}
function botSay(t,first){if(first)$('#log').replaceChildren();addMsg(t,'bot')}
function ask(q){addMsg(q,'me');const m=addMsg('Đang soạn câu trả lời…','bot typing');setTimeout(()=>{m.classList.remove('typing');m.textContent=advice(q);$('#log').scrollTop=$('#log').scrollHeight},550)}
$('#chatForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#ask').value.trim();if(!v)return;$('#ask').value='';ask(v)});
['Hôm nay mặc gì?','Có cần mang ô không?','Giờ nào đẹp để ra ngoài?','Ngày mai thế nào?','7 ngày tới ra sao?','Có nên phơi đồ không?','Cần chống nắng không?'].forEach(q=>{const b=el('button','btn ghost sm',q);b.type='button';b.onclick=()=>ask(q);$('#quick').append(b)});

/* ===== Auth (Local Storage) ===== */
const dlg=$('#authDlg'); let mode='login';
const session=()=>read('wx_session',null);
function setMode(m){mode=m;$('#nameWrap').hidden=m!=='register';$('#authSubmit').textContent=m==='login'?'Đăng nhập':'Tạo tài khoản';
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-selected',b.dataset.mode===m));$('#authErr').textContent='';$('#aPass').autocomplete=m==='login'?'current-password':'new-password'}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('#authClose').onclick=()=>dlg.close();
$('#authBtn').onclick=()=>{if(session()){LS.removeItem('wx_session');toast('Đã đăng xuất');refreshAuth()}else{setMode('login');dlg.showModal()}};
$('#authForm').addEventListener('submit',e=>{e.preventDefault();
  const email=$('#aEmail').value.trim().toLowerCase(),pass=btoa(unescape(encodeURIComponent($('#aPass').value))),users=read('wx_users',{});
  if(mode==='register'){
    if(users[email]) return $('#authErr').textContent='Email này đã được đăng ký.';
    users[email]={name:$('#aName').value.trim()||email.split('@')[0],pass};write('wx_users',users);
  }else if(!users[email]||users[email].pass!==pass) return $('#authErr').textContent='Email hoặc mật khẩu chưa đúng.';
  write('wx_session',{email,name:users[email].name});dlg.close();e.target.reset();toast('Xin chào, '+users[email].name+'!');refreshAuth();
});
function refreshAuth(){const s=session();$('#authBtn').textContent=s?'Đăng xuất ('+s.name+')':'Đăng nhập';renderFav()}

/* ===== CRUD: thành phố yêu thích ===== */
const favKey=()=>'wx_fav_'+session().email;
function renderFav(){
  const box=$('#favBox');box.replaceChildren();const s=session();
  if(!s){const w=el('div','lock');w.append(el('p',null,'Đăng nhập để lưu các thành phố bạn quan tâm.'));const b=el('button','btn','Đăng nhập / Đăng ký');b.onclick=()=>{setMode('login');dlg.showModal()};w.append(b);box.append(w);return}
  const list=read(favKey(),[]);
  const add=el('button','btn','＋ Lưu '+place.name);add.onclick=()=>{
    if(list.some(f=>f.name===place.name)) return toast('Thành phố này đã có trong danh sách');
    list.push({id:Date.now(),...place,note:''});write(favKey(),list);toast('Đã thêm '+place.name);renderFav()};
  box.append(add);
  const g=el('div','favs');
  if(!list.length) g.append(el('p','empty','Chưa có thành phố nào. Hãy tìm một nơi và bấm nút lưu ở trên.'));
  list.forEach(f=>{
    const a=el('article','card fav hover');a.append(el('h3',null,f.name));
    const inp=el('input');inp.value=f.note;inp.placeholder='Ghi chú (ví dụ: quê ngoại)';inp.setAttribute('aria-label','Ghi chú cho '+f.name);
    const r=el('div','row'),v=el('button','btn sm','Xem'),sv=el('button','btn ghost sm','Lưu ghi chú'),dl=el('button','btn ghost sm danger','Xóa');
    v.onclick=()=>{load(f);document.getElementById('now').scrollIntoView({behavior:'smooth'})};
    sv.onclick=()=>{f.note=inp.value.trim();write(favKey(),list);toast('Đã cập nhật ghi chú')};
    dl.onclick=()=>{write(favKey(),list.filter(x=>x.id!==f.id));toast('Đã xóa '+f.name);renderFav()};
    r.append(v,sv,dl);a.append(inp,r);g.append(a);
  });
  box.append(g);
}

const root=document.documentElement;
function setTheme(t){root.dataset.theme=t;const b=$('#themeBtn');b.textContent=t==='dark'?'☀️':'🌙';b.setAttribute('aria-pressed',t==='dark');try{LS.setItem('wx_theme',t)}catch{}}
$('#themeBtn').onclick=()=>setTheme(root.dataset.theme==='dark'?'light':'dark');
setTheme(root.dataset.theme||'light');
refreshAuth();load(place);