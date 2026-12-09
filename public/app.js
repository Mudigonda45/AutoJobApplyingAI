const STORE_KEY = 'workpath.v1';
const LOCAL_AGENT_BASE = location.hostname === 'mudigonda45.github.io' ? 'http://127.0.0.1:4173' : '';
const state = { resume: null, lastMatch: null, jobs: [] };
const localApplication = { fields: [], answers: [], prepared: null, autoSubmitEnabled: false, autoSubmitAvailable: false };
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
  if(!$('geminiConsent').checked)return showError('Confirm the Gemini data notice before sending your resume or job details for analysis.');
  if (!state.resume) return showError('Add your PDF resume first.');
  if (!$('jobDescription').value.trim()) return showError('Paste the job description so Gemini can compare it with your resume.');
  const button=$('analyzeJob'); button.disabled=true; button.textContent='Analyzing…';
  try {
    const resume=await fileBase64(state.resume);
    const response=await fetch(`${LOCAL_AGENT_BASE}/api/match`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({consentToGemini:$('geminiConsent').checked,resumeBase64:resume,jobTitle:$('jobTitle').value.trim(),jobUrl:$('jobUrl').value.trim(),jobDescription:$('jobDescription').value.trim()})});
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
    const status=document.createElement('select');status.className='status-select';status.setAttribute('aria-label',`Status for ${job.title}`);['To review','Ready to apply','Submitted, verify','Applied','Interview','Closed'].forEach((value)=>{const option=document.createElement('option');option.value=value;option.textContent=value;option.selected=value===job.status;status.append(option);});status.addEventListener('change',()=>{job.status=status.value;persist();});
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

