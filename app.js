// Ganti dengan URL deployment Web App Apps Script yang berakhiran /exec.
const API_URL = 'https://script.google.com/macros/s/AKfycbx2ggWunxVHHIBLdDzC3-FX1U7QBZwPoAUZKn-77H8VJtygSOG13MFR8L3fXJJzfpwM/exec';
const $ = s => document.querySelector(s);
let token = sessionStorage.getItem('sirapat_token') || '';
let current = null;
const authView=$('#authView'),appView=$('#appView'),dialog=$('#resultDialog');
const yearEl=$('#year');if(yearEl)yearEl.textContent=new Date().getFullYear();
function showMessage(el,msg,ok=false){el.textContent=msg||'';el.classList.toggle('success',!!ok)}
function datePartsInBali(value){
 const raw=String(value??'').trim();
 if(!raw)return null;
 const plain=raw.match(/^(\\d{4})-(\\d{2})-(\\d{2})$/);
 if(plain)return {year:plain[1],month:plain[2],day:plain[3]};
 const date=new Date(raw);
 if(Number.isNaN(date.getTime()))return null;
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Makassar',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const get=t=>parts.find(p=>p.type===t)?.value;
 return {year:get('year'),month:get('month'),day:get('day')};
}
function formatBirthDate(value){
 const p=datePartsInBali(value);if(!p)return String(value??'—')||'—';
 const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
 return `${Number(p.day)} ${months[Number(p.month)-1]} ${p.year}`;
}
function birthDateForInput(value){
 const p=datePartsInBali(value);return p?`${p.year}-${p.month}-${p.day}`:'';
}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
async function api(action,payload={}){
 if(API_URL.startsWith('TEMPEL_'))throw new Error('URL Apps Script belum dipasang pada app.js.');
 let response;
 try{response=await fetch(API_URL,{method:'POST',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token,...payload})});}
 catch(e){throw new Error('Tidak dapat membaca respons Google Apps Script. Periksa URL deployment, izin akses, dan pengaturan CORS. Jika tetap gagal, lihat petunjuk troubleshooting di README.');}
 const text=await response.text();let data;try{data=JSON.parse(text)}catch(e){throw new Error('Respons server bukan JSON. Pastikan URL menggunakan deployment /exec, bukan /dev.');}
 if(!data.ok)throw new Error(data.error||'Permintaan gagal.');return data.data;
}
function setTab(tab){
 if(tab!=='login'&&tab!=='register')return;
 document.querySelectorAll('.tab').forEach(b=>{
  const active=b.dataset.tab===tab;
  b.classList.toggle('active',active);
  b.setAttribute('aria-selected',active?'true':'false');
 });
 $('#loginForm').classList.toggle('hidden',tab!=='login');
 $('#registerForm').classList.toggle('hidden',tab!=='register');
 showMessage($('#authMsg'),'');
}
// Pasang handler langsung pada kedua tab agar navigasi tetap bekerja.
window.sirapatSetTab=setTab;
document.querySelectorAll('.tabs .tab[data-tab]').forEach(button=>{
 button.addEventListener('click',e=>{
  e.preventDefault();
  setTab(button.dataset.tab);
 });
});
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);showMessage($('#authMsg'),'Memeriksa akun…');try{const d=await api('login',{username:f.get('username'),password:f.get('password')});saveSession(d);await loadDashboard()}catch(err){showMessage($('#authMsg'),err.message)}});
$('#registerForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);const submit=e.target.querySelector('button[type=submit],button:not([type])');if(submit)submit.disabled=true;showMessage($('#authMsg'),'Membuat akun dan profil atlet…');try{const d=await api('register',{nama:f.get('nama'),tanggalLahir:f.get('tanggalLahir'),sasana:f.get('sasana'),kontingen:f.get('kontingen'),sekolah:f.get('sekolah'),nomorPertandingan:f.get('nomorPertandingan'),username:f.get('username'),password:f.get('password')});saveSession(d);e.target.reset();await loadDashboard()}catch(err){showMessage($('#authMsg'),err.message)}finally{if(submit)submit.disabled=false}});
function saveSession(d){token=d.token;sessionStorage.setItem('sirapat_token',token)}
async function loadDashboard(){try{const d=await api('me');current=d;render(d);authView.classList.add('hidden');appView.classList.remove('hidden');$('#topUser').textContent='Akun: '+d.username;}catch(e){token='';sessionStorage.removeItem('sirapat_token');appView.classList.add('hidden');authView.classList.remove('hidden');showMessage($('#authMsg'),e.message)}}
function render(d){const a=d.athlete,rs=d.results||[];$('#athleteName').textContent=a.nama;
 const photo=$('#athletePhoto');if(a.fotoDataUrl){photo.src=a.fotoDataUrl;photo.classList.add('has-photo')}else{photo.src='data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 120 120%27%3E%3Crect width=%27120%27 height=%27120%27 rx=%2760%27 fill=%27%23eaf4ef%27/%3E%3Ctext x=%2760%27 y=%2775%27 font-size=%2750%27 text-anchor=%27middle%27 fill=%27%23123b32%27%3E%F0%9F%A5%8B%3C/text%3E%3C/svg%3E';photo.classList.remove('has-photo')}
 $('#athleteMeta').textContent=[a.sasana,a.kontingen].filter(Boolean).join(' · ');
 const numeric=rs.filter(x=>typeof x.skor==='number'&&isFinite(x.skor));
 $('#statCount').textContent=rs.length;
 $('#statBest').textContent=numeric.length?Math.max(...numeric.map(x=>x.skor)).toFixed(3):'—';
 $('#statPodium').textContent=rs.filter(x=>Number(x.peringkat)>=1&&Number(x.peringkat)<=3).length;
 $('#statEvents').textContent=new Set(rs.map(x=>String(x.nomorPertandingan||'—'))).size;
 const ranked=rs.filter(x=>Number.isFinite(Number(x.peringkat))&&Number(x.peringkat)>0);
 const bestRank=ranked.length?Math.min(...ranked.map(x=>Number(x.peringkat))):null;
 const bestRow=bestRank===null?null:ranked.find(x=>Number(x.peringkat)===bestRank);
 $('#statAchievement').textContent=bestRank===null?'—':(bestRank===1?'Juara 1':bestRank===2?'Juara 2':bestRank===3?'Juara 3':'Peringkat '+bestRank);
 $('#statAchievement').title=bestRow?`${bestRow.kejuaraan} • ${bestRow.nomorPertandingan}`:'Belum ada data peringkat';
 $('#profileDetails').innerHTML=[['Tanggal lahir',formatBirthDate(a.tanggalLahir)],['Sasana',a.sasana],['Kontingen',a.kontingen],['Sekolah',a.sekolah],['Nomor',a.nomorPertandingan]].map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v||'—')}</dd>`).join('');
 renderChart(rs);renderRows(rs)}
function renderChart(rows){
 const el=$('#chart');
 const numeric=rows.filter(x=>typeof x.skor==='number'&&isFinite(x.skor));
 if(!numeric.length){el.innerHTML='<div class="empty">Belum ada data skor angka.</div>';return}
 const groups=new Map();
 numeric.forEach(r=>{const key=String(r.nomorPertandingan||'Nomor tidak diisi');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)});
 const max=10;
 el.innerHTML=Array.from(groups.entries()).map(([nomor,items])=>{
   const groupBest=Math.max(...items.map(r=>Number(r.skor)));
   const bars=items.map(r=>{
     const score=Number(r.skor),isBest=score===groupBest;
     const detail=`${r.kejuaraan} | ${nomor} | Skor ${score.toFixed(3)}${r.peringkat&&r.peringkat!=='-'?' | Peringkat '+r.peringkat:''}`;
     return `<div class="chart-mini-wrap" title="${esc(detail)}"><span class="chart-score">${score.toFixed(3)}</span><div class="bar ${isBest?'bar-best':''}" style="height:${Math.max(3,score/max*100)}%" title="${esc(detail)}"></div></div>`;
   }).join('');
   return `<div class="chart-group"><div class="chart-group-best">Terbaik ${groupBest.toFixed(3)}</div><div class="chart-group-bars">${bars}</div><div class="chart-group-label" title="${esc(nomor)}">${esc(nomor)}</div></div>`;
 }).join('');
}
function renderRows(rs){$('#resultsBody').innerHTML=rs.map((r,i)=>`<tr><td>${i+1}</td><td><b>${esc(r.kejuaraan)}</b></td><td>${esc(r.nomorPertandingan)}</td><td>${esc(r.namaJurus)}</td><td>${esc(r.skor)}</td><td>${r.peringkat==='-'?'-':`<span class="rank">${esc(r.peringkat)}</span>`}</td><td>${esc(r.keterangan||'—')}</td><td><button class="delete" data-id="${esc(r.id)}" title="Hapus data ini">Hapus</button></td></tr>`).join('');$('#emptyResults').classList.toggle('hidden',rs.length>0);document.querySelectorAll('.delete').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('Hapus catatan nilai ini?'))return;try{await api('deleteResult',{resultId:b.dataset.id});toast('Data dihapus.');await loadDashboard()}catch(e){toast(e.message)}}))}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('#addBtn').addEventListener('click',()=>{showMessage($('#formMsg'),'');$('#resultForm').reset();dialog.showModal()});$('#closeDialog').addEventListener('click',()=>dialog.close());
$('#resultForm').addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);try{await api('saveResult',{result:{kejuaraan:f.get('kejuaraan'),nomorPertandingan:f.get('nomorPertandingan'),namaJurus:f.get('namaJurus'),skor:f.get('skor'),peringkat:f.get('peringkat'),keterangan:f.get('keterangan')}});dialog.close();toast('Nilai berhasil disimpan.');await loadDashboard()}catch(err){showMessage($('#formMsg'),err.message)}});
const profileDialog=$('#profileDialog');
$('#editProfileBtn').addEventListener('click',()=>{
 const a=current&&current.athlete;if(!a)return;
 const f=$('#profileForm');
 ['nama','sasana','kontingen','sekolah','nomorPertandingan'].forEach(k=>f.elements[k].value=a[k]||'');
 f.elements.tanggalLahir.value=birthDateForInput(a.tanggalLahir);
 showMessage($('#profileMsg'),'');profileDialog.showModal();
});
$('#closeProfileDialog').addEventListener('click',()=>profileDialog.close());
$('#profileForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=new FormData(e.target);
 try{
  await api('updateProfile',{profile:{nama:f.get('nama'),tanggalLahir:f.get('tanggalLahir'),sasana:f.get('sasana'),kontingen:f.get('kontingen'),sekolah:f.get('sekolah'),nomorPertandingan:f.get('nomorPertandingan')}});
  profileDialog.close();toast('Profil atlet berhasil diperbarui.');await loadDashboard();
 }catch(err){showMessage($('#profileMsg'),err.message)}
});
$('#photoInput').addEventListener('change',async e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)){toast('Pilih foto JPG, PNG, atau WEBP.');e.target.value='';return}
 if(file.size>2*1024*1024){toast('Ukuran foto maksimal 2 MB.');e.target.value='';return}
 try{
  toast('Mengunggah foto…');
  const dataUrl=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('Foto tidak dapat dibaca.'));r.readAsDataURL(file)});
  const base64=String(dataUrl).split(',')[1];
  await api('updatePhoto',{mimeType:file.type,base64});
  await loadDashboard();
  toast('Foto profil berhasil diperbarui.');
 }catch(err){toast(err.message)}finally{e.target.value=''}
});
$('#logoutBtn').addEventListener('click',async()=>{try{await api('logout')}catch(e){}token='';sessionStorage.removeItem('sirapat_token');appView.classList.add('hidden');authView.classList.remove('hidden');$('#topUser').textContent='';setTab('login')});
if(!API_URL.startsWith('TEMPEL_'))$('#setupNotice').classList.add('hidden');else $('#setupNotice').classList.remove('hidden');
if(token)loadDashboard();
