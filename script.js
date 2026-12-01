
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

let lang = 'pt';
let font = 100;
let lastFocusedElement = null;

const content = {
  articles: [],
  sections: [],
};

const uiText = {
  pt: {
    explore: 'Conhecer tema →',
    open: 'Abrir leitura ↗',
    shortReading: 'Leitura breve',
    langTag: 'pt-BR',
    quizOk: 'Isso mesmo! Alcance não comprova veracidade. Verifique fontes e evidências.',
    quizNo: 'Não necessariamente. Curtidas mostram interação, não a qualidade da evidência.',
  },
  en: {
    explore: 'Explore topic →',
    open: 'Open reading ↗',
    shortReading: 'Short reading',
    langTag: 'en',
    quizOk: 'Correct! Reach does not prove truth. Check sources and evidence.',
    quizNo: 'Not necessarily. Likes show engagement, not the quality of the evidence.',
  },
  es: {
    explore: 'Explorar tema →',
    open: 'Abrir lectura ↗',
    shortReading: 'Lectura breve',
    langTag: 'es',
    quizOk: '¡Exacto! El alcance no prueba la veracidad. Verifica fuentes y evidencias.',
    quizNo: 'No necesariamente. Los "me gusta" muestran interacción, no calidad de evidencia.',
  },
  zh: {
    explore: '探索主题 →',
    open: '打开阅读 ↗',
    shortReading: '简短阅读',
    langTag: 'zh-CN',
    quizOk: '没错！传播范围不能证明真实性。请核实来源和证据。',
    quizNo: '不一定。点赞只代表互动，不代表证据的质量。',
  },
  hi: {
    explore: 'विषय देखें →',
    open: 'लेख खोलें ↗',
    shortReading: 'संक्षिप्त पठन',
    langTag: 'hi',
    quizOk: 'बिल्कुल सही! लोकप्रियता सच्चाई साबित नहीं करती। स्रोतों और सबूतों की जांच करें।',
    quizNo: 'जरूरी नहीं। लाइक्स जुड़ाव दिखाते हैं, सबूत की गुणवत्ता नहीं।',
  },
  fr: {
    explore: 'Explorer le thème →',
    open: 'Ouvrir la lecture ↗',
    shortReading: 'Lecture courte',
    langTag: 'fr',
    quizOk: 'Exactement ! La portée ne prouve pas la vérité. Vérifiez les sources et les preuves.',
    quizNo: "Pas nécessairement. Les mentions « J'aime » montrent l'interaction, pas la preuve.",
  },
};

// Evita inserir conteúdo externo diretamente no HTML.
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

// Obtém o texto no idioma selecionado.
function getField(item, field) {
  return item?.[`${lang}_${field}`]
    || item?.[`en_${field}`]
    || item?.[`pt_${field}`]
    || '';
}

function getTheme() {
  return document.documentElement.classList.contains('dark-mode');
}

// Carregamento do conteúdo.
async function loadContent() {
  try {
    const response = await fetch('content.json');

    if (!response.ok) {
      throw new Error(`Erro HTTP: ${response.status}`);
    }

    const data = await response.json();

    content.articles = Array.isArray(data.articles)
      ? data.articles : [];

    content.sections = Array.isArray(data.sections)
      ? data.sections : [];

    render();

  } catch (error) {
    console.error('Erro ao carregar conteúdo:', error);

    const grid = $('#inclusionGrid');

    if (grid) {
      grid.textContent = 'Não foi possível carregar o conteúdo.';
    }

    const articleGrid = $('#articleGrid');

    if (articleGrid) {
      articleGrid.textContent = 'Não foi possível carregar os artigos.';
    }
  }
}

// Renderização dos cartões.
function render() {
  const sectionGrid = $('#inclusionGrid');
  const articleGrid = $('#articleGrid');

  const icons = [
    'assets/wheelchair.png',
    'assets/sphere.png',
    'assets/globe-hemisphere-east.png',
    'assets/devices.png',
  ];

  const isDark = getTheme();
  const t = uiText[lang] || uiText.pt;

  if (sectionGrid) {
    sectionGrid.innerHTML = content.sections.map((item, i) => {
      const icon = icons[i];

      const iconSrc = icon
        ? (isDark
          ? icon.replace('.png', '(1).png')
          : icon)
        : null;

      return `
        <button class="topic-card" data-section="${i}">
          <span class="topic-icon">
            ${iconSrc
              ? `<img src="${iconSrc}" alt="" />`
              : '✦'}
          </span>

          <strong>${escapeHTML(getField(item, 'title'))}</strong>

          <p>${escapeHTML(getField(item, 'text'))}</p>

          <span class="read-link">${t.explore}</span>
        </button>
      `;
    }).join('');
  }

  if (articleGrid) {
    articleGrid.innerHTML = content.articles.map((item, i) => `
      <button class="article-card" data-article="${i}">
        <span class="num">${String(i + 1).padStart(2, '0')}</span>

        <strong>${escapeHTML(getField(item, 'title'))}</strong>

        <span>${t.open}</span>
      </button>
    `).join('');
  }

  updateLang();
}

