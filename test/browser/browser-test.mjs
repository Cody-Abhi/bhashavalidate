const output = document.getElementById('result');
const frame = document.getElementById('sample');
const checks = [];
const started = Date.now();
function check(value, message) {
  if (!value) throw new Error(message);
  checks.push(message);
}
function run() {
  const doc = frame.contentDocument;
  const by = id => doc.getElementById(id);
  if (!by('submit') || by('submit').disabled) {
    if (Date.now() - started > 5000) { output.textContent = 'FAIL: demo failed to load'; return; }
    setTimeout(run, 100); return;
  }
  try {
    const form = by('demo-form'), locale = by('locale'), summary = by('summary');
    const summaryLinks = () => [...by('summary-list').querySelectorAll('a')];
    const keys = ['displayName','email','seats'];
    const submit = () => form.requestSubmit(by('submit'));
    const input = (key, value) => { by(key).value = value; by(key).dispatchEvent(new Event('input',{bubbles:true})); };
    const language = value => { locale.value=value; locale.dispatchEvent(new Event('change',{bubbles:true})); };
    check(summary.hidden, 'initial summary hidden');
    submit();
    check(!summary.hidden && summaryLinks().length === 3, 'blank submit has three errors');
    check(doc.activeElement===summary, 'summary receives focus');
    check(keys.every(k=>by(k).getAttribute('aria-invalid')==='true' && by(k).getAttribute('aria-describedby').split(' ').includes(k+'-error')), 'each invalid field is linked to its message');
    summaryLinks()[1].click();
    check(doc.activeElement===by('email'), 'summary link focuses matching field');
    const hostile='<img src=x onerror=alert(1)>';
    input('displayName',hostile); input('email','bad'); input('seats','6');
    check(summaryLinks().length===2 && by('displayName-error').hidden && by('displayName').getAttribute('aria-invalid')==='false', 'corrected field clears and remaining messages stay');
    check(!doc.querySelector('img') && !summary.textContent.includes(hostile), 'submitted text not inserted into rendered errors');
    submit(); submit();
    check(summaryLinks().length===2, 'repeated submissions do not duplicate messages');
    locale.focus(); language('hi');
    check(doc.documentElement.lang==='hi' && by('email-error').textContent.includes('ईमेल') && doc.activeElement===locale && by('displayName').value===hostile,'Hindi switch preserves values, focus and changes lang');
    language('hi-Latn');
    check(doc.documentElement.lang==='hi-Latn' && by('email-error').textContent.includes('valid email'), 'Hinglish switch reformats messages');
    input('seats','६');
    check(by('seats-error').textContent.includes('5'), 'Devanagari above maximum produces max message');
    input('seats','०');
    check(by('seats-error').textContent.includes('1'), 'Devanagari zero produces min message');
    input('seats','२');
    check(by('seats-error').hidden, 'Devanagari valid amount clears seats error');
    language('en');
    check(by('seats').value==='२', 'locale change preserves entered Devanagari value');
    input('seats','6');
    check(doc.documentElement.lang==='en' && by('seats-error').textContent.includes('most 5'), 'English switch retains correct bound');
    input('seats','1.5');
    check(by('seats-error').textContent.includes('format'), 'noninteger rejected');
    input('seats','0');
    check(by('seats-error').textContent.includes('at least 1'), 'lower bound shown');
    input('seats','2'); input('email','student@example.invalid');
    check(summary.hidden && keys.every(k=>by(k).getAttribute('aria-invalid')==='false'), 'valid corrections clear all stale errors');
    submit();
    check(by('status').textContent.includes('No registration was created') && by('status').getAttribute('role')==='status', 'success is local and announced in status region');
    language('hi');
    check(by('status').textContent.includes('पंजीकरण'), 'success message translates');
    input('seats','');
    check(by('status').textContent==='' && !summary.hidden, 'editing clears success and revalidates');
    output.textContent = 'PASS ' + checks.length + '\n' + checks.join('\n');
  } catch (err) { output.textContent = 'FAIL '+err.message+'\n'+checks.join('\n'); }
}
run();
