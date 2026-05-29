// ─────────────────── DATA ───────────────────
const NAMES = [
  "Aarav Sharma","Aditi Patel","Arjun Mehta","Ananya Singh","Ayush Joshi",
  "Bhavna Rao","Chirag Gupta","Deepika Verma","Dev Nair","Divya Iyer",
  "Farhan Khan","Garima Mishra","Harsh Agarwal","Isha Kapoor","Jay Trivedi",
  "Kavita Desai","Kiran Reddy","Lakshmi Choudhary","Manish Tiwari","Meera Bose",
  "Mohit Saxena","Nisha Pandey","Nitin Jain","Pallavi Srivastava","Pranav Kumar",
  "Priya Malhotra","Rahul Chatterjee","Ritu Ghosh","Rohit Singh","Sakshi Bajaj",
  "Sameer Ahuja","Shreya Pillai","Siddharth Banerjee","Simran Arora","Sneha Deshpande",
  "Soham Pawar","Sonali Mukherjee","Suresh Yadav","Swati Shah","Tanvi Nayak",
  "Tarun Biswas","Usha Menon","Varun Thakur","Vidya Krishnamurthy","Vijay Patil",
  "Vikas Goel","Vinay Dubey","Vishal Sethi","Yamini Tripathi","Zara Mirza"
];
const DEPTS=["CSE","ECE","ME","Civil","EEE"];
const DEPT_COLORS={"CSE":"var(--accent)","ECE":"var(--present)","ME":"var(--late)","Civil":"var(--absent)","EEE":"#b48eff"};

function rnd(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function seededRnd(seed){let x=Math.sin(seed+1)*10000;return x-Math.floor(x)}

// Generate 50 students
const students = NAMES.map((name,i)=>{
  const dept = DEPTS[i%5];
  const totalDays = 30;
  const presentDays = rnd(16,30);
  const lateDays = rnd(0,3);
  const absentDays = totalDays - presentDays - lateDays;
  // week trend (last 7 days)
  const trend = Array.from({length:7},()=>rnd(0,1));
  return {
    id:i+1,
    roll:`2025${String(i+1).padStart(3,'0')}`,
    name,dept,
    presentDays,lateDays,absentDays,totalDays,
    trend,
    todayStatus: null,
    avatarColor: ['#6c8fff','#5be0a8','#ffd166','#ff6b6b','#b48eff'][i%5]
  };
});

function initials(name){return name.split(' ').map(n=>n[0]).join('').slice(0,2)}
function getPct(s){return Math.round((s.presentDays/s.totalDays)*100)}

// ─── TODAY DATE ───
const today = new Date();
const todayStr = today.toLocaleDateString('en-IN',{weekday:'short',year:'numeric',month:'short',day:'numeric'});
document.getElementById('today-date').textContent = todayStr;
document.getElementById('att-date').textContent = todayStr;

// ─── POPULATE DEPT SELECTS ───
['att-dept','stu-dept'].forEach(id=>{
  const sel = document.getElementById(id);
  DEPTS.forEach(d=>sel.innerHTML+=`<option value="${d}">${d}</option>`);
});

// ─── PAGINATION STATE ───
let attPage=1, stuPage=1;
const PER=10;

// ─── UTILS ───
function toast(msg,col='var(--present)'){
  const t=document.getElementById('toast');
  t.textContent=msg; t.style.borderColor=col;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2200);
}

function statusBadge(s){
  if(!s) return `<span class="badge badge-none">—</span>`;
  const cls = s==='Present'?'badge-present':s==='Absent'?'badge-absent':'badge-late';
  return `<span class="badge ${cls}">${s}</span>`;
}

function actionBtns(id){
  return `<div style="display:flex;gap:5px">
    <button class="btn btn-sm btn-present" onclick="mark(${id},'Present')">P</button>
    <button class="btn btn-sm btn-absent" onclick="mark(${id},'Absent')">A</button>
    <button class="btn btn-sm btn-late" onclick="mark(${id},'Late')">L</button>
  </div>`;
}

function pctBar(pct){
  const col = pct>=75?'var(--present)':pct>=50?'var(--late)':'var(--absent)';
  const txt = `${pct}%`;
  return `<div class="pct-wrap"><div class="pct-bar"><div class="pct-fill" style="width:${pct}%;background:${col}"></div></div><span class="pct-txt" style="color:${col}">${txt}</span></div>`;
}

function miniChart(trend){
  const max=Math.max(...trend,1);
  const bars = trend.map(v=>{
    const h = Math.max(4,Math.round((v/max)*24));
    const c = v>0?'var(--present)':'var(--border)';
    return `<div class="mini-bar" style="height:${h}px;background:${c}"></div>`;
  }).join('');
  return `<div class="mini-chart">${bars}</div>`;
}

