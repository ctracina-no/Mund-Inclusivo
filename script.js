'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const LANGUAGES = ['pt', 'en', 'es', 'zh', 'hi', 'fr'];
const STORAGE_KEY = 'techIncentivaPreferences';

const content = { articles: [], sections: [] };
let lang = 'pt';
let font = 100;
let lastFocusedElement = null;
let activeModalItem = null;

const uiText = {
  pt: {
    explore: 'Conhecer tema →', open: 'Abrir leitura ↗', shortReading: 'Leitura breve',
    langTag: 'pt-BR', loadError: 'Não foi possível carregar o conteúdo. Verifique se content.json está na mesma pasta do site.',
    quizOk: 'Isso mesmo! Alcance não comprova veracidade. Verifique fontes e evidências.',
    quizNo: 'Não necessariamente. Curtidas mostram interação, não a qualidade da evidência.'
  },
  en: {
    explore: 'Explore topic →', open: 'Open reading ↗', shortReading: 'Short reading',
    langTag: 'en', loadError: 'The content could not be loaded. Check that content.json is in the same folder as the website.',
    quizOk: 'Correct! Reach does not prove truth. Check sources and evidence.',
    quizNo: 'Not necessarily. Likes show engagement, not the quality of the evidence.'
  },
  es: {
    explore: 'Explorar tema →', open: 'Abrir lectura ↗', shortReading: 'Lectura breve',
    langTag: 'es', loadError: 'No se pudo cargar el contenido. Comprueba que content.json esté en la misma carpeta que el sitio.',
    quizOk: '¡Exacto! El alcance no prueba la veracidad. Verifica fuentes y evidencias.',
    quizNo: 'No necesariamente. Los "me gusta" muestran interacción, no la calidad de la evidencia.'
  },
  zh: {
    explore: '探索主题 →', open: '打开阅读 ↗', shortReading: '简短阅读',
    langTag: 'zh-CN', loadError: '无法加载内容。请检查 content.json 是否与网站位于同一文件夹。',
    quizOk: '没错！传播范围不能证明真实性。请核实来源和证据。',
    quizNo: '不一定。点赞只代表互动，不代表证据的质量。'
  },
  hi: {
    explore: 'विषय देखें →', open: 'लेख खोलें ↗', shortReading: 'संक्षिप्त पठन',
    langTag: 'hi', loadError: 'सामग्री लोड नहीं हो सकी। जांचें कि content.json वेबसाइट के उसी फ़ोल्डर में है।',
    quizOk: 'बिल्कुल सही! लोकप्रियता सच्चाई साबित नहीं करती। स्रोतों और सबूतों की जांच करें।',
    quizNo: 'ज़रूरी नहीं। लाइक्स जुड़ाव दिखाते हैं, सबूत की गुणवत्ता नहीं।'
  },
  fr: {
    explore: 'Explorer le thème →', open: 'Ouvrir la lecture ↗', shortReading: 'Lecture courte',
    langTag: 'fr', loadError: 'Impossible de charger le contenu. Vérifiez que content.json se trouve dans le même dossier que le site.',
    quizOk: 'Exactement ! La portée ne prouve pas la vérité. Vérifiez les sources et les preuves.',
    quizNo: 'Pas nécessairement. Les mentions « J’aime » montrent l’interaction, pas la qualité des preuves.'
  }
};

function currentText() {
  return uiText[lang] || uiText.pt;
}

// O JSON usa campos como pt_title, pt_text, en_title e en_text.
function getField(item, field) {
  return item?.[`${lang}_${field}`]
    || item?.[`en_${field}`]
    || item?.[`pt_${field}`]
    || '';
}

