const STORE_KEY = 'workpath.v1';
const state = { resume: null, lastMatch: null, jobs: [] };
const $ = (id) => document.getElementById(id);

function loadSaved() {
  try { state.jobs = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch { state.jobs = []; }
  renderSaved();
}
function persist() { localStorage.setItem(STORE_KEY, JSON.stringify(state.jobs)); renderSaved(); }
function showError(message) { const box=$('errorBox'); box.textContent=message; box.classList.remove('hidden'); }
function clearError() { $('errorBox').classList.add('hidden'); $('errorBox').textContent=''; }
function setResume(file) {
  if (!file) return;
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return showError('Please choose a PDF resume.');
  if (file.size > 15 * 1024 * 1024) return showError('This PDF is larger than 15 MB. Please choose a smaller file.');
  clearError(); state.resume=file;
  $('resumeName').textContent=file.name; $('resumeSize').textContent=`${(file.size/1024).toFixed(0)} KB · held in memory until this tab closes`;
  $('resumeLine').classList.remove('hidden'); $('dropZone').classList.add('hidden');
  $('profileStatus').textContent='Resume ready when you are';
}
function removeResume() { state.resume=null; $('resumeLine').classList.add('hidden'); $('dropZone').classList.remove('hidden'); $('resumeFile').value=''; $('profileStatus').textContent='Add your resume to begin'; }
function searchJobs(site) {
  const query=encodeURIComponent(`${$('query').value.trim()} ${$('location').value.trim()}`.trim());
  const urls={linkedin:`https://www.linkedin.com/jobs/search/?keywords=${query}`,indeed:`https://in.indeed.com/jobs?q=${query}`,google:`https://www.google.com/search?q=${query}+jobs`,naukri:`https://www.naukri.com/${encodeURIComponent($('query').value.trim().toLowerCase().replace(/\s+/g,'-'))}-jobs-in-${encodeURIComponent($('location').value.trim().toLowerCase().replace(/\s+/g,'-'))}`};
  window.open(urls[site],'_blank','noopener,noreferrer');
}
function fileBase64(file) { return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Could not read the PDF.'));reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(file);}); }
function listItems(target, items) { target.innerHTML=''; (items||[]).forEach((item)=>{const li=document.createElement('li');li.textContent=item;target.append(li);}); }
function showMatch(data) {
  state.lastMatch={...data, title:$('jobTitle').value.trim(), url:$('jobUrl').value.trim(), createdAt:new Date().toISOString()};
  $('resultTitle').textContent=state.lastMatch.title||'Role match';
  $('resultEmployer').textContent=data.employer||'Employer not stated';
  $('matchScore').textContent=Number.isFinite(data.score)?`${data.score}%`:'—';
  $('matchSummary').textContent=data.summary||'';
  listItems($('strengths'),data.strengths); listItems($('gaps'),data.gaps);
  $('truthNote').textContent=data.verify_before_applying||'Check every form answer for accuracy before applying.';
  $('coverNote').textContent=data.cover_note||'Add a role-specific note after confirming the details you want to share.';
  const open=$('openEmployer'); if(state.lastMatch.url){open.href=state.lastMatch.url;open.classList.remove('hidden');}else open.classList.add('hidden');
  $('resultSection').classList.remove('hidden'); $('resultSection').scrollIntoView({behavior:'smooth',block:'start'});
}
async function analyze() {
  clearError();
  if (!state.resume) return showError('Add your PDF resume first.');
  if (!$('jobDescription').value.trim()) return showError('Paste the job description so Gemini can compare it with your resume.');
  const button=$('analyzeJob'); button.disabled=true; button.textContent='Analyzing…';
  try {
    const resume=await fileBase64(state.resume);
    const response=await fetch('/api/match',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({resumeBase64:resume,jobTitle:$('jobTitle').value.trim(),jobUrl:$('jobUrl').value.trim(),jobDescription:$('jobDescription').value.trim()})});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(payload.error||'The analysis could not be completed. Check the Gemini key and try again.');
    showMatch(payload);
  } catch (error) { showError(error.message||'The analysis could not be completed.'); }
  finally { button.disabled=false; button.innerHTML='Analyze match <span>✳</span>'; }
}
function saveRole() {
  if(!state.lastMatch) return;
  const job={...state.lastMatch,id:crypto.randomUUID(),status:'To review'};
  state.jobs.unshift(job); persist(); $('saved').scrollIntoView({behavior:'smooth',block:'start'});
}
function renderSaved() {
  $('savedCount').textContent=state.jobs.length;
  const list=$('savedList'); list.innerHTML='';
  if(!state.jobs.length){list.innerHTML='<div class="empty-state"><span class="empty-mark">✳</span><strong>Your shortlist starts here.</strong><p>Analyze a role and save it to keep the details in one place.</p></div>';return;}
  state.jobs.forEach((job)=>{
    const card=document.createElement('article'); card.className='saved-card';
    const info=document.createElement('div'); const title=document.createElement('h3'); title.textContent=job.title||'Untitled role'; const meta=document.createElement('div');meta.className='saved-meta';meta.textContent=`${job.employer||'Employer not stated'} · saved ${new Date(job.createdAt).toLocaleDateString()}`;info.append(title,meta);
    const actions=document.createElement('div');actions.className='saved-card-actions';const badge=document.createElement('span');badge.className='match-badge';badge.textContent=`${job.score}% match`;
    const status=document.createElement('select');status.className='status-select';status.setAttribute('aria-label',`Status for ${job.title}`);['To review','Ready to apply','Applied','Interview','Closed'].forEach((value)=>{const option=document.createElement('option');option.value=value;option.textContent=value;option.selected=value===job.status;status.append(option);});status.addEventListener('change',()=>{job.status=status.value;persist();});
    actions.append(badge,status); if(job.url){const link=document.createElement('a');link.className='open-link';link.href=job.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Employer site ↗';actions.append(link);}const remove=document.createElement('button');remove.className='delete-role';remove.textContent='Remove';remove.addEventListener('click',()=>{state.jobs=state.jobs.filter(x=>x.id!==job.id);persist();});actions.append(remove);card.append(info,actions);list.append(card);
  });
}
document.querySelectorAll('.site-button').forEach(button=>button.addEventListener('click',()=>searchJobs(button.dataset.site)));
$('searchJobs').addEventListener('click',()=>searchJobs('linkedin'));
$('resumeFile').addEventListener('change',event=>setResume(event.target.files[0]));
$('removeResume').addEventListener('click',removeResume);
$('dropZone').addEventListener('dragover',event=>{event.preventDefault();$('dropZone').classList.add('dragging');});
$('dropZone').addEventListener('dragleave',()=>$('dropZone').classList.remove('dragging'));
$('dropZone').addEventListener('drop',event=>{event.preventDefault();$('dropZone').classList.remove('dragging');setResume(event.dataTransfer.files[0]);});
$('analyzeJob').addEventListener('click',analyze); $('saveRole').addEventListener('click',saveRole);
$('clearData').addEventListener('click',()=>{if(confirm('Clear your saved roles from this browser?')){state.jobs=[];persist();removeResume();$('resultSection').classList.add('hidden');}});
loadSaved();