function showLocalStatus(message,error=false){const box=$('localStatus');box.textContent=message;box.classList.toggle('error-text',error);}
function showLocalError(message){const box=$('localError');box.textContent=message;box.classList.remove('hidden');}
function clearLocalError(){$('localError').textContent='';$('localError').classList.add('hidden');}
async function localRequest(url,body){const response=await fetch(`${LOCAL_AGENT_BASE}${url}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body||{})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Local browser assistant could not complete that step.');return data;}
async function openLocalBrowser(){
  clearLocalError();const url=$('localJobUrl').value.trim()||$('jobUrl').value.trim();if(!url)return showLocalError('Add the employer application link first.');
  $('localJobUrl').value=url;$('openLocalBrowser').disabled=true;$('openLocalBrowser').textContent='Opening local browser…';
  try{const data=await localRequest('/api/local/open',{url});$('inspectLocalForm').disabled=false;$('prepareLocalApp').disabled=true;$('localResults').classList.add('hidden');$('jobUrl').value=url;if(!$('jobTitle').value.trim())$('jobTitle').value=data.title||'';if(!$('jobDescription').value.trim())$('jobDescription').value=data.description||'';showLocalStatus(`${data.title} opened in the separate browser. Sign in yourself if asked, then navigate to the employer application form.`);}
  catch(error){showLocalError(error.message);}
  finally{$('openLocalBrowser').disabled=false;$('openLocalBrowser').textContent='Open in local browser';}
}
async function inspectLocalForm(){
  clearLocalError();$('inspectLocalForm').disabled=true;
  try{const data=await localRequest('/api/local/inspect');localApplication.fields=data.fields;localApplication.answers=[];$('localJobName').textContent=data.title||'Employer application';$('prepareLocalApp').disabled=false;showLocalStatus(`Found ${data.fields.length} visible form fields on ${data.host}. If the form is multi-step, complete the step in the browser and inspect again.`);}
  catch(error){showLocalError(error.message);}
  finally{$('inspectLocalForm').disabled=false;}
}
function renderAnswerInputs(fields,answers){
  const target=$('answerList');target.innerHTML='';
  for(const field of fields){
    const answer=answers.find(item=>item.key===field.key);const row=document.createElement('label');row.className='answer-row';
    const title=document.createElement('span');title.textContent=`${field.label}${field.required?' · required':''}`;row.append(title);
    if(['checkbox','radio','file'].includes(field.type)){const note=document.createElement('small');note.textContent=field.type==='file'?'The tailored PDF will be attached if this form has one file field.':'Answer or confirm this field yourself in the local browser.';row.append(note);target.append(row);continue;}
    const control=field.type==='textarea'?document.createElement('textarea'):document.createElement('input');
    if(control.tagName==='INPUT')control.type=field.type==='email'?'email':'text';
    control.value=answer?.value==null?'':String(answer.value);control.dataset.answerKey=field.key;
    control.addEventListener('input',()=>{const found=localApplication.answers.find(item=>item.key===field.key);if(found){found.value=control.value;found.confidence=control.value.trim()?1:0;}else localApplication.answers.push({key:field.key,value:control.value,confidence:control.value.trim()?1:0,reason:'Confirmed or edited by the applicant'});});
    if(answer?.confidence!=null){const confidence=document.createElement('small');confidence.textContent=answer.value==null?'Needs your answer':`Gemini confidence: ${Math.round(answer.confidence*100)}%`;row.append(control,confidence);}else row.append(control);
    target.append(row);
  }
}
async function prepareLocalApplication(){
  clearLocalError();if(!$('geminiConsent').checked)return showLocalError('Confirm the Gemini data notice before sending your resume or job details for analysis.');if(!state.resume)return showLocalError('Upload the current resume PDF above first.');if(!$('jobDescription').value.trim())return showLocalError('Paste the job description above so Gemini can tailor the resume accurately.');
  $('prepareLocalApp').disabled=true;$('prepareLocalApp').textContent='Preparing…';
  try{
    const resumeBase64=await fileBase64(state.resume);const result=await localRequest('/api/local/prepare',{consentToGemini:$('geminiConsent').checked,resumeBase64,jobTitle:$('jobTitle').value.trim(),jobDescription:$('jobDescription').value.trim(),verifiedFacts:$('verifiedFacts').value,fields:localApplication.fields});
    localApplication.prepared=result;localApplication.answers=result.answers||[];
    $('localMatchScore').textContent=`${result.matchScore}% match`;$('tailoredResumePreview').textContent=result.tailoredResume||'No resume content was generated.';$('tailoredCoverPreview').textContent=result.coverNote||'';
    const notes=[...(result.needsConfirmation||[]),...(result.unanswered||[]).map(x=>`Required form answer needs your confirmation: ${x}`)];
    $('localDisclosure').textContent=notes.length?`Review these items before submission: ${notes.join(' · ')}`:'Required fields appear answerable from the resume and facts you confirmed. Check every answer below.';
    if(result.blocked){$('localDisclosure').textContent+=` This role is paused because its score is below the ${result.minMatchScore}% threshold or resume facts conflict. Resolve the facts in the confirmation box and prepare again.`;}
    renderAnswerInputs(localApplication.fields,localApplication.answers);$('fillLocalForm').disabled=Boolean(result.blocked);$('submitLocalForm').disabled=true;$('localResults').classList.remove('hidden');showLocalStatus(result.blocked?'This role is paused until the match threshold is met and resume facts are clear.':'Tailored materials are ready. Review the resume and each proposed answer before filling the employer form.');
    if(!result.blocked&&localApplication.autoSubmitEnabled&&result.canAutoSubmit)await fillLocalForm();
  }catch(error){showLocalError(error.message);}
  finally{$('prepareLocalApp').disabled=false;$('prepareLocalApp').innerHTML='Prepare application with Gemini <span>✳</span>';}
}
async function fillLocalForm(){
  clearLocalError();if(!localApplication.prepared)return showLocalError('Prepare the application first.');
  for(const control of $('answerList').querySelectorAll('[data-answer-key]')){const found=localApplication.answers.find(item=>item.key===control.dataset.answerKey);if(found){found.value=control.value;found.confidence=control.value.trim()?1:0;}else localApplication.answers.push({key:control.dataset.answerKey,value:control.value,confidence:control.value.trim()?1:0,reason:'Confirmed or edited by the applicant'});}
  $('fillLocalForm').disabled=true;
  try{
    const result=await localRequest('/api/local/fill',{answers:localApplication.answers,resumeBase64:await fileBase64(state.resume),tailoredResume:localApplication.prepared.tailoredResume,jobTitle:$('jobTitle').value.trim()});
    showLocalStatus(`${result.message} Review the values in the browser.`);
    $('submitLocalForm').disabled=!localApplication.autoSubmitEnabled;
    if(localApplication.autoSubmitEnabled){await submitLocalApplication();}
  }catch(error){showLocalError(error.message);}
  finally{$('fillLocalForm').disabled=false;}
}
async function submitLocalApplication(){
  clearLocalError();if(!localApplication.autoSubmitEnabled)return showLocalError('Enable the auto-submit checkbox only after reviewing the answers and confirming the domain is approved.');
  $('submitLocalForm').disabled=true;
  try{const result=await localRequest('/api/local/submit',{enableAutoSubmit:true});showLocalStatus(result.message);$('submitLocalForm').disabled=false;
    if(result.submitted){const job={id:crypto.randomUUID(),title:$('jobTitle').value.trim()||'Applied role',url:$('localJobUrl').value.trim(),employer:'Employer',score:localApplication.prepared?.matchScore||0,status:result.confirmationDetected?'Applied':'Submitted, verify',createdAt:new Date().toISOString()};state.jobs.unshift(job);persist();}
  }catch(error){showLocalError(error.message);$('submitLocalForm').disabled=false;}
}
async function loadLocalStatus(){
  try{const response=await fetch(`${LOCAL_AGENT_BASE}/api/local/status`);if(!response.ok)throw new Error();const data=await response.json();localApplication.autoSubmitAvailable=data.autoSubmitEnabled;localApplication.autoSubmitEnabled=data.autoSubmitEnabled;$('enableAutoSubmit').checked=data.autoSubmitEnabled;$('enableAutoSubmit').disabled=!data.autoSubmitEnabled;
    const allowed=data.allowedDomains.length?data.allowedDomains.join(', '):'none';showLocalStatus(`Local agent connected · approved domains: ${allowed} · auto-submit ${data.autoSubmitEnabled?'available for your per-application choice':'off in .env'} · minimum match ${data.minMatchScore}%. LinkedIn and Indeed remain blocked.`);
  }catch{showLocalStatus('Run the local agent with npm start to control a browser on this computer. The hosted Cloudflare page cannot control your local browser.');}
}
$('openLocalBrowser').addEventListener('click',openLocalBrowser);
$('inspectLocalForm').addEventListener('click',inspectLocalForm);
$('prepareLocalApp').addEventListener('click',prepareLocalApplication);
$('fillLocalForm').addEventListener('click',fillLocalForm);
$('submitLocalForm').addEventListener('click',submitLocalApplication);
$('enableAutoSubmit').addEventListener('change',event=>{localApplication.autoSubmitEnabled=event.target.checked;});
$('localJobUrl').addEventListener('input',()=>{$('localJobUrl').setCustomValidity('');});
loadLocalStatus();
