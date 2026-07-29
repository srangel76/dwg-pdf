/**
 * DWG/DXF → PDF Converter
 * Script principal do frontend
 */

let selectedFile = null;
const API = ''; // URL da API (vazio para mesmo domínio)

// Elementos do DOM
const dropzone   = document.getElementById('dropzone');
const fileInput  = document.getElementById('file-input');
const fileInfo   = document.getElementById('file-info');
const btnConvert = document.getElementById('btn-convert');

// Event Listeners
dropzone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', e => selectFile(e.target.files[0]));
dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('drag'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag'));
dropzone.addEventListener('drop', e => {
  e.preventDefault(); 
  dropzone.classList.remove('drag');
  if (e.dataTransfer.files[0]) selectFile(e.dataTransfer.files[0]);
});

/**
 * Seleciona um arquivo para conversão
 * @param {File} f - Arquivo selecionado
 */
function selectFile(f) {
  selectedFile = f;
  const ext = f.name.split('.').pop().toLowerCase();
  
  document.getElementById('file-name').textContent = f.name;
  document.getElementById('file-size').textContent = (f.size / 1024).toFixed(1) + ' KB';

  const badge = document.getElementById('type-badge');
  badge.textContent = '.' + ext.toUpperCase();
  badge.className = 'type-badge ' + (ext === 'dwg' ? 'type-dwg' : 'type-dxf');

  fileInfo.style.display = 'flex';
  dropzone.style.display = 'none';
  btnConvert.disabled = false;

  // Reset previous result/error
  document.getElementById('result').style.display = 'none';
  document.getElementById('error-box').style.display = 'none';
}

/**
 * Limpa o arquivo selecionado
 */
function clearFile() {
  selectedFile = null;
  fileInput.value = '';
  fileInfo.style.display = 'none';
  dropzone.style.display = '';
  btnConvert.disabled = true;
}

// Mensagens de status para cada tipo de arquivo
const STEPS_DWG = [
  'Recebendo arquivo...', 
  'Convertendo DWG → DXF...', 
  'Renderizando geometria...', 
  'Gerando PDF...'
];
const STEPS_DXF = [
  'Recebendo arquivo...', 
  'Renderizando geometria...', 
  'Gerando PDF...'
];

let _stepTimer = null;

/**
 * Alterna o estado de carregamento da UI
 * @param {boolean} v - true para iniciar, false para parar
 * @param {string[]} steps - Lista de mensagens de status
 */
function setLoading(v, steps) {
  btnConvert.disabled = v;
  
  const icon = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
    <polyline points="16 16 12 12 8 16"/>
    <line x1="12" y1="12" x2="12" y2="21"/>
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
  </svg>`;
  
  btnConvert.innerHTML = v ? 'Convertendo…' : icon + ' Converter para PDF';

  document.getElementById('progress-wrap').style.display  = v ? '' : 'none';
  document.getElementById('status-label').style.display   = v ? '' : 'none';
  document.getElementById('error-box').style.display      = 'none';
  document.getElementById('result').style.display         = 'none';

  clearInterval(_stepTimer);
  
  if (v && steps) {
    let i = 0;
    const lbl = document.getElementById('status-label');
    lbl.textContent = steps[0];
    _stepTimer = setInterval(() => {
      i = Math.min(i + 1, steps.length - 1);
      lbl.textContent = steps[i];
    }, 1800);
  }
}

/**
 * Exibe mensagem de erro
 * @param {string} msg - Mensagem de erro
 */
function showError(msg) {
  document.getElementById('error-msg').textContent = msg;
  document.getElementById('error-box').style.display = '';
}

/**
 * Exibe resultado da conversão
 * @param {Object} data - Dados da resposta da API
 */
function showResult(data) {
  const chips = document.getElementById('info-chips');
  chips.innerHTML = '';
  
  if (data.info) {
    Object.values(data.info).forEach(v => {
      const c = document.createElement('span');
      c.className = 'chip';
      c.textContent = v;
      chips.appendChild(c);
    });
  }
  
  document.getElementById('btn-download').href = API + data.download_url;
  document.getElementById('result').style.display = '';
}

/**
 * Inicia o processo de conversão
 */
async function convert() {
  if (!selectedFile) return;
  
  const isDwg = selectedFile.name.toLowerCase().endsWith('.dwg');
  const steps = isDwg ? STEPS_DWG : STEPS_DXF;

  setLoading(true, steps);

  const fd = new FormData();
  fd.append('file', selectedFile);
  fd.append('scale',       document.getElementById('sel-scale').value);
  fd.append('paper',       document.getElementById('sel-paper').value);
  fd.append('orientation', document.getElementById('sel-orient').value);

  try {
    const res  = await fetch(API + '/api/convert', { method: 'POST', body: fd });
    const data = await res.json();
    
    if (!res.ok) {
      showError(data.detail || 'Erro desconhecido.');
    } else {
      showResult(data);
    }
  } catch(e) {
    showError('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
  } finally {
    setLoading(false);
  }
}