// Delegação de eventos.
$('#inclusionGrid')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-section]');

  if (!button) return;

  const index = Number(button.dataset.section);

  openModal(content.sections[index]);
});

$('#articleGrid')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-article]');

  if (!button) return;

  const index = Number(button.dataset.article);

  openModal(content.articles[index]);
});

// Abertura do modal.
function openModal(item) {
  if (!item) return;

  const modal = $('#modal');

  if (!modal) return;

  lastFocusedElement = document.activeElement;

  const t = uiText[lang] || uiText.pt;

  const tag = $('#modalTag');
  const title = $('#modalTitle');
  const text = $('#modalText');

  if (tag) tag.textContent = t.shortReading;
  if (title) title.textContent = getField(item, 'title');
  if (text) text.textContent = getField(item, 'text');

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');

  document.body.style.overflow = 'hidden';

  $('.modal-close')?.focus();
}

// Fechamento do modal.
function closeModal() {
  const modal = $('#modal');

  if (!modal || !modal.classList.contains('open')) return;

  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');

  document.body.style.overflow = '';

  if (lastFocusedElement?.isConnected) {
    lastFocusedElement.focus();
  }
}

$$('[data-close]').forEach((button) => {
  button.addEventListener('click', closeModal);
});

document.addEventListener('keydown', (event) => {
  const modal = $('#modal');

  if (event.key === 'Escape' && modal?.classList.contains('open')) {
    closeModal();
  }
});

// Atualização dos idiomas.
function updateLang() {
  const t = uiText[lang] || uiText.pt;

  document.documentElement.lang = t.langTag;

  $$('[data-pt]').forEach((element) => {
    const translatedText =
      element.getAttribute(`data-${lang}`)
      || element.getAttribute('data-en')
      || element.getAttribute('data-pt');

    if (translatedText === null) return;

    // Permite HTML somente nos textos que precisam de formatação.
    if (translatedText.includes('<em>')) {
      element.innerHTML = translatedText;
    } else {
      element.textContent = translatedText;
    }
  });

  const year = $('#year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }
}

// Seletor de idiomas.
$('#lang')?.addEventListener('change', (event) => {
  lang = event.target.value;

  render();
});

// Modo escuro e claro.
$('#theme')?.addEventListener('click', () => {
  const root = document.documentElement;

  // Desativa o alto contraste antes de mudar o tema.
  root.classList.remove('high-contrast');

  $('#contrast')?.setAttribute('aria-pressed', 'false');

  root.classList.toggle('dark-mode');

  render();
});

// Aumentar fonte.
$('#fontUp')?.addEventListener('click', () => {
  font = Math.min(150, font + 10);

  document.documentElement.style.setProperty(
    '--scale',
    font / 100
  );
});

// Diminuir fonte.
$('#fontDown')?.addEventListener('click', () => {
  font = Math.max(80, font - 10);

  document.documentElement.style.setProperty(
    '--scale',
    font / 100
  );
});

// Alto contraste.
$('#contrast')?.addEventListener('click', (event) => {
  const root = document.documentElement;

  // Evita que os dois modos fiquem ativos juntos.
  root.classList.remove('dark-mode');

  const active = root.classList.toggle('high-contrast');

  event.currentTarget.setAttribute(
    'aria-pressed',
    String(active)
  );

  render();
});

// Menu responsivo.
$('#menu')?.addEventListener('click', (event) => {
  const nav = $('nav');

  if (!nav) return;

  const open = nav.classList.toggle('open');

  event.currentTarget.setAttribute(
    'aria-expanded',
    String(open)
  );
});

// Fecha o menu ao selecionar um link.
$$('nav a').forEach((link) => {
  link.addEventListener('click', () => {
    $('nav')?.classList.remove('open');

    $('#menu')?.setAttribute('aria-expanded', 'false');
  });
});

// Quiz.
$$('[data-answer]').forEach((button) => {
  button.addEventListener('click', () => {
    const isCorrect = button.dataset.answer === 'no';

    const feedback = $('#quizFeedback');

    if (!feedback) return;

    const t = uiText[lang] || uiText.pt;

    feedback.textContent = isCorrect
      ? t.quizOk
      : t.quizNo;

    feedback.style.color = isCorrect
      ? '#087a55'
      : '#b65c10';
  });
});

// Inicialização.
loadContent();
