// navbar scroll effect
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  if (window.scrollY > 30) nav.style.background = 'rgba(9,11,20,0.98)';
  else nav.style.background = 'rgba(9,11,20,0.88)';
});

// hamburger
document.getElementById('hamburger').addEventListener('click', function() {
  document.getElementById('navLinks').classList.toggle('open');
});

// close nav when a link is clicked
document.querySelectorAll('.nav-links a').forEach(a => {
  a.addEventListener('click', () => {
    document.getElementById('navLinks').classList.remove('open');
  });
});

// upload type selection
document.querySelectorAll('.utype').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.utype').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// browse button + file input
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
let hasFile = false;
let extractedText = '';

browseBtn.addEventListener('click', e => {
  e.stopPropagation();
  fileInput.click();
});

dropzone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', () => {
  if (fileInput.files.length) {
    const file = fileInput.files[0];
    hasFile = true;
    dropzone.querySelector('.drop-main').textContent = file.name;
    dropzone.querySelector('.drop-sub').textContent = 'File ready to scan';
    dropzone.style.borderColor = 'var(--blue)';

    // if text file, read its content
    if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = e => { extractedText = e.target.result; };
      reader.readAsText(file);
    } else {
      extractedText = '';
    }
  }
});

// drag and drop
dropzone.addEventListener('dragenter', e => { e.preventDefault(); dropzone.classList.add('over'); });
dropzone.addEventListener('dragover',  e => { e.preventDefault(); dropzone.classList.add('over'); });
dropzone.addEventListener('dragleave', e => {
  if (!dropzone.contains(e.relatedTarget)) dropzone.classList.remove('over');
});
dropzone.addEventListener('drop', e => {
  e.preventDefault();
  dropzone.classList.remove('over');
  const files = e.dataTransfer.files;
  if (files.length) {
    const file = files[0];
    hasFile = true;
    dropzone.querySelector('.drop-main').textContent = file.name;
    dropzone.querySelector('.drop-sub').textContent = `${files.length} file(s) ready`;
    dropzone.style.borderColor = 'var(--blue)';

    if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = e => { extractedText = e.target.result; };
      reader.readAsText(file);
    } else {
      extractedText = '';
    }
  }
});

// text input area toggle (for TEXT type)
document.querySelectorAll('.utype').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.getAttribute('data-t');
    const textArea = document.getElementById('textInputArea');
    if (type === 'text') {
      textArea.style.display = 'block';
      dropzone.style.display = 'none';
    } else {
      textArea.style.display = 'none';
      dropzone.style.display = 'block';
    }
  });
});

// scan button
document.getElementById('scanBtn').addEventListener('click', async function () {
  const activeType = document.querySelector('.utype.active')?.getAttribute('data-t');
  const textInput = document.getElementById('pasteText');
  let textToScan = '';

  if (activeType === 'text') {
    textToScan = textInput.value.trim();
    if (!textToScan) {
      textInput.style.borderColor = '#ef4444';
      textInput.placeholder = 'Please paste some text first!';
      setTimeout(() => {
        textInput.style.borderColor = '';
        textInput.placeholder = 'Paste your text here...';
      }, 2000);
      return;
    }
  } else {
    if (!hasFile) {
      dropzone.querySelector('.drop-main').textContent = 'Please upload a file first!';
      dropzone.querySelector('.drop-main').style.color = '#ef4444';
      setTimeout(() => {
        dropzone.querySelector('.drop-main').textContent = 'Drag & drop your file here';
        dropzone.querySelector('.drop-main').style.color = '';
      }, 2000);
      return;
    }
    if (!extractedText) {
      showError('Only .txt files are supported for scanning. Please upload a plain text file.');
      return;
    }
    textToScan = extractedText;
  }

  this.textContent = 'SCANNING...';
  this.disabled = true;
  document.getElementById('resultBox').style.display = 'none';

  try {
    const response = await fetch('http://127.0.0.1:8000/api/detect/text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: textToScan })
    });

    const data = await response.json();

    if (data.success && data.result.prediction !== 'Unknown') {
      showResult(data.result);
    } else {
      showError(data.result?.reason || 'Something went wrong. Please try again.');
    }
  } catch (err) {
    showError('Could not connect to backend. Make sure it is running on port 8000.');
  } finally {
    this.textContent = 'SCAN';
    this.disabled = false;
  }
});