function paginateHTML(items,page,infoId,pagesId,renderFn){
  const total=items.length;
  const totalPages=Math.max(1,Math.ceil(total/PER));
  const start=(page-1)*PER, end=Math.min(start+PER,total);
  document.getElementById(infoId).textContent=`Showing ${start+1}–${end} of ${total}`;
  let pHTML='';
  for(let p=1;p<=totalPages;p++){
    pHTML+=`<button class="page-btn${p===page?' active':''}" onclick="gotoPage('${infoId}',${p})">${p}</button>`;
  }
  document.getElementById(pagesId).innerHTML=pHTML;
  return items.slice(start,end);
}

function gotoPage(infoId,p){
  if(infoId==='att-info'){attPage=p;renderAttTable();}
  else{stuPage=p;renderStuTable();}
}

// ─── ATTENDANCE TABLE ───
function filterAttStudents(){
  const q=document.getElementById('att-search').value.toLowerCase();
  const f=document.getElementById('att-filter').value;
  const d=document.getElementById('att-dept').value;
  return students.filter(s=>{
    const mQ=!q||s.name.toLowerCase().includes(q)||s.roll.includes(q);
    const mF=f==='all'||f==='none'?(s.todayStatus===null?f==='none':f!=='none'?s.todayStatus===f:true):s.todayStatus===f;
    const mD=d==='all'||s.dept===d;
    if(f==='all') return mQ&&mD;
    if(f==='none') return mQ&&mD&&s.todayStatus===null;
    return mQ&&mD&&s.todayStatus===f;
  });
}

function renderAttTable(){
  const filtered = filterAttStudents();
  const page = paginateHTML(filtered,attPage,'att-info','att-pages');
  document.getElementById('att-tbody').innerHTML = page.map(s=>`
    <tr>
      <td class="roll-no">${s.roll}</td>
      <td><div class="name-cell"><div class="avatar" style="background:${s.avatarColor}22;color:${s.avatarColor}">${initials(s.name)}</div><div><div class="student-name">${s.name}</div></div></div></td>
      <td><span style="font-size:12px;color:var(--text2)">${s.dept}</span></td>
      <td>${statusBadge(s.todayStatus)}</td>
      <td>${actionBtns(s.id)}</td>
    </tr>`).join('');
  updateDash();
}

function mark(id,status){
  const s=students.find(x=>x.id===id);
  if(s){
    const prev=s.todayStatus;
    s.todayStatus=status;
    if(status==='Present'&&prev!=='Present') s.presentDays=Math.min(s.presentDays+1,s.totalDays);
    if(prev==='Present'&&status!=='Present') s.presentDays=Math.max(s.presentDays-1,0);
    renderAttTable();
    toast(`${s.name} marked ${status}`,status==='Present'?'var(--present)':status==='Absent'?'var(--absent)':'var(--late)');
  }
}

function markAll(status){
  students.forEach(s=>{
    const prev=s.todayStatus;
    s.todayStatus=status;
    if(status==='Present'&&prev!=='Present') s.presentDays=Math.min(s.presentDays+1,s.totalDays);
    if(prev==='Present'&&status!=='Present') s.presentDays=Math.max(s.presentDays-1,0);
  });
  renderAttTable();
  toast(`All students marked ${status}`,status==='Present'?'var(--present)':'var(--absent)');
}

// ─── STUDENTS TABLE ───
function renderStuTable(){
  const q=document.getElementById('stu-search').value.toLowerCase();
  const d=document.getElementById('stu-dept').value;
  const srt=document.getElementById('stu-sort').value;
  let list=students.filter(s=>{
    const mQ=!q||s.name.toLowerCase().includes(q)||s.roll.includes(q);
    const mD=d==='all'||s.dept===d;
    return mQ&&mD;
  });
  if(srt==='name') list.sort((a,b)=>a.name.localeCompare(b.name));
  else if(srt==='pct') list.sort((a,b)=>getPct(b)-getPct(a));
  else list.sort((a,b)=>a.id-b.id);
  const page=paginateHTML(list,stuPage,'stu-info','stu-pages');
  document.getElementById('stu-tbody').innerHTML=page.map(s=>`
    <tr>
      <td class="roll-no">${s.roll}</td>
      <td><div class="name-cell"><div class="avatar" style="background:${s.avatarColor}22;color:${s.avatarColor}">${initials(s.name)}</div><div><div class="student-name">${s.name}</div><div class="student-dept">${s.dept}</div></div></div></td>
      <td><span style="font-size:12px;background:${DEPT_COLORS[s.dept]}15;color:${DEPT_COLORS[s.dept]};padding:3px 9px;border-radius:20px;font-weight:500">${s.dept}</span></td>
      <td style="font-family:'DM Mono',monospace;font-size:13px">${s.presentDays}<span style="color:var(--text3)">/${s.totalDays}</span></td>
      <td>${pctBar(getPct(s))}</td>
      <td>${miniChart(s.trend)}</td>
    </tr>`).join('');
}

