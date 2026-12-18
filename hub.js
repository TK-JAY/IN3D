/* IN3D Hub: kho 3MF trên Google Drive của bạn + ảnh, mô tả, thích, bình luận (kiểu MakerWorld). Quyền drive.file: app chỉ thấy file do chính nó tạo. */
(()=>{
const $=id=>document.getElementById(id),LS=localStorage,G='https://www.googleapis.com/',FN='IN3D Models',MB=1048576;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>no(Error('Không tải được '+s));document.head.append(e)});
document.head.insertAdjacentHTML('beforeend',`<style>header{position:sticky;top:0;z-index:5}.hero{background:linear-gradient(135deg,#142438,#1f3b5c)}.cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.chip{display:inline-block;background:#eef2f7;border-radius:99px;padding:2px 10px;margin:4px 4px 0 0;font-size:12px}.meta{color:#64748b;font-size:13px}.hc{cursor:pointer}.hc:hover{border-color:#f97316}.ph{aspect-ratio:4/3;display:grid;place-items:center;background:#e8edf3;border-radius:8px;font-weight:700;color:#94a3b8}#big{width:100%;max-height:50vh;object-fit:contain;background:#e8edf3;border-radius:10px}.th{display:flex;gap:6px;margin:8px 0;overflow:auto}.th img{height:56px;border-radius:6px;cursor:pointer}.cm{background:#f4f6f9;border-radius:8px;padding:8px 10px;margin:6px 0}.row{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}#hd{width:min(720px,95vw)}footer{max-width:1250px;margin:30px auto;padding:0 24px}details{background:#fff;border:1px solid #dce2ea;border-radius:10px;padding:10px 14px;margin:8px 0}summary{cursor:pointer;font-weight:600}</style>`);
document.querySelector('header').insertAdjacentHTML('beforeend','<button id="hubBtn">☁ Cộng đồng · Drive</button>');
document.querySelector('main').insertAdjacentHTML('beforeend',`<div id="hub" hidden><div class="hero"><h1>Cộng đồng mô hình · lưu trên Google Drive</h1>Ảnh · mô tả · thích · bình luận · xem 3D · tải về. File 3MF nằm trong Drive của bạn.</div><section><details id="set"><summary>Cài đặt Google Drive (làm 1 lần)</summary><p>1) Google Cloud Console → bật <b>Google Drive API</b>. 2) Credentials → tạo OAuth client ID loại Web, thêm Authorized JavaScript origin <code>https://tk-jay.github.io</code>. 3) Dán Client ID vào ô dưới:</p><input id="cid" placeholder="xxxx.apps.googleusercontent.com" style="width:100%"></details><div class="cta"><button class="primary" id="hconn">Kết nối Drive</button><button class="primary" id="hup">+ Đăng lên Drive</button><input id="hq" placeholder="Tìm tên, mô tả, thẻ..." style="flex:1;min-width:180px"></div><p id="hs" class="meta"></p><div class="grid" id="hg"></div></section></div>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="hd"><div id="hdb"></div><button id="hx">Đóng</button></dialog><dialog id="hu"><form id="hf"><h2>Đăng mô hình lên Drive</h2><label>Tên<input id="hn" required></label><label>Mô tả<textarea id="hm" rows="4"></textarea></label><label>Thẻ (cách nhau dấu phẩy)<input id="ht"></label><label>File 3MF / STL<input id="hfi" type="file" accept=".3mf,.stl" required></label><label>Ảnh (tối đa 6; bỏ trống sẽ lấy ảnh bìa trong file 3MF)<input id="him" type="file" accept="image/*" multiple></label><button class="primary">Đăng</button> <button type="button" id="hc">Hủy</button><p id="he"></p></form></dialog>`);
let tok,exp=0,fid,mid,M={models:[]};
async function auth(){
 if(tok&&Date.now()<exp)return tok;
 if(!LS.in3dCid)throw Error('Chưa nhập Google Client ID.');
 if(!window.google?.accounts)await load('https://accounts.google.com/gsi/client');
 return new Promise((ok,no)=>google.accounts.oauth2.initTokenClient({client_id:LS.in3dCid,scope:'https://www.googleapis.com/auth/drive.file',callback:r=>{if(r.error)return no(Error(r.error));tok=r.access_token;exp=Date.now()+(r.expires_in-60)*1e3;ok(tok)},error_callback:e=>no(Error(e.type||'Đăng nhập bị hủy'))}).requestAccessToken());
}
async function g(u,o={}){const t=await auth(),r=await fetch(u.startsWith('http')?u:G+u,{...o,headers:{Authorization:'Bearer '+t,...o.headers}});if(!r.ok)throw Error('Drive '+r.status+': '+(await r.text()).slice(0,150));return r}
const J={'Content-Type':'application/json'},mk=b=>g('drive/v3/files',{method:'POST',headers:J,body:JSON.stringify(b)}).then(r=>r.json());
const find=async q=>(await(await g('drive/v3/files?fields=files(id)&q='+encodeURIComponent(q))).json()).files[0]?.id;
async function init(){
 if(mid)return;
 fid=await find(`name='${FN}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)||(await mk({name:FN,mimeType:'application/vnd.google-apps.folder'})).id;
 mid=await find(`name='manifest.json' and '${fid}' in parents and trashed=false`);
 if(!mid){mid=(await mk({name:'manifest.json',parents:[fid],mimeType:'application/json'})).id;M={models:[]};await save()}
}
async function pull(){await init();try{M=await(await g(`drive/v3/files/${mid}?alt=media`)).json()}catch{M={models:[]}}M.models||=[]}
const save=()=>g(`upload/drive/v3/files/${mid}?uploadType=media`,{method:'PATCH',headers:J,body:JSON.stringify(M)});
async function mut(fn){await pull();fn();await save()}
async function put(f){
 const r=await g('upload/drive/v3/files?uploadType=resumable&fields=id',{method:'POST',headers:{...J,'X-Upload-Content-Type':'application/octet-stream'},body:JSON.stringify({name:f.name,parents:[fid]})});
 const p=await fetch(r.headers.get('Location'),{method:'PUT',body:f});if(!p.ok)throw Error('Tải lên lỗi '+p.status);return(await p.json()).id;
}
async function img(f,w){const b=await createImageBitmap(f),k=Math.min(1,w/b.width),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}
async function thumb(f){try{if(!/\.3mf$/i.test(f.name))return;if(!window.JSZip)await load('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');const z=await JSZip.loadAsync(f),e=z.file(/Metadata\/(thumbnail|plate_1|top_1)\.png$/i)[0]||z.file(/thumbnail.*\.(png|jpe?g)$/i)[0];if(e)return img(await e.async('blob'),800)}catch{}}
const st=t=>$('hs').textContent=t,mbs=n=>(n/MB).toFixed(1)+' MB';
function draw(){
 const q=$('hq').value.toLowerCase(),L=M.models.filter(m=>(m.name+' '+m.desc+' '+(m.tags||[]).join(' ')).toLowerCase().includes(q));
 $('hg').innerHTML=L.length?L.map(m=>`<article class="card hc" data-i="${esc(m.id)}">${m.images?.[0]?`<img src="${esc(m.images[0])}">`:'<div class="ph">3MF</div>'}<h3>${esc(m.name)}</h3><div class="meta">❤ ${m.likes||0} · 💬 ${(m.comments||[]).length} · ${mbs(m.size)}</div>${(m.tags||[]).map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</article>`).join(''):'<p>Chưa có mô hình. Bấm “+ Đăng lên Drive”.</p>';
}
function detail(id){
 const m=M.models.find(x=>x.id===id);if(!m)return;const im=m.images||[],cs=m.comments||[],liked=(LS.in3dLiked||'').includes(id),d=$('hdb');
 d.innerHTML=`${im[0]?`<img id="big" src="${esc(im[0])}"><div class="th">${im.map(s=>`<img src="${esc(s)}">`).join('')}</div>`:''}<h2>${esc(m.name)}</h2><p class="meta">${new Date(m.created).toLocaleDateString('vi-VN')} · ${esc(m.fileName)} · ${mbs(m.size)}</p><p style="white-space:pre-wrap">${esc(m.desc)}</p>${(m.tags||[]).map(t=>`<span class="chip">${esc(t)}</span>`).join('')}<div class="row"><button class="primary" data-a="view">Xem 3D</button><button data-a="dl">Tải về</button><button data-a="like" ${liked?'disabled':''}>❤ ${m.likes||0}</button><button data-a="del">Xóa</button></div><h3>Bình luận (${cs.length})</h3>${cs.map(c=>`<div class="cm"><b>${esc(c.u)}</b> <span class="meta">${new Date(c.ts).toLocaleString('vi-VN')}</span><br>${esc(c.t)}</div>`).join('')}<form id="cf"><input id="cn" placeholder="Tên" value="${esc(LS.in3dName||'')}" required style="width:100%"><textarea id="ct" rows="2" placeholder="Viết bình luận..." required></textarea><button class="primary">Gửi</button></form>`;
 const a=k=>d.querySelector(`[data-a=${k}]`),blob=async()=>(await g(`drive/v3/files/${m.fileId}?alt=media`)).blob(),fail=x=>alert(x.message);
 d.querySelectorAll('.th img').forEach(i=>i.onclick=()=>$('big').src=i.src);
 a('view').onclick=async e=>{e.target.textContent='Đang tải...';try{const b=await blob();$('hd').close();showHub(false);window.openModel(new File([b],m.fileName))}catch(x){fail(x)}};
 a('dl').onclick=async()=>{try{const l=document.createElement('a');l.href=URL.createObjectURL(await blob());l.download=m.fileName;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),3e4)}catch(x){fail(x)}};
 a('like').onclick=async()=>{try{await mut(()=>{const t=M.models.find(x=>x.id===id);if(t)t.likes=(t.likes||0)+1});LS.in3dLiked=(LS.in3dLiked||'')+' '+id;draw();detail(id)}catch(x){fail(x)}};
 a('del').onclick=async()=>{if(!confirm('Xóa mô hình và file 3MF khỏi Drive?'))return;try{await g('drive/v3/files/'+m.fileId,{method:'DELETE'}).catch(()=>{});await mut(()=>{M.models=M.models.filter(x=>x.id!==id)});$('hd').close();draw()}catch(x){fail(x)}};
 d.querySelector('#cf').onsubmit=async e=>{e.preventDefault();LS.in3dName=$('cn').value.trim();try{await mut(()=>{const t=M.models.find(x=>x.id===id);(t.comments||=[]).push({u:$('cn').value.trim(),t:$('ct').value.trim(),ts:Date.now()})});draw();detail(id)}catch(x){fail(x)}};
 if(!$('hd').open)$('hd').showModal();
}
function showHub(on){$('hub').hidden=!on;if(on){$('lib').hidden=true;$('cut').hidden=true}}
async function refresh(){try{st('Đang đọc Drive...');await pull();draw();st(M.models.length+' mô hình · thư mục “'+FN+'” trong Drive của bạn')}catch(e){st('Lỗi: '+e.message)}}
$('cid').value=LS.in3dCid||'';
$('hubBtn').onclick=()=>{showHub(true);if(!LS.in3dCid)$('set').open=true;else if(!mid)refresh()};
$('library').addEventListener('click',()=>showHub(false));$('studio').addEventListener('click',()=>showHub(false));
$('hconn').onclick=()=>{LS.in3dCid=$('cid').value.trim();if(!LS.in3dCid)return st('Nhập Client ID trước.');refresh()};
$('hup').onclick=()=>LS.in3dCid?$('hu').showModal():(showHub(true),$('set').open=true,st('Nhập Client ID trước.'));
$('hc').onclick=()=>$('hu').close();$('hx').onclick=()=>$('hd').close();$('hq').oninput=draw;
$('hg').onclick=e=>{const c=e.target.closest('.hc');if(c)detail(c.dataset.i)};
$('hf').onsubmit=async e=>{
 e.preventDefault();const f=$('hfi').files[0],b=e.submitter,s=t=>$('he').textContent=t;b.disabled=true;
 try{s('Đang kết nối Drive...');await init();s('Đang tải '+mbs(f.size)+' lên Drive...');const fileId=await put(f);s('Đang xử lý ảnh...');const images=[];for(const x of[...$('him').files].slice(0,6))images.push(await img(x,900));if(!images.length){const t=await thumb(f);if(t)images.push(t)}
  await mut(()=>M.models.unshift({id:crypto.randomUUID(),name:$('hn').value.trim(),desc:$('hm').value,tags:$('ht').value.split(',').map(x=>x.trim()).filter(Boolean),images,fileId,fileName:f.name,size:f.size,created:Date.now(),likes:0,comments:[]}));
  $('hu').close();e.target.reset();s('');draw();st('Đã đăng. '+M.models.length+' mô hình.')}
 catch(x){s('Lỗi: '+x.message)}b.disabled=false;
};
setTimeout(()=>{if(LS.in3dCid)load('https://accounts.google.com/gsi/client').catch(()=>{})},800);
})();