// Escapa os textos do JSON antes de inseri-los nos cartões.
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function savePreferences() {
  const root = document.documentElement;
  const preferences = {
    lang,
    font,
    theme: root.classList.contains('high-contrast')
      ? 'high-contrast'
      : root.classList.contains('dark-mode') ? 'dark-mode' : 'light-mode'
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch (error) {
    console.warn('Não foi possível salvar as preferências:', error);
  }
}

function loadPreferences() {
  let preferences = {};

  try {
    preferences = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch (error) {
    console.warn('Preferências salvas inválidas; usando padrões.', error);
  }

  lang = LANGUAGES.includes(preferences.lang) ? preferences.lang : 'pt';
  font = Number.isFinite(preferences.font)
    ? Math.min(150, Math.max(80, preferences.font))
    : 100;

  const root = document.documentElement;
  root.classList.remove('dark-mode', 'high-contrast');

  if (preferences.theme === 'dark-mode') root.classList.add('dark-mode');
  if (preferences.theme === 'high-contrast') root.classList.add('high-contrast');

  root.style.setProperty('--scale', String(font / 100));
  if ($('#lang')) $('#lang').value = lang;
  updateContrastButton();
}

function updateContrastButton() {
  const active = document.documentElement.classList.contains('high-contrast');
  $('#contrast')?.setAttribute('aria-pressed', String(active));
}

function updateLang() {
  const t = currentText();
  document.documentElement.lang = t.langTag;

  $$('[data-pt]').forEach((element) => {
    const translated = element.getAttribute(`data-${lang}`)
      || element.getAttribute('data-en')
      || element.getAttribute('data-pt');

    if (translated === null) return;

    // Somente os textos do HTML que já possuem <em> usam marcação interna.
    if (translated.includes('<em>')) {
      element.innerHTML = translated;
    } else {
      element.textContent = translated;
    }
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  if (activeModalItem) updateModalContent(activeModalItem);
}

function getTheme() {
  return document.documentElement.classList.contains('dark-mode');
}

function render() {
  const sectionGrid = $('#inclusionGrid');
  const articleGrid = $('#articleGrid');
  const icons = [
    'assets/wheelchair.png',
    'assets/sphere.png',
    'assets/globe-hemisphere-east.png',
    'assets/devices.png'
  ];
  const isDark = getTheme();
  const t = currentText();

  if (sectionGrid) {
    sectionGrid.innerHTML = content.sections.map((item, index) => {
      const icon = icons[index];
      const iconSrc = icon
        ? (isDark ? icon.replace('.png', '(1).png') : icon)
        : '';

      return `
        <button class="topic-card" type="button" data-section="${index}">
          <span class="topic-icon">
            ${iconSrc ? `<img src="${iconSrc}" alt="" loading="lazy">` : '✦'}
          </span>
          <strong>${escapeHTML(getField(item, 'title'))}</strong>
          <p>${escapeHTML(getField(item, 'text'))}</p>
          <span class="read-link">${t.explore}</span>
        </button>`;
    }).join('');
  }

  if (articleGrid) {
    articleGrid.innerHTML = content.articles.map((item, index) => `
      <button class="article-card" type="button" data-article="${index}">
        <span class="num">${String(index + 1).padStart(2, '0')}</span>
        <strong>${escapeHTML(getField(item, 'title'))}</strong>
        <span>${t.open}</span>
      </button>`).join('');
  }
}

async function loadContent() {
  try {
    const response = await fetch('./content.json');
    if (!response.ok) throw new Error(`Erro HTTP ${response.status}`);

    const data = await response.json();
    content.articles = Array.isArray(data.articles) ? data.articles : [];
    content.sections = Array.isArray(data.sections) ? data.sections : [];

    render();
  } catch (error) {
    console.error('Erro ao carregar content.json:', error);
    const message = currentText().loadError;
    if ($('#inclusionGrid')) $('#inclusionGrid').textContent = message;
    if ($('#articleGrid')) $('#articleGrid').textContent = message;
  }
}

function updateModalContent(item) {
  const t = currentText();
  const tag = $('#modalTag');
  const title = $('#modalTitle');
  const text = $('#modalText');

  if (tag) tag.textContent = t.shortReading;
  if (title) title.textContent = getField(item, 'title');
  if (text) text.textContent = getField(item, 'text');
}

function openModal(item) {
  if (!item) return;
  const modal = $('#modal');
  if (!modal) return;

  activeModalItem = item;
  lastFocusedElement = document.activeElement;
  updateModalContent(item);

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('.modal-close')?.focus();
}

function closeModal() {
  const modal = $('#modal');
  if (!modal || !modal.classList.contains('open')) return;

  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  activeModalItem = null;

  if (lastFocusedElement?.isConnected) lastFocusedElement.focus();
}

function setTheme(theme) {
  const root = document.documentElement;
  root.classList.remove('dark-mode', 'high-contrast');
  if (theme === 'dark-mode' || theme === 'high-contrast') {
    root.classList.add(theme);
  }
  updateContrastButton();
  render();
  savePreferences();
}

// Eventos dos cartões: delegação permite recriá-los ao trocar idioma/tema.
$('#inclusionGrid')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-section]');
  if (button) openModal(content.sections[Number(button.dataset.section)]);
});

$('#articleGrid')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-article]');
  if (button) openModal(content.articles[Number(button.dataset.article)]);
});

$$('[data-close]').forEach((button) => button.addEventListener('click', closeModal));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

$('#lang')?.addEventListener('change', (event) => {
  lang = LANGUAGES.includes(event.target.value) ? event.target.value : 'pt';
  updateLang();
  render();
  savePreferences();
});

$('#theme')?.addEventListener('click', () => {
  const root = document.documentElement;
  setTheme(root.classList.contains('dark-mode') ? 'light-mode' : 'dark-mode');
});

$('#contrast')?.addEventListener('click', () => {
  const root = document.documentElement;
  setTheme(root.classList.contains('high-contrast') ? 'light-mode' : 'high-contrast');
});

$('#fontUp')?.addEventListener('click', () => {
  font = Math.min(150, font + 10);
  document.documentElement.style.setProperty('--scale', String(font / 100));
  savePreferences();
});

$('#fontDown')?.addEventListener('click', () => {
  font = Math.max(80, font - 10);
  document.documentElement.style.setProperty('--scale', String(font / 100));
  savePreferences();
});

$('#menu')?.addEventListener('click', (event) => {
  const nav = $('nav');
  if (!nav) return;
  const isOpen = nav.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(isOpen));
  event.currentTarget.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
});

$$('nav a').forEach((link) => {
  link.addEventListener('click', () => {
    $('nav')?.classList.remove('open');
    $('#menu')?.setAttribute('aria-expanded', 'false');
    $('#menu')?.setAttribute('aria-label', 'Abrir menu');
  });
});

$$('[data-answer]').forEach((button) => {
  button.addEventListener('click', () => {
    const feedback = $('#quizFeedback');
    if (!feedback) return;
    const isCorrect = button.dataset.answer === 'no';
    feedback.textContent = isCorrect ? currentText().quizOk : currentText().quizNo;
    feedback.style.color = isCorrect ? '#087a55' : '#b65c10';
  });
});

// Inicialização: recupera preferências antes de carregar os cartões.
loadPreferences();
updateLang();
loadContent();