function showResult(result) {
  const box      = document.getElementById('resultBox');
  const fill     = document.getElementById('barFill');
  const pctTxt   = document.getElementById('pctTxt');
  const verdict  = document.getElementById('verdict');
  const badge    = document.getElementById('predictionBadge');
  const reasonEl = document.getElementById('reasonText');
  const errorEl  = document.getElementById('errorMsg');

  errorEl.style.display = 'none';
  box.style.display = 'block';

  const pct = Math.round(result.confidence);
  fill.style.width = '0%';

  setTimeout(() => {
    fill.style.width = pct + '%';
    let count = 0;
    const interval = setInterval(() => {
      count += Math.ceil(pct / 30);
      if (count >= pct) { count = pct; clearInterval(interval); }
      pctTxt.textContent = count + '%';
    }, 40);
  }, 80);

  // prediction badge
  if (result.prediction === 'AI') {
    badge.textContent = '🤖 AI GENERATED';
    badge.className = 'pred-badge ai';
    verdict.textContent = `⚠ High AI probability (${pct}%) — likely AI-generated content.`;
    verdict.style.color = '#f97316';
  } else {
    badge.textContent = '✍ HUMAN WRITTEN';
    badge.className = 'pred-badge human';
    verdict.textContent = `✓ Low AI probability (${pct}%) — content appears authentic.`;
    verdict.style.color = '#4ade80';
  }

  // reason
  reasonEl.textContent = result.reason;

  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function showError(msg) {
  const box     = document.getElementById('resultBox');
  const errorEl = document.getElementById('errorMsg');
  box.style.display = 'block';
  errorEl.style.display = 'block';
  errorEl.textContent = '⚠ ' + msg;
  document.getElementById('predictionBadge').textContent = '';
  document.getElementById('reasonText').textContent = '';
  document.getElementById('verdict').textContent = '';
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// contact form
document.getElementById('cform').addEventListener('submit', function(e) {
  e.preventDefault();

  const name    = document.getElementById('fname');
  const email   = document.getElementById('femail');
  const subject = document.getElementById('fsubject');
  const msg     = document.getElementById('fmsg');
  let ok = true;

  [name, email, subject, msg].forEach(f => f.classList.remove('bad'));
  ['fnameErr','femailErr','fsubjectErr','fmsgErr'].forEach(id => {
    document.getElementById(id).textContent = '';
  });

  if (!name.value.trim()) {
    name.classList.add('bad');
    document.getElementById('fnameErr').textContent = 'Name is required.';
    ok = false;
  }
  if (!email.value.trim()) {
    email.classList.add('bad');
    document.getElementById('femailErr').textContent = 'Email is required.';
    ok = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    email.classList.add('bad');
    document.getElementById('femailErr').textContent = 'Enter a valid email.';
    ok = false;
  }
  if (!subject.value.trim()) {
    subject.classList.add('bad');
    document.getElementById('fsubjectErr').textContent = 'Subject is required.';
    ok = false;
  }
  if (!msg.value.trim() || msg.value.trim().length < 10) {
    msg.classList.add('bad');
    document.getElementById('fmsgErr').textContent = 'Message must be at least 10 characters.';
    ok = false;
  }

  if (ok) {
    [name, email, subject, msg].forEach(f => f.value = '');
    const formOk = document.getElementById('formOk');
    formOk.style.display = 'block';
    setTimeout(() => formOk.style.display = 'none', 5000);
  }
});

// newsletter
document.getElementById('nlBtn').addEventListener('click', () => {
  const input = document.getElementById('nlEmail');
  const msg   = document.getElementById('nlMsg');
  if (!input.value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
    msg.textContent = 'Enter a valid email.';
    msg.style.color = '#ef4444';
    return;
  }
  input.value = '';
  msg.textContent = '✓ Subscribed!';
  msg.style.color = '#4ade80';
  setTimeout(() => msg.textContent = '', 4000);
});