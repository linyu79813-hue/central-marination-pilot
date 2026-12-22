"use strict";
const URLBASE="https://gypknjyelbibnigwlnun.supabase.co",KEY="sb_publishable_D9lfjWUcgWj8r89soQvHuQ_J-LWkyWC";
const el=id=>document.getElementById(id),S={token:null,refresh:null,email:"",stores:[],feedback:[],ops:[],busy:false};
const has=v=>v!==null&&v!==undefined&&v!=="";
const safe=v=>String(v===null||v===undefined?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const n=v=>{if(!has(v))return null;if(typeof v==="object"){if("result" in v)return n(v.result);if("text" in v)return n(v.text)}if(typeof v==="number")return Number.isFinite(v)?v:null;let x=Number(String(v).replace(/[,%$\s]/g,""));return Number.isFinite(x)?x:null};
const fmt=(v,d=0)=>v===null||v===undefined?"—":Number(v).toLocaleString("zh-TW",{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=v=>has(v)?fmt(Number(v)*100,1)+"%":"—";
const dt=v=>{if(v instanceof Date)return [v.getFullYear(),String(v.getMonth()+1).padStart(2,"0"),String(v.getDate()).padStart(2,"0")].join("-");if(typeof v==="number"&&v>30000&&v<100000)return new Date((v-25569)*86400000).toISOString().slice(0,10);let m=String(v||"").trim().replace(/\//g,"-").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?m[1]+"-"+m[2].padStart(2,"0")+"-"+m[3].padStart(2,"0"):null};
async function req(path,body,token=S.token){let r=await fetch(URLBASE+path,{method:body===undefined?"GET":"POST",headers:{"apikey":KEY,"Content-Type":"application/json",...(token?{"Authorization":"Bearer "+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});let raw=await r.text(),o;try{o=raw?JSON.parse(raw):{}}catch{o={message:raw}}if(!r.ok)throw Error(o.message||o.msg||o.error_description||o.error||"HTTP "+r.status);return o}
function save(o){S.token=o.access_token;S.refresh=o.refresh_token;S.email=(o.user&&o.user.email)||S.email;sessionStorage.setItem("cm_session",JSON.stringify({token:S.token,refresh:S.refresh,email:S.email}))}
async function api(path,body){try{return await req(path,body)}catch(e){if(S.refresh&&/JWT expired|invalid JWT|token is expired/i.test(e.message)){let o=await req("/auth/v1/token?grant_type=refresh_token",{refresh_token:S.refresh},null);save(o);return req(path,body)}throw e}}
function message(t,bad){let x=el("notice");x.textContent=t;x.classList.remove("hidden");x.style.background=bad?"#fff0f0":"#eaf7f0";x.style.color=bad?"#a82c3c":"#167251"}
function loginMessage(t){el("loginMessage").textContent=t}
async function enter(){try{let user=await api("/auth/v1/user");S.email=user.email||S.email;el("userEmail").textContent=S.email;el("authScreen").classList.add("hidden");el("appScreen").classList.remove("hidden");await load({latest:true})}catch(e){el("authScreen").classList.remove("hidden");el("appScreen").classList.add("hidden");loginMessage("登入或資料權限錯誤："+e.message)}}
async function login(e){e.preventDefault();try{let email=el("loginEmail").value.trim().toLowerCase();S.email=email;let o=await req("/auth/v1/token?grant_type=password",{email:email,password:el("loginPassword").value},null);save(o);await enter()}catch(e){loginMessage("登入失敗："+e.message)}}
async function otp(){try{let email=el("otpEmail").value.trim().toLowerCase();if(!email)throw Error("請填寫Email");await req("/auth/v1/otp",{email:email,create_user:false},null);loginMessage("已寄出驗證郵件；請查看信箱。")}catch(e){loginMessage(e.message)}}
async function verify(){try{let email=el("otpEmail").value.trim().toLowerCase(),token=el("otpCode").value.trim();if(!email||!token)throw Error("請輸入Email及驗證碼");S.email=email;let o=await req("/auth/v1/verify",{email:email,token:token,type:"email"},null);save(o);await enter()}catch(e){loginMessage("驗證失敗："+e.message)}}
function logout(){sessionStorage.removeItem("cm_session");S.token=S.refresh=null;S.history=null;S.stores=[];S.feedback=[];S.ops=[];loadVersion++;el("appScreen").classList.add("hidden");el("authScreen").classList.remove("hidden");loginMessage("已登出")}
let loadVersion=0, historyError="";
function taipeiToday(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())}
function shiftWeek(date,days){const d=new Date(date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function completedWeek(today=taipeiToday()){const d=new Date(today+"T00:00:00Z"),m=(d.getUTCDay()+6)%7;return shiftWeek(today,-m-7)}
function historyWeeks(h){return [...new Set([...h.ops,...h.feedback,...h.market].map(x=>x.week_start).filter(Boolean))].sort()}
function latestWeekDate(h,today=taipeiToday()){const weeks=historyWeeks(h),last=completedWeek(today);return weeks.filter(w=>w<=last).at(-1)||weeks.filter(w=>w<=today).at(-1)||last}
async function load(options={}){const version=++loadVersion;try{
 if(options.history!==false||!S.history){
   try{const h=await api("/rest/v1/rpc/cm_history",{});if(version!==loadVersion)return;S.history={stores:h.stores||[],ops:h.ops||[],feedback:h.feedback||[],market:h.market||[]};historyError=""}
   catch(e){if(version!==loadVersion)return;historyError=e.message}
 }
 if(options.latest)el("weekFilter").value=S.history?latestWeekDate(S.history):completedWeek();
 let r=await api("/rest/v1/rpc/cm_snapshot",{p_week_start:el("weekFilter").value});
 if(version!==loadVersion)return;
 S.stores=r.stores||[];if(!S.stores.length)throw Error("無法取得餐廳名單，請確認管理員帳號與資料庫權限");S.feedback=r.feedback||[];S.ops=r.ops||[];render();el("notice").classList.add("hidden")
 }catch(e){if(version===loadVersion)message("資料讀取失敗："+e.message,true)}}
function rows(){let rc=el("rcFilter").value,f=new Map(S.feedback.map(x=>[x.store_code,x])),o=new Map(S.ops.map(x=>[x.store_code,x]));return S.stores.filter(x=>rc==="all"||x.rc===rc).map(x=>{let fb=f.get(x.store_code)||{},op=o.get(x.store_code)||{},labor=!!fb.labor_submitted,ges=!!fb.ges_submitted;return Object.assign({},x,{fb:fb,op:op,labor:labor,ges:ges,hasOps:has(op.spmh)||has(op.actual_hours)||has(op.actual_sales),status:labor&&ges?"done":labor||ges?"partial":"missing"})})}
function stats(a){return {total:a.length,done:a.filter(x=>x.status==="done").length,partial:a.filter(x=>x.status==="partial").length,missing:a.filter(x=>x.status==="missing").length,labor:a.filter(x=>x.labor).length,ges:a.filter(x=>x.ges).length,ops:a.filter(x=>x.hasOps).length}}
function bar(label,a,total,color){return '<div class="progress-row"><div class="progress-label"><strong>'+safe(label)+'</strong><span>'+a+'/'+total+'　'+(total?fmt(a/total*100,1):0)+'%</span></div><div class="bar-track"><div class="bar-fill '+color+'" style="width:'+(total?Math.min(100,a/total*100):0)+'%"></div></div></div>'}
function statusText(s){return s==="done"?"已完成":s==="partial"?"部分回饋":"未回饋"}
function render(){let r=rows(),t=stats(r);for(let [id,k] of [["kpiStores","total"],["kpiComplete","done"],["kpiMissing","missing"],["kpiOps","ops"],["fbTotal","total"],["fbDone","done"],["fbPartial","partial"],["fbMissing","missing"]])el(id).textContent=t[k];
el("rcBars").innerHTML=["北一","北二","中一"].map((rc,i)=>{let z=stats(r.filter(x=>x.rc===rc));return bar(rc,z.done,z.total,["","green","blue"][i])}).join("");
el("sourceBars").innerHTML=bar("醃製工時回饋",t.labor,t.total,"green")+bar("GES回饋",t.ges,t.total,"blue")+bar("OP系統數據",t.ops,t.total,"dark");
el("summaryText").innerHTML="應回饋 <strong>"+t.total+" 家</strong>，完整 "+t.done+" 家、部分 "+t.partial+" 家、未回饋 <strong>"+t.missing+" 家</strong>。<br>醃製工時已回饋 "+t.labor+" 家，GES已回饋 "+t.ges+" 家。";
renderFeedback();renderAnalytics();renderIssues();renderTrends()}
function renderFeedback(){let q=el("storeSearch").value.toLowerCase(),st=el("statusFilter").value,r=rows().filter(x=>(st==="all"||x.status===st)&&(!q||(x.store_code+x.store_name+x.manager).toLowerCase().includes(q)));el("feedbackCount").textContent="目前顯示 "+r.length+" 家餐廳";
el("feedbackRows").innerHTML=r.map(x=>'<tr><td>'+safe(x.rc)+'</td><td>'+safe(x.manager)+'</td><td>'+safe(x.store_name)+'<span class="sub">'+safe(x.store_code)+'</span></td><td>'+(x.cohort==="new"?"新增0→6":"既有2→6")+'</td><td class="'+(x.labor?"status-ok":"status-na")+'">'+(x.labor?"已回饋 "+(has(x.fb.marination_hours)?fmt(x.fb.marination_hours,1)+"h":""):"未回饋")+'</td><td class="'+(x.ges?"status-ok":"status-na")+'">'+(x.ges?"已回饋 "+pct(x.fb.ges_taste):"未回饋")+'</td><td>'+(x.hasOps?'<span class="pill ops">已匯入</span>':'<span class="muted">未匯入</span>')+'</td><td><span class="pill '+x.status+'">'+statusText(x.status)+'</span></td></tr>').join("")||'<tr><td colspan="8">沒有符合條件的資料</td></tr>'}
function renderAnalytics(){let r=rows();function group(key,label){let g=r.filter(x=>x.cohort===key),v=(field,source)=>g.map(x=>x[source][field]).filter(x=>has(x)).map(Number),avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,l=v("marination_hours","fb"),s=v("spmh","op"),t=v("ges_taste","fb"),cards=[["平均醃製工時",l.length?fmt(avg(l),1)+" 小時":"—",l.length],["平均SPMH",fmt(avg(s),0),s.length],["平均GES好吃度",pct(avg(t)),t.length]];return '<div style="margin-bottom:20px"><h3 style="margin:0 0 12px">'+label+' <span class="muted small">（'+g.length+'家）</span></h3><div class="analytics-grid">'+cards.map(x=>'<div class="mini-metric"><span>'+x[0]+'</span><b>'+x[1]+'</b><small class="muted">有效資料 '+x[2]+'/'+g.length+' 家</small></div>').join("")+'</div></div>'}el("analyticsCards").innerHTML=group("existing","既有店｜2→6品項")+group("new","新增店｜0→6品項");
el("analyticsRows").innerHTML=r.filter(x=>el("cohortFilter").value==="all"||x.cohort===el("cohortFilter").value).map(x=>'<tr><td>'+safe(x.rc+" · "+x.store_name)+'</td><td>'+(x.cohort==="new"?"0→6":"2→6")+'</td><td>'+fmt(x.op.forecast_sales)+'</td><td>'+fmt(x.op.actual_sales)+'</td><td>'+fmt(x.op.budget_spmh)+'</td><td>'+fmt(x.op.recommended_hours,1)+'</td><td>'+fmt(x.op.scheduled_hours,1)+'</td><td>'+fmt(x.op.actual_hours,1)+'</td><td>'+fmt(x.op.spmh)+'</td><td>'+fmt(x.fb.marination_hours,1)+'</td><td>'+fmt(x.fb.ges_count)+'</td><td>'+pct(x.fb.ges_taste)+'</td></tr>').join("")}
function renderIssues(){let r=rows().filter(x=>["issue_reason","improvement_action","chicken_comments","abnormal_notes"].some(k=>has(x.fb[k])&&!["無","NA","N/A","無評論","-"].includes(String(x.fb[k]).trim())));el("issueList").innerHTML=r.length?r.map(x=>'<article class="issue"><strong>'+safe(x.rc+"｜"+x.store_name)+'</strong> <small>'+safe(x.store_code)+'</small>'+[["issue_reason","工時異常"],["improvement_action","改善行動"],["chicken_comments","顧客評論"],["abnormal_notes","GES異常說明"]].filter(p=>has(x.fb[p[0]])).map(p=>'<p><b>'+p[1]+'：</b>'+safe(x.fb[p[0]])+'</p>').join("")+'</article>').join(""):'<p class="muted">此週暫無異常及改善內容。</p>'}
const tabs={overview:["成效總覽","中央醃製 Pilot｜成效總覽","以40家餐廳為單位，整合每週回饋與系統指標。"],trends:["每週趨勢分析","每週 KPI 趨勢｜市場比較","觀察每週實際值、前期變化及 Pilot 與非 Pilot 市場差異。"],feedback:["回饋進度追蹤","誰還沒有回饋？","每週二追蹤北一、北二、中一各餐廳的工時與GES填答。"],analytics:["人力與GES分析","人力效率與顧客體驗","分別檢視Pilot營運指標與顧客好吃度。"],issues:["異常改善追蹤","品質異常與改善行動","彙整各餐廳回報的原因、行動及品質評論。"],import:["資料匯入中心","Excel資料匯入中心","RC回饋公版與OP系統報表分開上傳，自動依店號與週別合併。"],settings:["系統說明","中央醃製專案設定","專案定義及資料使用規則。"]};
function showTab(key){for(let k in tabs)el(k).classList.toggle("hidden",k!==key);document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.tab===key));el("pageName").textContent=tabs[key][0];el("heading").textContent=tabs[key][1];el("subheading").textContent=tabs[key][2];if(key==="trends")renderTrends()}
function csv(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'}
function exportCSV(){let data=[["RC","負責人","店號","餐廳","組別","工時回饋","GES回饋","系統數據","狀態"]].concat(rows().map(x=>[x.rc,x.manager,x.store_code,x.store_name,x.cohort==="new"?"新增":"既有",x.labor?"已回饋":"未回饋",x.ges?"已回饋":"未回饋",x.hasOps?"已匯入":"未匯入",statusText(x.status)]));let blob=new Blob(["\ufeff"+data.map(x=>x.map(csv).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="中央醃製回饋進度_"+el("weekFilter").value+".csv";a.click();URL.revokeObjectURL(u)}
async function copyPending(){let r=rows().filter(x=>x.status!=="done"),txt="中央醃製｜"+el("weekFilter").value+"待回饋\n"+r.map(x=>x.rc+"｜"+x.manager+"｜"+x.store_name+"("+x.store_code+")："+(!x.labor?"缺工時 ":"")+(!x.ges?"缺GES":"")).join("\n");try{await navigator.clipboard.writeText(txt);message("已複製"+r.length+"家待追蹤餐廳")}catch(e){message("複製失敗，可匯出CSV："+e.message,true)}}
function cell(c){let v=c.value;if(v&&typeof v==="object"){if("result" in v)return v.result;if("text" in v)return v.text;if("richText" in v)return v.richText.map(x=>x.text).join("")}return v}
function sheetRows(sheet){let rows=[];sheet.eachRow({includeEmpty:false},row=>{let cells=[];for(let j=1;j<=Math.min(sheet.columnCount,40);j++)cells.push(cell(row.getCell(j)));rows.push(cells)});return rows}
async function workbook(file){if(!window.XLSX)throw Error("Excel解析元件尚未載入，請重新整理網頁");try{const book=window.XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});if(!book||!Array.isArray(book.SheetNames)||!book.SheetNames.length)throw Error("找不到工作表");return {eachSheet(fn){for(const name of book.SheetNames){const sheet=book.Sheets[name];if(!sheet)continue;const data=window.XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:null,blankrows:false});const width=Math.min(40,data.reduce((m,row)=>Math.max(m,row.length),0));fn({name,columnCount:width,eachRow(options,cb){data.forEach((row,i)=>cb({getCell(j){return {value:row[j-1]}}},i+1))}})}}}}catch(e){throw Error(file.name+"：Excel工作表讀取失敗："+e.message)}}
const filled=v=>has(v)&&!(typeof v==="string"&&v.trim()==="");
function parseFeedback(w,file){let map=new Map(),known=new Set(S.stores.map(s=>s.store_code)),sheets=0,unknown=new Set();w.eachSheet(sheet=>{let rows=sheetRows(sheet);if(rows.length<2)return;let head=rows[0].map(x=>String(x||"").trim()),index=k=>head.indexOf(k);if(index("店號")<0||index("週起日")<0)return;let labor=index("實際醃漬工時")>=0,ges=index("好吃度(%)")>=0;if(!labor&&!ges)return;sheets++;for(let row of rows.slice(1)){let code=String(row[index("店號")]||"").trim(),week=dt(row[index("週起日")]);if(!code||!week)continue;if(!known.has(code)){unknown.add(code);continue}let get=k=>index(k)>=0?row[index(k)]:null,key=code+"|"+week,o=map.get(key)||{store_code:code,week_start:week},l=[get("實際醃漬工時"),get("異常原因"),get("改善行動")],g=[get("GES有效份數"),get("好吃度(%)"),get("雞肉品質相關顧客評論"),get("異常說明")];if(labor&&l.some(filled)){o.labor_submitted=true;if(filled(l[0]))o.marination_hours=n(l[0]);if(filled(l[1]))o.issue_reason=String(l[1]);if(filled(l[2]))o.improvement_action=String(l[2]);}
if(ges&&g.some(filled)){o.ges_submitted=true;if(filled(g[0]))o.ges_count=n(g[0]);if(filled(g[1])){let v=n(g[1]);o.ges_taste=v===null?null:(v>1?v/100:v)}if(filled(get("較前週(百分點)")))o.ges_wow_pp=n(get("較前週(百分點)"));if(filled(g[2]))o.chicken_comments=String(g[2]);if(filled(g[3]))o.abnormal_notes=String(g[3]);}
if(o.labor_submitted||o.ges_submitted)map.set(key,o)}});return {items:[...map.values()],sheets,unknown:[...unknown],file:file.name}}
function parseOps(w,file){let items=[],known=new Set(S.stores.map(s=>s.store_code)),unknown=new Set(),matched=0,marketAll=new Map(),marketTotals=new Map();let dates=file.name.match(/\d{4}-\d{2}-\d{2}/g),fileWeek=dates&&dates[0];w.eachSheet(s=>{let rows=sheetRows(s);if(rows.length<2)return;let head=rows[0].map(x=>String(x||"").trim()),ix=k=>head.indexOf(k),ci=ix("店號"),combined=ix("STR_NO&Name"),wi=ix("週起日");if(ci<0&&combined<0)return;if(wi<0&&!fileWeek)throw Error("找不到週起日，請保留原始報表檔名日期");matched++;for(let r of rows.slice(1)){let label=String(r[ci>=0?ci:combined]||"").trim(),code=label.match(/^[A-Z]{3}\d+/i)?.[0]?.toUpperCase(),isTotal=/^(total|grand total|全市場|總計|合計)$/i.test(label),week=wi>=0?(dt(r[wi])||(isTotal?fileWeek:null)):fileWeek;if((!code&&!isTotal)||!week)continue;let get=(...keys)=>{for(let k of keys){let i=ix(k);if(i>=0&&filled(r[i]))return n(r[i])}return null},o={store_code:code,week_start:week,forecast_sales:get("預估Sales","Sales(Manager)"),actual_sales:get("實際Sales","Sales"),budget_spmh:get("Budget SPMH"),recommended_hours:get("系統推薦工時","推薦工時"),scheduled_hours:get("排班工時"),actual_hours:get("實際工時","實際總工時"),spmh:get("SPMH"),sales_recommended_hours:get("實際Sales推薦工時"),labor_achievement:get("工時達成率")};if(isTotal){if(el("fullMarketOps").checked){if(marketTotals.has(week))throw Error(file.name+"："+week+" 有多筆 Total，請使用單一全市場完整報表");marketTotals.set(week,o)}continue}if(el("fullMarketOps").checked){
 const k=week+"|"+code;if(marketAll.has(k))throw Error(file.name+"：全市場報表同一店號與週別重複；請使用單一完整報表");marketAll.set(k,o)
 }if(!known.has(code)){unknown.add(code);continue}if(Object.keys(o).slice(2).some(k=>o[k]!==null))items.push(o)}});
 const market=[];if(el("fullMarketOps").checked){const all=[...marketAll.values()];for(const week of [...new Set(all.map(x=>x.week_start))]){
 const list=all.filter(x=>x.week_start===week),ids=new Set(list.map(x=>x.store_code));if(new Date(week+"T00:00:00Z").getUTCDay()!==1||week<TREND_START)throw Error(week+"：週起日需為週一");
 if(ids.size<=known.size||[...known].some(k=>!ids.has(k)))throw Error(file.name+"："+week+" 並未涵蓋全部Pilot餐廳及其他市場餐廳，請確認是完整全市場報表");
 const official=marketTotals.get(week),fields=["actual_sales","actual_hours","recommended_hours"];if(official&&!fields.every(k=>nonnegative(official[k])))throw Error(file.name+"："+week+" 報表 Total 有缺值，請確認原始報表");if(!official&&!list.every(x=>fields.every(k=>nonnegative(x[k]))))throw Error(file.name+"："+week+" 有餐廳缺少實際Sales、實際工時或推薦工時，請確認完整報表，或使用全市場彙總範本");
 const np=list.filter(x=>!known.has(x.store_code)),detail=np.every(x=>fields.every(k=>nonnegative(x[k])));
 market.push({week_start:week,store_count:ids.size,actual_sales:official?official.actual_sales:sum(list,"actual_sales"),actual_hours:official?official.actual_hours:sum(list,"actual_hours"),recommended_hours:official?official.recommended_hours:sum(list,"recommended_hours"),...(detail?{nonpilot_store_count:np.length,nonpilot_actual_sales:sum(np,"actual_sales"),nonpilot_actual_hours:sum(np,"actual_hours"),nonpilot_recommended_hours:sum(np,"recommended_hours")}: {})});
 }}
 return {items,market,invalid:!matched,unknown:[...unknown],file:file.name}}
async function importFiles(kind){if(S.busy)return;if(!S.stores.length){message("無法取得餐廳名單，請重新整理並確認管理員權限",true);return}let inp=el(kind==="feedback"?"feedbackFiles":"opsFiles"),files=[...inp.files];if(!files.length){message("請先選擇Excel檔案",true);return}S.busy=true;let btn=el(kind==="feedback"?"importFeedback":"importOps"),original=btn.textContent;btn.disabled=true;btn.textContent="正在匯入…";let log=[],total=0;try{for(let f of files){let w=await workbook(f),p=kind==="feedback"?parseFeedback(w,f):parseOps(w,f);if(kind==="feedback"&&!p.sheets)throw Error(f.name+"：找不到回饋公版頁籤");if(kind==="ops"&&p.invalid)throw Error(f.name+"：系統報表必須包含店號及週起日，RC彙總無法分配至40店");if(p.unknown.length)log.push(p.market?.length?"全市場另含 "+p.unknown.length+" 家非Pilot餐廳；已納入市場彙總":"排除非Pilot店號："+p.unknown.join("、"));for(let i=0;i<p.items.length;i+=150){let batch=p.items.slice(i,i+150),result=await api("/rest/v1/rpc/"+(kind==="feedback"?"cm_upsert_feedback":"cm_upsert_ops"),{p_items:batch,p_filename:f.name});total+=Number(result)||0}if(p.market?.length){const marketCount=Number(await api("/rest/v1/rpc/cm_upsert_market",{p_items:p.market,p_filename:f.name}))||0;log.push("全市場 OP 彙總成功 "+marketCount+" 週（有報表 Total 時優先採用）")}log.push(f.name+"：有效資料 "+p.items.length+" 筆（空白預填列不計）")}el("importResult").textContent=log.join("\n")+"\n成功 "+total+" 筆";el("importResult").style.whiteSpace="pre-wrap";await load({latest:true});if(total===0)message("未匯入任何資料，請檢查欄位、店號及實際填答內容",true);else message("匯入完成：成功 "+total+" 筆")}catch(e){el("importResult").textContent=log.join("\n")+"\n錯誤："+e.message;message("匯入失敗："+e.message,true)}finally{S.busy=false;btn.disabled=false;btn.textContent=original}}

const TREND_GROUPS=[{id:"market",label:"非 Pilot 市場",color:"#657181"},{id:"total",label:"Pilot Total",color:"#c52b43"},{id:"existing",label:"2→6 項",color:"#2476b0"},{id:"new",label:"0→6 項",color:"#188979"}];
const TREND_METRICS=[
 {id:"spmh",label:"SPMH",unit:"元 / 工時",digits:0},
 {id:"sales",label:"平均單店 Sales",unit:"元 / 店",digits:0},
 {id:"hours",label:"平均單店實際工時",unit:"小時 / 店",digits:1},
 {id:"control",label:"工時控制率",unit:"實際 ÷ 系統推薦",digits:1,percent:true},
 {id:"ges",label:"GES 好吃度",unit:"有效問卷加權",digits:1,percent:true},
 {id:"marination",label:"平均單店醃製工時",unit:"小時 / 店",digits:1}
];
const BASELINE_END="2027-01-04",LAUNCH_WEEK="2027-01-11",TREND_START="2026-11-30";
function value(v){return n(v)}
function valid(v){return value(v)!==null}
function nonnegative(v){return valid(v)&&value(v)>=0}
function positive(v){return valid(v)&&value(v)>0}
function sum(a,k){return a.reduce((s,x)=>s+value(x[k]),0)}
function measure(v,c,t){return {v:Number.isFinite(v)?v:null,c:c??null,t:t??null}}
function meanMetric(a,k,t){const r=a.filter(x=>nonnegative(x[k]));return measure(r.length?sum(r,k)/r.length:null,r.length,t)}
function ratioMetric(a,num,den,t,scale=1){const r=a.filter(x=>nonnegative(x[num])&&positive(x[den]));return measure(r.length?sum(r,num)/sum(r,den)*scale:null,r.length,t)}
function gesMetric(a,t){const r=a.filter(x=>positive(x.ges_count)&&nonnegative(x.ges_taste)&&value(x.ges_taste)<=1);return measure(r.length?r.reduce((s,x)=>s+value(x.ges_taste)*value(x.ges_count),0)/sum(r,"ges_count")*100:null,r.length,t)}
function marketMetrics(m){const out={};for(const k of TREND_METRICS)out[k.id]=measure(null,null,null);if(!m)return out;const c=positive(m.store_count)?value(m.store_count):null;const r=(num,den,s=1)=>nonnegative(m[num])&&positive(m[den])?measure(value(m[num])/value(m[den])*s,c,c):measure(null,null,c);out.spmh=r("actual_sales","actual_hours");out.sales=r("actual_sales","store_count");out.hours=r("actual_hours","store_count");out.control=r("actual_hours","recommended_hours",100);out.ges=measure(nonnegative(m.ges_taste)&&value(m.ges_taste)<=1&&positive(m.ges_count)?value(m.ges_taste)*100:null,null,null);return out}
function nonpilotMarket(m,ops,stores){
 if(!m)return null;
 const ids=new Set(stores.map(s=>s.store_code)),pilot=ops.filter(o=>ids.has(o.store_code));
 const fields=["actual_sales","actual_hours","recommended_hours"],np={ges_count:m.nonpilot_ges_count,ges_taste:m.nonpilot_ges_taste,ges_stores:m.nonpilot_ges_stores};
 if(positive(m.nonpilot_store_count)&&fields.every(k=>nonnegative(m["nonpilot_"+k]))){
 np.store_count=value(m.nonpilot_store_count);for(const k of fields)np[k]=value(m["nonpilot_"+k]);np.ops_source="非Pilot逐店加總";
 }else if(ids.size>0&&pilot.length===ids.size&&new Set(pilot.map(o=>o.store_code)).size===ids.size&&positive(m.store_count)&&value(m.store_count)>ids.size&&fields.every(k=>nonnegative(m[k])&&pilot.every(o=>nonnegative(o[k]))&&value(m[k])>=sum(pilot,k))){
 np.store_count=value(m.store_count)-ids.size;for(const k of fields)np[k]=value(m[k])-sum(pilot,k);np.ops_source="全市場彙總扣除同期完整Pilot";
 }return np;
}
function buildTrend(h,rc,end,scope="nonpilot"){
 const weeks=[];for(let w=TREND_START;w<=end&&weeks.length<260;w=shiftWeek(w,7))weeks.push(w);
 const groups=TREND_GROUPS.map(g=>({...g,label:g.id==="market"?(scope==="all"?"全市場":"非 Pilot 市場"):g.label,stores:(h.stores||[]).filter(s=>(rc==="all"||s.rc===rc)&&(g.id==="total"||s.cohort===g.id))}));
 const result=weeks.map(w=>{
   const ops=h.ops.filter(x=>x.week_start===w),fb=h.feedback.filter(x=>x.week_start===w),market=h.market.find(x=>x.week_start===w),comparator=scope==="all"?market:nonpilotMarket(market,ops,h.stores||[]),values={market:marketMetrics(comparator)};
   const officialGes=Array.isArray(market?.pilot_ges)&&market.pilot_ges.length===(h.stores||[]).length?market.pilot_ges:null;
   for(const g of groups.filter(g=>g.id!=="market")){
     const ids=new Set(g.stores.map(s=>s.store_code)),o=ops.filter(x=>ids.has(x.store_code)),f=fb.filter(x=>ids.has(x.store_code)),t=ids.size,ges=(officialGes||fb).filter(x=>ids.has(x.store_code));
     values[g.id]={spmh:ratioMetric(o,"actual_sales","actual_hours",t),sales:meanMetric(o,"actual_sales",t),hours:meanMetric(o,"actual_hours",t),control:ratioMetric(o,"actual_hours","recommended_hours",t,100),ges:gesMetric(ges,t),marination:meanMetric(f,"marination_hours",t)};
   }return {week:w,values,marketStores:comparator?.store_count??comparator?.ges_stores??null,opsSource:scope==="all"?"全市場報表":comparator?.ops_source??null,gesSource:officialGes?"同一份GES原始報表":"RC回饋"};
 });
 const baselines={};
 for(const g of groups){baselines[g.id]={};for(const m of TREND_METRICS){const a=result.filter(x=>x.week<=BASELINE_END&&x.week<=completedWeek()).map(x=>x.values[g.id][m.id].v).filter(v=>v!==null);baselines[g.id][m.id]=a.length?a.reduce((s,v)=>s+v,0)/a.length:null}}
 return {weeks:result,groups,baselines,scope};
}
function delta(v,b,m){return v===null||b===null?null:m.percent?v-b:b===0?null:(v/b-1)*100}
function signed(v,d=1,suffix="%"){return v===null?"—":(v>0?"+":"")+fmt(v,d)+suffix}
function metricFmt(v,m){return v===null?"—":fmt(v,m.digits)+(m.percent?"%":"")}
function shortDate(w){return w.slice(5).replace("-","/")}
function trendValue(tr,week,g,m,mode){const v=week.values[g][m.id].v;return mode==="change"?delta(v,tr.baselines[g][m.id],m):v}
function trendFmt(v,m,mode){return mode==="change"?signed(v,1,m.percent?" pp":"%"):metricFmt(v,m)}
function trendChart(tr,m,mode){
 const weeks=tr.weeks,latest=weeks.at(-1);
 const vals=weeks.flatMap(w=>tr.groups.map(g=>trendValue(tr,w,g.id,m,mode))).filter(v=>v!==null);
 let svg='<div class="trend-empty">尚無可比較資料</div>';
 if(vals.length){
   const W=760,H=280,L=92,R=23,T=30,B=44,P=W-L-R,Q=H-T-B;
   let lo=Math.min(...vals),hi=Math.max(...vals);
   if(mode==="change"){lo=Math.min(lo,0);hi=Math.max(hi,0)}
   const pad=Math.max((hi-lo)*.12,Math.abs(hi)*.02,.4);lo-=pad;hi+=pad;
   if(mode==="actual")lo=Math.max(0,lo);
   const x=i=>L+(weeks.length===1?P/2:i*P/(weeks.length-1)),y=v=>T+Q-(v-lo)*Q/(hi-lo);
   let s='<svg class="trend-plot" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+safe(m.label+'每週趨勢')+'">';
   for(let j=0;j<=4;j++){const v=lo+(hi-lo)*j/4,yy=y(v);s+='<line class="axis" x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'"/><text text-anchor="end" x="'+(L-10)+'" y="'+(yy+4)+'">'+safe(mode==="change"?fmt(v,1)+(m.percent?"pp":"%"):metricFmt(v,m))+'</text>'}
   if(mode==="change"&&lo<0&&hi>0)s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(0)+'" y2="'+y(0)+'" stroke="#97a5b3" stroke-dasharray="3 3"/>';
   for(let i=0;i<weeks.length;i++){if(i===0||i===weeks.length-1||i%Math.max(1,Math.ceil(weeks.length/10))===0)s+='<text x="'+x(i)+'" y="'+(H-17)+'" text-anchor="middle">'+shortDate(weeks[i].week)+'</text>'}
   const launch=weeks.findIndex(w=>w.week===LAUNCH_WEEK);
   if(launch>=0)s+='<line class="launch" x1="'+x(launch)+'" x2="'+x(launch)+'" y1="'+T+'" y2="'+(H-B)+'"/><text class="launch-label" x="'+(x(launch)+(launch>weeks.length*.75?-6:6))+'" y="16" text-anchor="'+(launch>weeks.length*.75?"end":"start")+'">1/12 啟動</text>';
   for(const g of tr.groups){
     let path="",prev=false,dots="";
     for(let i=0;i<weeks.length;i++){
       const v=trendValue(tr,weeks[i],g.id,m,mode);if(v===null){prev=false;continue}
       const xx=x(i),yy=y(v);path+=(prev?" L":" M")+xx+" "+yy;prev=true;
       const p=weeks[i].values[g.id][m.id],coverage=p.c===null?"":("｜"+p.c+"/"+p.t+" 店");
       dots+='<circle cx="'+xx+'" cy="'+yy+'" r="4.8" fill="'+g.color+'" stroke="#fff" stroke-width="1.5"><title>'+safe(weeks[i].week+"｜"+g.label+"："+trendFmt(v,m,mode)+coverage)+'</title></circle>';
     }
     s+='<path d="'+path+'" stroke="'+g.color+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" '+(g.id==="market"?'stroke-dasharray="7 5"':'')+'/>'+dots;
   }
   svg=s+'</svg>';
 }
 let labels=tr.groups.map(g=>{const p=latest?.values[g.id][m.id],v=latest?trendValue(tr,latest,g.id,m,mode):null;return '<div><span>'+g.label+'</span><b style="color:'+g.color+'">'+safe(trendFmt(v,m,mode))+'</b><span>'+(p&&p.c!==null&&p.t>0?p.c+"/"+p.t+" 店":(v===null?"無資料":"已匯入"))+'</span></div>'}).join("");
 return '<article class="panel trend-card"><h2>'+m.label+'</h2><p class="muted small">'+(mode==="change"?"較啟動前基準變化（"+(m.percent?"百分點":"%")+"）":m.unit)+'</p>'+svg+'<div class="trend-chart-latest">'+labels+'</div></article>';
}
function renderTrends(){
 const h=S.history,notice=el("trendStatus");if(!h||historyError){notice.classList.add("attention");notice.textContent=historyError?"趨勢讀取失敗："+historyError:"尚未取得歷史資料";el("trendCharts").innerHTML="";el("trendRows").innerHTML="";return}
 const end=el("weekFilter").value||latestWeekDate(h),rc=el("rcFilter").value,mode=el("trendMode").value,scope=el("trendMarket").value,tr=buildTrend(h,rc,end,scope);
 el("trendMarketLabel").textContent=tr.groups[0].label;const selectedMarket=tr.weeks.at(-1)?.marketStores;
 el("trendLegend").innerHTML=tr.groups.map(g=>'<span><i style="background:'+g.color+'"></i>'+g.label+(g.id==="market"?(positive(selectedMarket)?"（"+selectedMarket+"店）":""):"（"+g.stores.length+"店）")+'</span>').join("");
 el("trendPeriod").textContent=TREND_START+" 至 "+end+"｜"+(rc==="all"?"全部 Pilot 區域":rc)+"｜每週一為週起日";
 const marketWeeks=tr.weeks.filter(w=>Object.values(w.values.market).some(p=>p.v!==null)).length;
 notice.classList.toggle("attention",marketWeeks===0);
 const missingGES=tr.weeks.filter(w=>w.values.market.ges.v===null&&w.week<=completedWeek()).length,derived=tr.weeks.filter(w=>w.opsSource==="全市場彙總扣除同期完整Pilot").length;
 notice.textContent=(marketWeeks===0?"目前尚無可比較的市場資料。":"市場有有效數據 "+marketWeeks+"／"+tr.weeks.length+" 週。")+(scope==="nonpilot"?" 已排除全部 Pilot 餐廳，不受 RC 篩選影響。":" 含 Pilot 餐廳。")+(derived?" "+derived+" 週 OP 由全市場彙總扣除同期完整40店。":"")+(missingGES?" "+missingGES+" 週市場 GES 缺值；請上傳同週 GES 原始報表。":"")+"　未取得同源 Pilot GES 時，Pilot 暫顯示 RC 回饋。";
 el("trendCharts").innerHTML=TREND_METRICS.map(m=>trendChart(tr,m,mode)).join("");
 const w=tr.weeks.at(-1),prev=tr.weeks.at(-2);el("trendRows").innerHTML=w?TREND_METRICS.map(m=>{const p=w.values.total[m.id].v,market=w.values.market[m.id].v,old=prev?prev.values.total[m.id].v:null;const cmp=delta(p,market,m),wow=delta(p,old,m);
 return '<tr><td><strong>'+m.label+'</strong></td>'+tr.groups.map(g=>{const z=w.values[g.id][m.id];return '<td>'+metricFmt(z.v,m)+(z.c!==null&&z.t>0?'<small>'+z.c+'/'+z.t+'店</small>':'')+'</td>'}).join("")+'<td>'+signed(cmp,1,m.percent?" pp":"%")+'</td><td>'+signed(wow,1,m.percent?" pp":"%")+'</td></tr>'}).join(""):'<tr><td colspan="7">無資料</td></tr>';
}
function exportTrend(){
 if(!window.XLSX||!S.history||historyError){message("尚未取得趨勢資料或 Excel 元件",true);return}
 const tr=buildTrend(S.history,el("rcFilter").value,el("weekFilter").value,el("trendMarket").value),data=[["週起日","指標","單位","組別","實際值","較前期基準變化","有效店數","應有店數","來源"]];
 for(const w of tr.weeks)for(const m of TREND_METRICS)for(const g of tr.groups){const p=w.values[g.id][m.id],d=delta(p.v,tr.baselines[g.id][m.id],m);data.push([w.week,m.label,m.percent?"%":m.unit,g.label,p.v===null?null:Number(p.v.toFixed(m.digits)),d===null?null:Number(d.toFixed(1)),p.c,p.t,m.id==="ges"?(g.id==="market"?"同週原始市場GES":w.gesSource):(g.id==="market"?w.opsSource:"Pilot OP／回饋")])}
 const book=XLSX.utils.book_new(),sheet=XLSX.utils.aoa_to_sheet(data);sheet["!cols"]=[{wch:15},{wch:25},{wch:22},{wch:17},{wch:15},{wch:20},{wch:14},{wch:14}];XLSX.utils.book_append_sheet(book,sheet,"每週趨勢");XLSX.writeFile(book,"中央醃製_每週趨勢_"+el("weekFilter").value+".xlsx");
}

function parseGesMarket(w,file,week){
 if(!week||week<TREND_START||new Date(week+"T00:00:00Z").getUTCDay()!==1)throw Error("請選擇報表實際涵蓋的週起日（週一，2026/11/30起）");
 let found=0,seen=new Set(),count=0,weighted=0,nonCount=0,nonWeighted=0,nonStores=0,pilotGes=[];
 const clean=v=>String(v??"").replace(/[\s　]/g,"").replace(/臺/g,"台").trim(),errors=[],pilotNames=new Map((S.stores||[]).map(s=>[clean(s.store_name),s.store_code]));
 if(!pilotNames.size||pilotNames.size!==(S.stores||[]).length)throw Error("找不到完整、不重複的Pilot餐廳名單，請重新整理網站");
 w.eachSheet(sheet=>{
 const rows=sheetRows(sheet);if(!rows.length)return;
 const header=rows.findIndex(row=>{const h=row.map(clean);return h.includes("餐廳")&&h.includes("計數")&&h.includes("餐點好吃度OSAT")});
 if(header<0)return;
 found++;
 const h=rows[header].map(clean),ci=h.indexOf("餐廳"),ni=h.indexOf("計數"),ti=h.indexOf("餐點好吃度OSAT");
 for(const row of rows.slice(header+1)){
 const name=clean(row[ci]);if(!name)continue;
 if(/^(total|grandtotal|總計|合計|全市場)$/i.test(name))continue;
 if(seen.has(name)){errors.push(name+" 重複出現");continue}seen.add(name);
 const rawCount=row[ni],rawTaste=row[ti],c=filled(rawCount)?n(rawCount):null;
 if(c===null||!Number.isInteger(c)||c<0){errors.push(name+" 計數無效");continue}
 const code=pilotNames.get(name);if(c===0){if(code)pilotGes.push({store_code:code,ges_count:0,ges_taste:null});else nonStores++;continue}
 const raw=String(rawTaste??"").trim(),t=n(rawTaste);
 const ratio=t===null?null:raw.endsWith("%")?t/100:t>1?t/100:t;
 if(ratio===null||ratio<0||ratio>1){errors.push(name+" 好吃度無效");continue}
 count+=c;weighted+=c*ratio;if(code)pilotGes.push({store_code:code,ges_count:c,ges_taste:ratio});else{nonStores++;nonCount+=c;nonWeighted+=c*ratio}
 }
 });
 if(!found)throw Error(file.name+"：找不到「餐廳、計數、餐點好吃度OSAT」欄位");
 if(errors.length)throw Error("報表含無效資料："+errors.slice(0,5).join("、")+(errors.length>5?" 等 "+errors.length+" 筆":""));
 if(!count||!seen.size)throw Error("報表沒有有效問卷");
 const missing=[...pilotNames.keys()].filter(name=>!seen.has(name));if(missing.length)throw Error("無法確認完整排除Pilot：缺少 "+missing.length+" 家（"+missing.slice(0,6).join("、")+"），請確認原始報表名稱和範圍");
 if(!nonCount||!nonStores)throw Error("沒有非Pilot餐廳有效問卷");
 return {stores:seen.size,nonStores,item:{week_start:week,ges_count:count,ges_taste:weighted/count,nonpilot_ges_stores:nonStores,nonpilot_ges_count:nonCount,nonpilot_ges_taste:nonWeighted/nonCount,pilot_ges:pilotGes}};
}
function gesMarketPeriod(){
 const week=el("gesMarketWeek").value;
 const ok=!!week&&week>=TREND_START&&new Date(week+"T00:00:00Z").getUTCDay()===1;
 el("gesMarketPeriod").textContent=ok?week+" ～ "+shiftWeek(week,6):week?"請選擇週一":"請先選擇報表對應週別";
 return ok?week:null;
}
let gesPreviewVersion=0;
async function previewGesMarket(){
 const version=++gesPreviewVersion,preview=el("gesMarketPreview"),file=el("gesMarketFile").files[0],week=gesMarketPeriod();
 preview.classList.remove("ges-preview-ok","ges-preview-error");preview.textContent="";
 if(!file||!week)return;
 try{const p=parseGesMarket(await workbook(file),file,week);if(version!==gesPreviewVersion)return;preview.classList.add("ges-preview-ok");
 preview.textContent="預覽｜"+p.stores+" 家餐廳・"+fmt(p.item.ges_count)+" 份問卷・加權好吃度 "+fmt(p.item.ges_taste*100,2)+"%｜非Pilot "+p.nonStores+" 家・"+fmt(p.item.nonpilot_ges_count)+" 份・"+fmt(p.item.nonpilot_ges_taste*100,2)+"%（依原報表百分比估算）"}
 catch(e){if(version!==gesPreviewVersion)return;preview.classList.add("ges-preview-error");preview.textContent=e.message}
}
async function importGesMarket(){
 if(S.busy)return;
 const week=gesMarketPeriod(),file=el("gesMarketFile").files[0];if(!week){message("請先選擇 GES 報表實際涵蓋的週起日（週一）",true);return}if(!file){message("請選擇 GES 原始 Excel",true);return}
 S.busy=true;const btn=el("importGesMarket");btn.disabled=true;btn.textContent="正在檢查…";try{
 const p=parseGesMarket(await workbook(file),file,week);
 const currentMarket=S.history?.market?.find(m=>m.week_start===week),expected=currentMarket?.store_count;
 const coverage=positive(expected)&&p.stores!==Number(expected)?"\n注意：GES餐廳數 "+p.stores+" 與該週 OP 市場餐廳數 "+expected+" 不同，請確認是否使用完整全市場報表。":"";
 if(!window.confirm("確認這份報表是 "+week+" ～ "+shiftWeek(week,6)+" 的完整全市場 GES？\n\n"+p.stores+" 家餐廳、"+fmt(p.item.ges_count)+" 份問卷、加權好吃度 "+fmt(p.item.ges_taste*100,2)+"%\n非Pilot "+p.nonStores+" 家："+fmt(p.item.nonpilot_ges_taste*100,2)+"%"+coverage))return;
 btn.textContent="正在匯入…";
 const total=Number(await api("/rest/v1/rpc/cm_upsert_market",{p_items:[p.item],p_filename:file.name}))||0;
 if(!total)throw Error("未成功寫入 GES 資料");
 el("importResult").textContent=week+"｜全市場 GES 匯入成功\n"+p.stores+" 家餐廳｜"+fmt(p.item.ges_count)+" 份問卷｜加權好吃度 "+fmt(p.item.ges_taste*100,2)+"%（依報表數字）\n非Pilot "+p.nonStores+" 店："+fmt(p.item.nonpilot_ges_count)+" 份、"+fmt(p.item.nonpilot_ges_taste*100,2)+"%";el("importResult").style.whiteSpace="pre-wrap";await load({latest:true});message("全市場 GES 匯入完成："+week+"｜"+fmt(p.item.ges_taste*100,2)+"%")
 }catch(e){el("importResult").textContent="GES 匯入失敗："+e.message;message("GES 匯入失敗："+e.message,true)}
 finally{S.busy=false;btn.disabled=false;btn.textContent="確認並匯入 GES"}
}

const MARKET_HEADERS=["週起日","全市場餐廳數","實際Sales合計","實際工時合計","系統推薦工時合計","GES有效份數","GES好吃度(%)"];
function marketTemplate(){
 if(!window.XLSX){message("Excel 元件尚未載入",true);return}
 const b=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([MARKET_HEADERS,[el("weekFilter").value,null,null,null,null,null,null]]);
 s["!cols"]=MARKET_HEADERS.map(k=>({wch:22}));XLSX.utils.book_append_sheet(b,s,"全市場週彙總");XLSX.writeFile(b,"中央醃製_全市場週彙總範本.xlsx");
}
function parseMarket(w,file){
 let found=false,items=new Map();w.eachSheet(s=>{const a=sheetRows(s);if(!a.length)return;const headers=a[0].map(x=>String(x??"").trim()),ix=k=>headers.indexOf(k);if(ix("週起日")<0||!MARKET_HEADERS.slice(1).some(k=>ix(k)>=0))return;found=true;
 for(const r of a.slice(1)){const read=k=>ix(k)<0?null:r[ix(k)],raw=MARKET_HEADERS.slice(1).map(read);if(!raw.some(filled))continue;
 const week=dt(read("週起日"));if(!week||week<TREND_START||new Date(week+"T00:00:00Z").getUTCDay()!==1)throw Error(file.name+"：週起日須為週一（2026/11/30起）");
 const vals=raw.map(v=>filled(v)?n(v):null);if(raw.some((v,i)=>filled(v)&&(vals[i]===null||vals[i]<0)))throw Error(file.name+"："+week+" 含無效或負數欄位");
 const [c,sales,hours,rec,ges,taste]=vals;if(c!==null&&(!Number.isInteger(c)||c<=0))throw Error(week+"：全市場餐廳數須為正整數");if(ges!==null&&!Number.isInteger(ges))throw Error(week+"：GES有效份數須為整數");
 const t=taste===null?null:taste>1?taste/100:taste;if(t!==null&&t>1)throw Error(week+"：GES好吃度不得大於100%");
 if(items.has(week))throw Error(file.name+"：同一週只能有一筆完整全市場彙總");
 items.set(week,{week_start:week,store_count:c,actual_sales:sales,actual_hours:hours,recommended_hours:rec,ges_count:ges,ges_taste:t});
 }});if(!found)throw Error(file.name+"：請使用全市場週彙總範本");return [...items.values()];
}
async function importMarket(){
 if(S.busy)return;const files=[...el("marketFiles").files];if(!files.length){message("請先選擇全市場 Excel",true);return}
 S.busy=true;const btn=el("importMarket");btn.disabled=true;btn.textContent="正在匯入…";let log=[],total=0;
 try{const parsed=[];for(const file of files)parsed.push({file,items:parseMarket(await workbook(file),file)});
 for(const p of parsed){for(let i=0;i<p.items.length;i+=150)total+=Number(await api("/rest/v1/rpc/cm_upsert_market",{p_items:p.items.slice(i,i+150),p_filename:p.file.name}))||0;log.push(p.file.name+"：有效週別 "+p.items.length+" 筆")}
 el("importResult").textContent=log.join("\n")+"\n成功 "+total+" 筆";el("importResult").style.whiteSpace="pre-wrap";await load({latest:true});message(total?"全市場匯入完成："+total+" 週":"沒有有效的全市場資料",!total)
 }catch(e){el("importResult").textContent=log.join("\n")+"\n錯誤："+e.message;message("全市場匯入失敗："+e.message,true)}
 finally{S.busy=false;btn.disabled=false;btn.textContent="上傳全市場資料"}
}

el("weekFilter").value=completedWeek();
el("gesMarketWeek").addEventListener("change",previewGesMarket);el("gesMarketFile").addEventListener("change",previewGesMarket);el("importGesMarket").addEventListener("click",importGesMarket);
el("latestWeek").addEventListener("click",()=>load({latest:true}));el("openTrends").addEventListener("click",()=>showTab("trends"));el("trendMode").addEventListener("change",renderTrends);el("trendMarket").addEventListener("change",renderTrends);el("exportTrend").addEventListener("click",exportTrend);el("marketTemplate").addEventListener("click",marketTemplate);el("importMarket").addEventListener("click",importMarket);
el("loginForm").addEventListener("submit",login);el("sendOtp").addEventListener("click",otp);el("verifyOtp").addEventListener("click",verify);el("logoutButton").addEventListener("click",logout);el("refreshButton").addEventListener("click",()=>load());el("weekFilter").addEventListener("change",()=>{let w=el("weekFilter").value;if(!w){el("weekFilter").value=S.history?latestWeekDate(S.history):completedWeek()}else{const day=(new Date(w+"T00:00:00Z").getUTCDay()+6)%7;el("weekFilter").value=shiftWeek(w,-day)}load({history:false})});el("rcFilter").addEventListener("change",render);el("storeSearch").addEventListener("input",renderFeedback);el("statusFilter").addEventListener("change",renderFeedback);el("cohortFilter").addEventListener("change",renderAnalytics);el("copyPending").addEventListener("click",copyPending);el("exportCsv").addEventListener("click",exportCSV);el("importFeedback").addEventListener("click",()=>importFiles("feedback"));el("importOps").addEventListener("click",()=>importFiles("ops"));document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));showTab("overview");
try{let c=JSON.parse(sessionStorage.getItem("cm_session")||"null");if(c&&c.token){S.token=c.token;S.refresh=c.refresh;S.email=c.email;enter()}}catch(e){}
