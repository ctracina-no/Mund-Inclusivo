'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const LANGUAGES = ['pt', 'en', 'es', 'zh', 'hi', 'fr', 'it', 'de'];
const STORAGE_KEY = 'mundoInclusivoPreferences';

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
  },
  it: {
    explore: 'Esplora il tema →', open: 'Apri la lettura ↗', shortReading: 'Lettura breve',
    langTag: 'it', loadError: 'Impossibile caricare il contenuto. Verifica che content.json si trovi nella stessa cartella del sito.',
    quizOk: 'Esatto! La portata non prova la veridicità. Verifica fonti e prove.',
    quizNo: 'Non necessariamente. I like mostrano l’interazione, non la qualità delle prove.'
  },
  de: {
    explore: 'Thema entdecken →', open: 'Lesetext öffnen ↗', shortReading: 'Kurzer Lesetext',
    langTag: 'de', loadError: 'Der Inhalt konnte nicht geladen werden. Prüfen Sie, ob sich content.json im selben Ordner wie die Website befindet.',
    quizOk: 'Richtig! Reichweite beweist keine Wahrheit. Prüfen Sie Quellen und Belege.',
    quizNo: 'Nicht unbedingt. Likes zeigen Interaktion, nicht die Qualität der Belege.'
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
    ? Math.min(150, Math.max(80, Math.round(preferences.font / 10) * 10))
    : 100;

  const root = document.documentElement;
  root.classList.remove('dark-mode', 'high-contrast');

  if (preferences.theme === 'dark-mode') root.classList.add('dark-mode');
  if (preferences.theme === 'high-contrast') root.classList.add('high-contrast');

  applyFont();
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
  renderQuiz();

  updateColorVisionTexts();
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
  if (!text) return;

  // Temas com texto completo (campo *_full) são exibidos em blocos com título.
  const full = getField(item, 'full');
  if (full) {
    text.innerHTML = full.split('\n\n').map((block) => {
      const [heading, ...body] = block.split('\n');
      return `<span class="modal-label">${escapeHTML(heading)}</span><span class="modal-block">${escapeHTML(body.join(' '))}</span>`;
    }).join('');
  } else {
    text.textContent = getField(item, 'text');
  }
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

// Tamanho do texto: limites e passo usados também pelo visualizador do painel.
const FONT_MIN = 80;
const FONT_MAX = 150;
const FONT_STEP = 10;
const FONT_DEFAULT = 100;

// Aplica o tamanho atual e atualiza o visualizador (barra em etapas + porcentagem).
function applyFont() {
  document.documentElement.style.setProperty('--scale', String(font / 100));

  const steps = $('#fontSteps');
  if (steps) {
    const total = (FONT_MAX - FONT_MIN) / FONT_STEP + 1;
    if (steps.children.length !== total) {
      steps.innerHTML = Array.from({ length: total }, (_, i) => {
        const value = FONT_MIN + i * FONT_STEP;
        return `<span class="font-step${value === FONT_DEFAULT ? ' is-default' : ''}" data-value="${value}"></span>`;
      }).join('');
    }
    [...steps.children].forEach((step) => {
      step.classList.toggle('on', Number(step.dataset.value) <= font);
    });
  }

  const meter = $('#fontMeter');
  if (meter) {
    meter.setAttribute('aria-valuenow', String(font));
    meter.setAttribute('aria-valuetext', `${font}%`);
  }
  if ($('#fontValue')) $('#fontValue').textContent = `${font}%`;

  // Desativa o botão quando o limite foi atingido.
  if ($('#fontDown')) $('#fontDown').disabled = font <= FONT_MIN;
  if ($('#fontUp')) $('#fontUp').disabled = font >= FONT_MAX;
}

$('#fontUp')?.addEventListener('click', () => {
  font = Math.min(FONT_MAX, font + FONT_STEP);
  applyFont();
  savePreferences();
});

$('#fontDown')?.addEventListener('click', () => {
  font = Math.max(FONT_MIN, font - FONT_STEP);
  applyFont();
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

const quizContent = {
  pt: {
    trueLabel: 'Verdadeiro', falseLabel: 'Falso', next: 'Próxima pergunta', result: 'Ver resultado', restart: 'Refazer quiz',
    progress: (n) => `Pergunta ${n} de 5`, score: (n) => `Acertos: ${n}/5`, complete: 'Quiz concluído!',
    final: (n) => `Você acertou ${n} de 5 perguntas.`, correct: 'Você acertou!', incorrect: 'Não foi dessa vez.',
    questions: [
      { statement: 'Pessoas autistas podem apresentar diferenças na sensibilidade a sons, luzes, cheiros ou texturas.', truth: true,
        explanation: 'O Instituto Nacional de Saúde Mental dos EUA explica que pessoas autistas podem ser mais ou menos sensíveis a estímulos como luz, som, roupas e temperatura.' },
      { statement: 'Linguagem clara, instruções curtas e uma navegação previsível podem tornar conteúdos digitais mais acessíveis para pessoas com diferentes necessidades cognitivas e de aprendizagem.', truth: true,
        explanation: 'O W3C recomenda palavras fáceis, frases curtas, instruções separadas e estruturas consistentes para facilitar a compreensão e a navegação.' },
      { statement: 'A acessibilidade física se resume a instalar uma rampa na entrada; portas, corredores, transporte e circulação interna não fazem parte dela.', truth: false,
        correction: 'A acessibilidade também envolve rotas sem obstáculos, portas adequadas, circulação nos espaços, transporte e acesso a diferentes ambientes e serviços.' },
      { statement: 'A depressão é apenas uma tristeza passageira e não pode afetar o sono, a energia ou a concentração.', truth: false,
        correction: 'A depressão é diferente de oscilações comuns de humor e pode envolver alterações no sono, cansaço e dificuldade de concentração.' },
      { statement: 'O estigma social pode dificultar que pessoas com transtornos mentais procurem e recebam cuidados de saúde.', truth: true,
        explanation: 'A Organização Mundial da Saúde identifica o estigma associado aos transtornos mentais como uma das barreiras ao acesso ao cuidado.' }
    ]
  },
  en: {
    trueLabel: 'True', falseLabel: 'False', next: 'Next question', result: 'See result', restart: 'Retake quiz',
    progress: (n) => `Question ${n} of 5`, score: (n) => `Correct: ${n}/5`, complete: 'Quiz completed!',
    final: (n) => `You got ${n} out of 5 questions right.`, correct: 'That’s right!', incorrect: 'Not quite.',
    questions: [
      { statement: 'Autistic people may experience differences in sensitivity to sounds, lights, smells or textures.', truth: true,
        explanation: 'The US National Institute of Mental Health explains that autistic people may be more or less sensitive to stimuli such as light, sound, clothing and temperature.' },
      { statement: 'Clear language, short instructions and predictable navigation can make digital content more accessible to people with different cognitive and learning needs.', truth: true,
        explanation: 'W3C recommends easy words, short sentences, separate instructions and consistent structures to support understanding and navigation.' },
      { statement: 'Physical accessibility only means installing a ramp at the entrance; doors, corridors, transport and indoor routes are not part of it.', truth: false,
        correction: 'Accessibility also includes obstacle-free routes, suitable doors, movement through spaces, transport and access to different places and services.' },
      { statement: 'Depression is only temporary sadness and cannot affect sleep, energy or concentration.', truth: false,
        correction: 'Depression is different from ordinary mood changes and may involve sleep problems, tiredness and difficulty concentrating.' },
      { statement: 'Social stigma can make it harder for people with mental health conditions to seek and receive care.', truth: true,
        explanation: 'The World Health Organization identifies stigma associated with mental disorders as one barrier to accessing care.' }
    ]
  },
  es: {
    trueLabel: 'Verdadero', falseLabel: 'Falso', next: 'Siguiente pregunta', result: 'Ver resultado', restart: 'Repetir cuestionario',
    progress: (n) => `Pregunta ${n} de 5`, score: (n) => `Aciertos: ${n}/5`, complete: '¡Cuestionario terminado!',
    final: (n) => `Has acertado ${n} de 5 preguntas.`, correct: '¡Muy bien!', incorrect: 'No exactamente.',
    questions: [
      { statement: 'Las personas autistas pueden presentar diferencias en la sensibilidad a sonidos, luces, olores o texturas.', truth: true,
        explanation: 'El Instituto Nacional de Salud Mental de EE. UU. explica que las personas autistas pueden tener mayor o menor sensibilidad a estímulos como la luz, el sonido, la ropa y la temperatura.' },
      { statement: 'El lenguaje claro, las instrucciones breves y la navegación previsible pueden hacer que el contenido digital sea más accesible para personas con distintas necesidades cognitivas y de aprendizaje.', truth: true,
        explanation: 'W3C recomienda palabras sencillas, frases cortas, instrucciones separadas y estructuras coherentes para facilitar la comprensión y la navegación.' },
      { statement: 'La accesibilidad física consiste únicamente en instalar una rampa en la entrada; las puertas, los pasillos, el transporte y los recorridos interiores no forman parte de ella.', truth: false,
        correction: 'La accesibilidad también incluye rutas sin obstáculos, puertas adecuadas, circulación por los espacios, transporte y acceso a distintos lugares y servicios.' },
      { statement: 'La depresión es solo una tristeza pasajera y no puede afectar al sueño, la energía o la concentración.', truth: false,
        correction: 'La depresión es diferente de los cambios habituales de humor y puede incluir alteraciones del sueño, cansancio y dificultades de concentración.' },
      { statement: 'El estigma social puede dificultar que las personas con trastornos mentales busquen y reciban atención.', truth: true,
        explanation: 'La Organización Mundial de la Salud identifica el estigma asociado a los trastornos mentales como una barrera para acceder a la atención.' }
    ]
  },
  zh: {
    trueLabel: '正确', falseLabel: '错误', next: '下一题', result: '查看结果', restart: '重新测验',
    progress: (n) => `第 ${n} 题，共 5 题`, score: (n) => `答对：${n}/5`, complete: '测验完成！',
    final: (n) => `你答对了 5 题中的 ${n} 题。`, correct: '回答正确！', incorrect: '再试一次。',
    questions: [
      { statement: '自闭症人士可能对声音、光线、气味或质地有不同的感官敏感度。', truth: true,
        explanation: '美国国家精神卫生研究所说明，自闭症人士对光线、声音、衣物和温度等刺激可能更加敏感，也可能不那么敏感。' },
      { statement: '清晰的语言、简短的说明和可预测的导航，可以让数字内容更容易被具有不同认知和学习需求的人使用。', truth: true,
        explanation: 'W3C 建议使用简单词语、短句、分步骤说明和一致的结构，以帮助理解和浏览。' },
      { statement: '无障碍环境只需要在入口安装坡道；门、走廊、交通和室内通道都不属于无障碍设计。', truth: false,
        correction: '无障碍还包括无障碍通道、合适的门、空间内的通行、交通，以及进入不同场所和服务的便利。' },
      { statement: '抑郁症只是一时的悲伤，不会影响睡眠、精力或注意力。', truth: false,
        correction: '抑郁症不同于日常情绪波动，可能伴随睡眠变化、疲劳和注意力困难。' },
      { statement: '社会污名可能使患有心理健康问题的人更难寻求和获得照护。', truth: true,
        explanation: '世界卫生组织指出，与精神障碍相关的污名是获得照护的障碍之一。' }
    ]
  },
  hi: {
    trueLabel: 'सही', falseLabel: 'गलत', next: 'अगला प्रश्न', result: 'परिणाम देखें', restart: 'क्विज़ फिर से करें',
    progress: (n) => `प्रश्न ${n} / 5`, score: (n) => `सही उत्तर: ${n}/5`, complete: 'क्विज़ पूरा हुआ!',
    final: (n) => `आपने 5 में से ${n} प्रश्नों के सही उत्तर दिए।`, correct: 'बिल्कुल सही!', incorrect: 'यह सही नहीं है।',
    questions: [
      { statement: 'ऑटिस्टिक लोगों में ध्वनि, रोशनी, गंध या बनावट के प्रति संवेदनशीलता अलग-अलग हो सकती है।', truth: true,
        explanation: 'अमेरिका का नेशनल इंस्टीट्यूट ऑफ मेंटल हेल्थ बताता है कि ऑटिस्टिक लोग रोशनी, आवाज़, कपड़ों और तापमान जैसे उद्दीपनों के प्रति अधिक या कम संवेदनशील हो सकते हैं।' },
      { statement: 'स्पष्ट भाषा, छोटे निर्देश और अनुमानित नेविगेशन अलग-अलग संज्ञानात्मक और सीखने की ज़रूरतों वाले लोगों के लिए डिजिटल सामग्री को अधिक सुलभ बना सकते हैं।', truth: true,
        explanation: 'W3C समझ और नेविगेशन में मदद के लिए सरल शब्दों, छोटे वाक्यों, अलग-अलग निर्देशों और एकसमान संरचना की सलाह देता है।' },
      { statement: 'शारीरिक सुगम्यता का मतलब केवल प्रवेश द्वार पर रैंप लगाना है; दरवाज़े, गलियारे, परिवहन और अंदर के रास्ते इसका हिस्सा नहीं हैं।', truth: false,
        correction: 'सुगम्यता में बाधा-रहित रास्ते, उपयुक्त दरवाज़े, स्थानों के भीतर आवाजाही, परिवहन और विभिन्न स्थानों व सेवाओं तक पहुँच भी शामिल है।' },
      { statement: 'अवसाद केवल थोड़े समय की उदासी है और यह नींद, ऊर्जा या एकाग्रता को प्रभावित नहीं कर सकता।', truth: false,
        correction: 'अवसाद सामान्य मनोदशा में होने वाले बदलावों से अलग है और इसमें नींद की समस्या, थकान तथा एकाग्रता में कठिनाई हो सकती है।' },
      { statement: 'सामाजिक कलंक मानसिक स्वास्थ्य स्थितियों वाले लोगों के लिए सहायता माँगना और प्राप्त करना कठिन बना सकता है।', truth: true,
        explanation: 'विश्व स्वास्थ्य संगठन मानसिक विकारों से जुड़े कलंक को देखभाल प्राप्त करने में एक बाधा मानता है।' }
    ]
  },
  fr: {
    trueLabel: 'Vrai', falseLabel: 'Faux', next: 'Question suivante', result: 'Voir le résultat', restart: 'Recommencer le quiz',
    progress: (n) => `Question ${n} sur 5`, score: (n) => `Bonnes réponses : ${n}/5`, complete: 'Quiz terminé !',
    final: (n) => `Vous avez obtenu ${n} bonne(s) réponse(s) sur 5.`, correct: 'Exact !', incorrect: 'Pas tout à fait.',
    questions: [
      { statement: 'Les personnes autistes peuvent présenter des différences de sensibilité aux sons, à la lumière, aux odeurs ou aux textures.', truth: true,
        explanation: 'Le National Institute of Mental Health des États-Unis explique que les personnes autistes peuvent être plus ou moins sensibles à des stimuli comme la lumière, le son, les vêtements et la température.' },
      { statement: 'Un langage clair, des consignes courtes et une navigation prévisible peuvent rendre les contenus numériques plus accessibles aux personnes ayant différents besoins cognitifs et d’apprentissage.', truth: true,
        explanation: 'Le W3C recommande des mots simples, des phrases courtes, des consignes séparées et des structures cohérentes pour faciliter la compréhension et la navigation.' },
      { statement: 'L’accessibilité physique consiste uniquement à installer une rampe à l’entrée ; les portes, les couloirs, les transports et les déplacements à l’intérieur n’en font pas partie.', truth: false,
        correction: 'L’accessibilité comprend aussi des parcours sans obstacles, des portes adaptées, la circulation dans les espaces, les transports et l’accès aux différents lieux et services.' },
      { statement: 'La dépression est seulement une tristesse passagère et ne peut pas affecter le sommeil, l’énergie ou la concentration.', truth: false,
        correction: 'La dépression est différente des variations ordinaires de l’humeur et peut entraîner des troubles du sommeil, de la fatigue et des difficultés de concentration.' },
      { statement: 'La stigmatisation sociale peut rendre plus difficile la recherche et l’accès aux soins pour les personnes ayant des troubles de santé mentale.', truth: true,
        explanation: 'L’Organisation mondiale de la Santé identifie la stigmatisation liée aux troubles mentaux comme un obstacle à l’accès aux soins.' }
    ]
  },
  it: {
    trueLabel: 'Vero', falseLabel: 'Falso', next: 'Prossima domanda', result: 'Vedi il risultato', restart: 'Rifai il quiz',
    progress: (n) => `Domanda ${n} di 5`, score: (n) => `Risposte esatte: ${n}/5`, complete: 'Quiz completato!',
    final: (n) => `Hai risposto correttamente a ${n} domande su 5.`, correct: 'Esatto!', incorrect: 'Non proprio.',
    questions: [
      { statement: 'Le persone autistiche possono avere differenze nella sensibilità a suoni, luci, odori o consistenze.', truth: true,
        explanation: 'Il National Institute of Mental Health degli Stati Uniti spiega che le persone autistiche possono essere più o meno sensibili a stimoli come luce, suoni, vestiti e temperatura.' },
      { statement: 'Un linguaggio chiaro, istruzioni brevi e una navigazione prevedibile possono rendere i contenuti digitali più accessibili alle persone con diverse esigenze cognitive e di apprendimento.', truth: true,
        explanation: 'Il W3C raccomanda parole semplici, frasi brevi, istruzioni separate e strutture coerenti per facilitare la comprensione e la navigazione.' },
      { statement: 'L’accessibilità fisica si riduce all’installazione di una rampa all’ingresso; porte, corridoi, trasporti e percorsi interni non ne fanno parte.', truth: false,
        correction: 'L’accessibilità comprende anche percorsi privi di ostacoli, porte adeguate, la circolazione negli spazi, i trasporti e l’accesso a luoghi e servizi diversi.' },
      { statement: 'La depressione è solo una tristezza passeggera e non può influire su sonno, energia o concentrazione.', truth: false,
        correction: 'La depressione è diversa dai normali sbalzi d’umore e può comportare alterazioni del sonno, stanchezza e difficoltà di concentrazione.' },
      { statement: 'Lo stigma sociale può rendere più difficile per le persone con disturbi mentali cercare e ricevere cure.', truth: true,
        explanation: 'L’Organizzazione Mondiale della Sanità identifica lo stigma legato ai disturbi mentali come una delle barriere all’accesso alle cure.' }
    ]
  },
  de: {
    trueLabel: 'Wahr', falseLabel: 'Falsch', next: 'Nächste Frage', result: 'Ergebnis anzeigen', restart: 'Quiz wiederholen',
    progress: (n) => `Frage ${n} von 5`, score: (n) => `Richtig: ${n}/5`, complete: 'Quiz abgeschlossen!',
    final: (n) => `Sie haben ${n} von 5 Fragen richtig beantwortet.`, correct: 'Richtig!', incorrect: 'Nicht ganz.',
    questions: [
      { statement: 'Autistische Menschen können Unterschiede in der Empfindlichkeit gegenüber Geräuschen, Licht, Gerüchen oder Texturen haben.', truth: true,
        explanation: 'Das US-amerikanische National Institute of Mental Health erklärt, dass autistische Menschen auf Reize wie Licht, Geräusche, Kleidung und Temperatur mehr oder weniger empfindlich reagieren können.' },
      { statement: 'Klare Sprache, kurze Anleitungen und eine vorhersehbare Navigation können digitale Inhalte für Menschen mit unterschiedlichen kognitiven und Lernbedürfnissen zugänglicher machen.', truth: true,
        explanation: 'Das W3C empfiehlt einfache Wörter, kurze Sätze, getrennte Anweisungen und konsistente Strukturen, um Verständnis und Navigation zu erleichtern.' },
      { statement: 'Körperliche Barrierefreiheit bedeutet nur, am Eingang eine Rampe zu installieren; Türen, Flure, Verkehrsmittel und Wege im Inneren gehören nicht dazu.', truth: false,
        correction: 'Barrierefreiheit umfasst auch hindernisfreie Wege, geeignete Türen, Bewegung innerhalb von Räumen, Verkehrsmittel und den Zugang zu verschiedenen Orten und Diensten.' },
      { statement: 'Depression ist nur eine vorübergehende Traurigkeit und kann Schlaf, Energie oder Konzentration nicht beeinträchtigen.', truth: false,
        correction: 'Depression unterscheidet sich von gewöhnlichen Stimmungsschwankungen und kann Schlafprobleme, Müdigkeit und Konzentrationsschwierigkeiten mit sich bringen.' },
      { statement: 'Soziale Stigmatisierung kann es Menschen mit psychischen Erkrankungen erschweren, Hilfe zu suchen und zu erhalten.', truth: true,
        explanation: 'Die Weltgesundheitsorganisation nennt die Stigmatisierung psychischer Störungen als eine der Barrieren beim Zugang zur Versorgung.' }
    ]
  }
};

let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;
let quizSelectedAnswer = null;

function renderQuiz() {
  const questionElement = $('#quizQuestion');
  const trueButton = $('#quizTrue');
  const falseButton = $('#quizFalse');
  const nextButton = $('#quizNext');
  const restartButton = $('#quizRestart');
  const feedback = $('#quizFeedback');
  const progress = $('#quizProgress');
  const progressBar = $('#quizProgressBar');
  const score = $('#quizScore');
  if (!questionElement || !trueButton || !falseButton || !nextButton || !restartButton) return;

  const t = quizContent[lang] || quizContent.pt;
  trueButton.textContent = t.trueLabel;
  falseButton.textContent = t.falseLabel;
  restartButton.textContent = t.restart;
  score.textContent = t.score(quizScore);

  if (quizIndex >= t.questions.length) {
    progress.textContent = t.complete;
    progressBar.style.width = '100%';
    questionElement.textContent = t.complete;
    $('#quizOptions').hidden = true;
    feedback.textContent = t.final(quizScore);
    feedback.className = 'quiz-feedback quiz-result';
    nextButton.hidden = true;
    restartButton.hidden = false;
    score.textContent = '';
    return;
  }

  const question = t.questions[quizIndex];
  progress.textContent = t.progress(quizIndex + 1);
  progressBar.style.width = `${(quizIndex / t.questions.length) * 100}%`;
  questionElement.textContent = question.statement;
  $('#quizOptions').hidden = false;
  trueButton.classList.remove('correct-answer', 'incorrect-answer');
  falseButton.classList.remove('correct-answer', 'incorrect-answer');
  trueButton.setAttribute('aria-pressed', String(quizAnswered && quizSelectedAnswer === true));
  falseButton.setAttribute('aria-pressed', String(quizAnswered && quizSelectedAnswer === false));
  nextButton.hidden = false;
  nextButton.textContent = quizIndex === t.questions.length - 1 ? t.result : t.next;
  restartButton.hidden = true;

  if (quizAnswered) {
    const selectedButton = quizSelectedAnswer ? trueButton : falseButton;
    const correctButton = question.truth ? trueButton : falseButton;
    trueButton.disabled = true;
    falseButton.disabled = true;
    correctButton.classList.add('correct-answer');
    if (selectedButton !== correctButton) selectedButton.classList.add('incorrect-answer');
    const isCorrect = quizSelectedAnswer === question.truth;
    feedback.textContent = `${isCorrect ? t.correct : t.incorrect} ${question.truth ? question.explanation : question.correction}`;
    feedback.className = `quiz-feedback ${isCorrect ? 'feedback-correct' : 'feedback-incorrect'}`;
    nextButton.disabled = false;
  } else {
    trueButton.disabled = false;
    falseButton.disabled = false;
    feedback.textContent = '';
    feedback.className = 'quiz-feedback';
    nextButton.disabled = true;
  }
}

function answerQuiz(answer) {
  if (quizAnswered) return;
  const t = quizContent[lang] || quizContent.pt;
  const question = t.questions[quizIndex];
  if (!question) return;

  quizAnswered = true;
  quizSelectedAnswer = answer;
  const isCorrect = answer === question.truth;
  if (isCorrect) quizScore += 1;

  const trueButton = $('#quizTrue');
  const falseButton = $('#quizFalse');
  const selectedButton = answer ? trueButton : falseButton;
  const correctButton = question.truth ? trueButton : falseButton;
  trueButton.disabled = true;
  falseButton.disabled = true;
  selectedButton.setAttribute('aria-pressed', 'true');
  correctButton.classList.add('correct-answer');
  if (!isCorrect) selectedButton.classList.add('incorrect-answer');

  const feedback = $('#quizFeedback');
  feedback.textContent = `${isCorrect ? t.correct : t.incorrect} ${question.truth ? question.explanation : question.correction}`;
  feedback.classList.add(isCorrect ? 'feedback-correct' : 'feedback-incorrect');
  $('#quizScore').textContent = t.score(quizScore);
  $('#quizNext').disabled = false;
}

$('#quizTrue')?.addEventListener('click', () => answerQuiz(true));
$('#quizFalse')?.addEventListener('click', () => answerQuiz(false));
$('#quizNext')?.addEventListener('click', () => {
  if (!quizAnswered) return;
  quizIndex += 1;
  quizAnswered = false;
  quizSelectedAnswer = null;
  renderQuiz();
});
$('#quizRestart')?.addEventListener('click', () => {
  quizIndex = 0;
  quizScore = 0;
  quizAnswered = false;
  quizSelectedAnswer = null;
  renderQuiz();
});



/* =================================
   ACESSIBILIDADE DE CORES
================================= */

const colorVisionMode = document.getElementById("colorVisionMode");
const colorVisionDescription = document.getElementById("colorVisionDescription");

// Traduções das descrições
const colorVisionTexts = {

    pt: {
        none: "Cores originais do site.",
        protanopia: "Paleta adaptada para pessoas com protanopia.",
        deuteranopia: "Paleta adaptada para pessoas com deuteranopia.",
        tritanopia: "Paleta adaptada para pessoas com tritanopia.",
        achromatopsia: "Paleta em escala de cinza para pessoas com acromatopsia."
    },

    en: {
        none: "Original website colors.",
        protanopia: "Adapted palette for people with protanopia.",
        deuteranopia: "Adapted palette for people with deuteranopia.",
        tritanopia: "Adapted palette for people with tritanopia.",
        achromatopsia: "Grayscale palette for people with achromatopsia."
    },

    es: {
        none: "Colores originales del sitio.",
        protanopia: "Paleta adaptada para personas con protanopia.",
        deuteranopia: "Paleta adaptada para personas con deuteranopia.",
        tritanopia: "Paleta adaptada para personas con tritanopia.",
        achromatopsia: "Paleta en escala de grises para personas con acromatopsia."
    },

    zh: {
        none: "网站的原始颜色。",
        protanopia: "为红色盲人士调整的配色方案。",
        deuteranopia: "为绿色盲人士调整的配色方案。",
        tritanopia: "为蓝黄色盲人士调整的配色方案。",
        achromatopsia: "为全色盲人士提供的灰度配色方案。"
    },

    hi: {
        none: "वेबसाइट के मूल रंग।",
        protanopia: "प्रोटैनोपिया वाले लोगों के लिए अनुकूलित रंग।",
        deuteranopia: "ड्यूटेरैनोपिया वाले लोगों के लिए अनुकूलित रंग।",
        tritanopia: "ट्राइटैनोपिया वाले लोगों के लिए अनुकूलित रंग।",
        achromatopsia: "अक्रोमैटोप्सिया वाले लोगों के लिए ग्रेस्केल रंग।"
    },

    fr: {
        none: "Couleurs originales du site.",
        protanopia: "Palette adaptée aux personnes atteintes de protanopie.",
        deuteranopia: "Palette adaptée aux personnes atteintes de deutéranopie.",
        tritanopia: "Palette adaptée aux personnes atteintes de tritanopie.",
        achromatopsia: "Palette en niveaux de gris pour les personnes atteintes d'achromatopsie."
    },

    it: {
        none: "Colori originali del sito.",
        protanopia: "Palette adattata per persone con protanopia.",
        deuteranopia: "Palette adattata per persone con deuteranopia.",
        tritanopia: "Palette adattata per persone con tritanopia.",
        achromatopsia: "Palette in scala di grigi per persone con acromatopsia."
    },

    de: {
        none: "Originalfarben der Website.",
        protanopia: "Angepasste Farbpalette für Menschen mit Protanopie.",
        deuteranopia: "Angepasste Farbpalette für Menschen mit Deuteranopie.",
        tritanopia: "Angepasste Farbpalette für Menschen mit Tritanopie.",
        achromatopsia: "Graustufenpalette für Menschen mit Achromatopsie."
    }

};

// Atualiza a descrição conforme o idioma e o modo
function updateColorVisionTexts() {

    if (!colorVisionMode || !colorVisionDescription) return;

    const idiomaAtual = colorVisionTexts[lang]
        ? lang
        : "pt";

    const modoAtual = colorVisionMode.value;

    colorVisionDescription.textContent =
        colorVisionTexts[idiomaAtual][modoAtual];

}

// Aplica o modo escolhido
function aplicarModoDaltonismo(modo) {

    document.documentElement.setAttribute(
        "data-color-vision",
        modo
    );

    if (colorVisionMode) colorVisionMode.value = modo;

    try {
        localStorage.setItem("modoDaltonismo", modo);
    } catch (erro) {
        console.warn("Não foi possível salvar o modo de cores:", erro);
    }

    updateColorVisionTexts();

}

// Detecta a escolha do visitante
colorVisionMode?.addEventListener("change", function () {

    aplicarModoDaltonismo(colorVisionMode.value);

});

// Recupera a preferência salva
let modoDaltonismoSalvo = "none";

try {
    modoDaltonismoSalvo = localStorage.getItem("modoDaltonismo") || "none";
} catch (erro) {
    console.warn("Não foi possível ler o modo de cores salvo:", erro);
}

if (!colorVisionMode?.querySelector(`option[value="${modoDaltonismoSalvo}"]`)) {
    modoDaltonismoSalvo = "none";
}

// Aplica a preferência ao carregar
aplicarModoDaltonismo(modoDaltonismoSalvo);


/* =================================
   MENU DE ACESSIBILIDADE
================================= */

const accessibilityToggle =
    document.getElementById("accessibilityToggle");

const accessibilityPanel =
    document.getElementById("accessibilityPanel");

// Abre e fecha o painel
accessibilityToggle.addEventListener("click", function () {

    const estaAberto =
        accessibilityToggle.getAttribute("aria-expanded") === "true";

    accessibilityToggle.setAttribute(
        "aria-expanded",
        String(!estaAberto)
    );

    accessibilityPanel.hidden = estaAberto;

});

// Fecha ao clicar fora do menu
document.addEventListener("click", function (event) {

    const clicouDentro =
        accessibilityToggle.contains(event.target) ||
        accessibilityPanel.contains(event.target);

    if (!clicouDentro) {
        accessibilityPanel.hidden = true;
        accessibilityToggle.setAttribute("aria-expanded", "false");
    }

});

// Fecha ao pressionar Escape
document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        accessibilityPanel.hidden = true;
        accessibilityToggle.setAttribute("aria-expanded", "false");
        accessibilityToggle.focus();
    }

});


/* =================================
   INICIALIZAÇÃO
   (fica no fim do arquivo para que tudo acima já esteja declarado)
================================= */

loadPreferences();
updateLang();
loadContent();