// ─── DASHBOARD UPDATES ───
function updateDash(){
  const p=students.filter(s=>s.todayStatus==='Present').length;
  const a=students.filter(s=>s.todayStatus==='Absent').length;
  const l=students.filter(s=>s.todayStatus==='Late').length;
  document.getElementById('dash-present').textContent=p||'—';
  document.getElementById('dash-absent').textContent=a||'—';
  document.getElementById('dash-late').textContent=(l||'—');

  // Low attendance
  const low=students.filter(s=>getPct(s)<75);
  document.getElementById('low-list').innerHTML=low.length
    ?low.map(s=>`<span style="background:rgba(255,107,107,.1);color:var(--absent);padding:5px 11px;border-radius:20px;font-size:12px">${s.name} <b>${getPct(s)}%</b></span>`).join('')
    :`<span style="color:var(--text3)">All students above 75% — great job!</span>`;

  // Dept chart
  const dMap={};
  DEPTS.forEach(d=>{
    const ds=students.filter(s=>s.dept===d);
    const prs=ds.filter(s=>s.todayStatus==='Present').length;
    dMap[d]={total:ds.length,present:prs};
  });
  document.getElementById('dept-chart').innerHTML=DEPTS.map(d=>{
    const {total,present}=dMap[d];
    const pct=total?Math.round((present/total)*100):0;
    return `<div class="bar-row">
      <span class="bar-label">${d}</span>
      <div class="bar-outer"><div class="bar-inner" style="width:${pct}%;background:${DEPT_COLORS[d]}"></div></div>
      <span class="bar-val" style="color:${DEPT_COLORS[d]}">${present}/${total}</span>
    </div>`;
  }).join('');
}

// ─── REPORTS ───
function renderReports(){
  // Dept attendance rate
  document.getElementById('rep-dept').innerHTML=DEPTS.map(d=>{
    const ds=students.filter(s=>s.dept===d);
    const avg=Math.round(ds.reduce((acc,s)=>acc+getPct(s),0)/ds.length);
    return `<div class="bar-row">
      <span class="bar-label">${d}</span>
      <div class="bar-outer"><div class="bar-inner" style="width:${avg}%;background:${DEPT_COLORS[d]}"></div></div>
      <span class="bar-val">${avg}%</span>
    </div>`;
  }).join('');

  // Top 10
  const top=[...students].sort((a,b)=>getPct(b)-getPct(a)).slice(0,10);
  document.getElementById('rep-top').innerHTML=top.map((s,i)=>`
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12px">
      <span style="color:var(--text3);font-family:'DM Mono',monospace;min-width:16px">${i+1}</span>
      <div class="avatar" style="width:22px;height:22px;font-size:9px;background:${s.avatarColor}22;color:${s.avatarColor};border-radius:50%;display:flex;align-items:center;justify-content:center">${initials(s.name)}</div>
      <span style="flex:1;color:var(--text)">${s.name}</span>
      <span style="color:var(--present);font-family:'DM Mono',monospace">${getPct(s)}%</span>
    </div>`).join('');

  // Calendar
  const days=['S','M','T','W','T','F','S'];
  const cal=days.map(d=>`<div class="cal-day-name">${d}</div>`).join('');
  const mn=today.getMonth(), yr=today.getFullYear();
  const firstDay=new Date(yr,mn,1).getDay();
  const daysInMonth=new Date(yr,mn+1,0).getDate();
  let calHTML=cal;
  for(let i=0;i<firstDay;i++) calHTML+=`<div class="cal-day empty"></div>`;
  for(let d=1;d<=daysInMonth;d++){
    const isToday=d===today.getDate();
    const hasSess=d<today.getDate()&&d%3!==0;
    calHTML+=`<div class="cal-day${isToday?' today':hasSess?' has-data':''}">${d}</div>`;
  }
  document.getElementById('rep-cal').innerHTML=`<div class="cal-grid">${calHTML}</div>`;

  // Distribution
  const buckets={'100%':0,'90-99%':0,'75-89%':0,'50-74%':0,'<50%':0};
  students.forEach(s=>{
    const p=getPct(s);
    if(p===100) buckets['100%']++;
    else if(p>=90) buckets['90-99%']++;
    else if(p>=75) buckets['75-89%']++;
    else if(p>=50) buckets['50-74%']++;
    else buckets['<50%']++;
  });
  const maxB=Math.max(...Object.values(buckets));
  const bColors=['var(--present)','#5be0c0','var(--accent)','var(--late)','var(--absent)'];
  document.getElementById('rep-dist').innerHTML=Object.entries(buckets).map(([k,v],i)=>`
    <div class="bar-row">
      <span class="bar-label">${k}</span>
      <div class="bar-outer"><div class="bar-inner" style="width:${maxB?Math.round((v/maxB)*100):0}%;background:${bColors[i]}"></div></div>
      <span class="bar-val">${v} students</span>
    </div>`).join('');
}

// ─── TAB SWITCH ───
function showTab(name,el){
  ['dashboard','attendance','students','reports'].forEach(t=>{
    document.getElementById('tab-'+t).classList.toggle('section-hidden',t!==name);
  });
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  el.classList.add('active');
  if(name==='attendance'){renderAttTable();}
  if(name==='students'){renderStuTable();}
  if(name==='reports'){renderReports();}
  if(name==='dashboard'){updateDash();}
}

// ─── INIT ───
updateDash();
renderAttTable();

