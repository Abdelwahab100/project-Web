/* =========================================================
   GÉNÉRATEUR DE CARTE D’ÉTUDIANT — script.js
   JavaScript pur, sans bibliothèque.

   Organisation du fichier :
   1.  Sélection des éléments du DOM
   2.  Lecture du formulaire (getCardData)
   3.  Mise à jour de la carte (updateCard)
   4.  Niveaux d’études selon le diplôme
   5.  Photo de l’étudiant
   6.  Validation
   7.  Notifications
   8.  Téléchargement de la carte en PNG (canvas)
   9.  Thème clair / sombre
   10. Écouteurs d’événements (là où tout est relié)
   11. Démarrage
   ========================================================= */

'use strict';


/* =========================================================
   1. SÉLECTION DES ÉLÉMENTS DU DOM
   ========================================================= */

// getElementById : trouve UN élément grâce à son id
const form = document.getElementById('cardForm');
const card = document.getElementById('idCard');              // la scène (survol et animation)
const cardFlipper = document.getElementById('cardFlipper');  // pivote entre recto et verso
const cardFront = document.getElementById('cardFront');
const cardBack = document.getElementById('cardBack');
const toastRegion = document.getElementById('toastRegion');
const showIdToggle = document.getElementById('showStudentId');
const showYearToggle = document.getElementById('showAcademicYear');
const showPatternToggle = document.getElementById('showPattern');
const degreeSelect = document.getElementById('degree');
const levelSelect = document.getElementById('level');
const photoInput = document.getElementById('photoInput');
const removePhotoBtn = document.getElementById('removePhotoBtn');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const clearBtn = document.getElementById('clearBtn');

// querySelector : trouve le PREMIER élément qui correspond à un sélecteur CSS
const themeToggle = document.querySelector('#themeToggle');

// querySelectorAll : trouve TOUS les éléments qui correspondent (liste parcourue avec forEach)
const liveFields = document.querySelectorAll('[data-live]');                // champs qui mettent la carte à jour
const colorOptions = document.querySelectorAll('input[name="cardColor"]');  // pastilles de couleur
const inkOptions = document.querySelectorAll('input[name="inkColor"]');     // texte clair / foncé
const sideButtons = document.querySelectorAll('[data-side]');               // boutons Recto / Verso

// Éléments de la carte qui affichent du texte.
// Chaque ligne signifie : « mettre la valeur `key` dans cet élément,
// et afficher `placeholder` (atténué) quand la valeur est vide ».
const cardTextFields = [
  // Recto
  { key: 'university',  element: document.getElementById('cardUniversity'), placeholder: 'Nom de l’université' },
  { key: 'faculty',     element: document.getElementById('cardFaculty'),    placeholder: 'Établissement / Faculté' },
  { key: 'fullName',    element: document.getElementById('cardName'),       placeholder: 'Nom et prénom' },
  { key: 'programLine', element: document.getElementById('cardProgram'),    placeholder: 'Diplôme et filière' },
  { key: 'studentId',   element: document.getElementById('cardId'),         placeholder: 'N° de carte' },
  { key: 'level',       element: document.getElementById('cardLevel'),      placeholder: 'Niveau' },
  { key: 'year',        element: document.getElementById('cardYear'),       placeholder: 'Année' },
  { key: 'cityLine',    element: document.getElementById('cardCity'),       placeholder: 'Ville' },
  // Verso
  { key: 'university',  element: document.getElementById('backUniversity'), placeholder: 'Nom de l’université' },
  { key: 'facultyCity', element: document.getElementById('backFaculty'),    placeholder: 'Établissement, ville' },
  { key: 'email',       element: document.getElementById('backEmail'),      placeholder: 'prenom.nom@etu.universite.ac.ma' },
  { key: 'year',        element: document.getElementById('backYear'),       placeholder: 'Année' }
];

const cardPhoto = document.getElementById('cardPhoto');
const cardInitials = document.getElementById('cardInitials');
const cardPattern = document.getElementById('cardPattern');
const cardQr = document.getElementById('cardQr');
const cardMeta = document.getElementById('cardMeta');
const idField = document.getElementById('idField');
const yearField = document.getElementById('yearField');

// Niveaux d’études proposés pour chaque diplôme (système LMD marocain)
const levelsByDegree = {
  'Licence': ['Licence 1 (S1)', 'Licence 1 (S2)', 'Licence 2 (S3)', 'Licence 2 (S4)', 'Licence 3 (S5)', 'Licence 3 (S6)'],
  'Licence professionnelle': ['Semestre S5', 'Semestre S6'],
  'Master': ['Master 1 (S1)', 'Master 1 (S2)', 'Master 2 (S3)', 'Master 2 (S4)'],
  'Cycle ingénieur': ['1re année', '2e année', '3e année'],
  'Doctorat': ['1re année', '2e année', '3e année']
};

// Variables d’état : ce que le programme doit « retenir »
let currentSide = 'front';   // face affichée : 'front' (recto) ou 'back' (verso)
let photoUrl = '';           // adresse temporaire de la photo choisie
let uploadedPhoto = null;    // image chargée (utilisée pour l’export PNG)


/* =========================================================
   2. LECTURE DU FORMULAIRE
   Une seule fonction rassemble toutes les valeurs : le reste
   du code n’a jamais besoin de toucher directement aux champs.
   ========================================================= */

function getInitials(fullName) {
  // « Abdelwahab Moussaid » -> ["Abdelwahab", "Moussaid"] -> « AM »
  const words = fullName.split(/\s+/).filter(Boolean);

  if (words.length === 0) return 'ET';                 // rien de saisi : « ET » pour étudiant
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function getCardData() {
  // .value donne le texte saisi ; .trim() enlève les espaces au début et à la fin
  const read = (id) => document.getElementById(id).value.trim();

  const fullName = read('fullName');
  const degree = read('degree');
  const program = read('program');
  const faculty = read('faculty');
  const city = read('city');

  return {
    fullName: fullName,
    studentId: read('studentId'),
    email: read('email'),
    year: read('academicYear'),
    university: read('university'),
    faculty: faculty,
    city: city,
    level: read('level'),
    // Textes composés : vides si l’information principale manque
    programLine: program ? degree + ' en ' + program : '',
    cityLine: city ? city + ', Maroc' : '',
    facultyCity: [faculty, city].filter(Boolean).join(', '),
    initials: getInitials(fullName),
    // :checked trouve le bouton radio sélectionné dans chaque groupe
    color: form.querySelector('input[name="cardColor"]:checked').value,
    ink: form.querySelector('input[name="inkColor"]:checked').value,
    showStudentId: showIdToggle.checked,
    showAcademicYear: showYearToggle.checked,
    showPattern: showPatternToggle.checked
  };
}


/* =========================================================
   3. MISE À JOUR DE LA CARTE
   ========================================================= */

// --- Motif en étoile à 8 branches (inspiré du zellige) ---
// Deux carrés tournés de 45° forment une étoile : 16 points alternant
// grand rayon (pointes) et petit rayon (creux).
function starPoints(centerX, centerY, radius) {
  const innerRadius = radius * 0.7654;
  const points = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i * 22.5 - 90) * Math.PI / 180;
    const r = i % 2 === 0 ? radius : innerRadius;
    points.push([centerX + r * Math.cos(angle), centerY + r * Math.sin(angle)]);
  }
  return points;
}

function setStarPoints(polygon, centerX, centerY, radius) {
  const text = starPoints(centerX, centerY, radius)
    .map((point) => point[0].toFixed(2) + ',' + point[1].toFixed(2))
    .join(' ');
  polygon.setAttribute('points', text);                // setAttribute modifie un attribut HTML/SVG
}

// --- Code QR d’exemple (motif fictif, non lisible) ---
function makeQrCells(seedText) {
  const size = 21;
  let seed = 12345;
  for (const character of seedText) {
    seed = (seed * 33 + character.charCodeAt(0)) % 2147483647;
  }

  const cells = [];
  for (let row = 0; row < size; row++) {
    const line = [];
    for (let col = 0; col < size; col++) {
      // Les trois grands carrés d’angle d’un code QR
      const inTopLeft = row < 7 && col < 7;
      const inTopRight = row < 7 && col >= size - 7;
      const inBottomLeft = row >= size - 7 && col < 7;

      if (inTopLeft || inTopRight || inBottomLeft) {
        const localRow = inBottomLeft ? row - (size - 7) : row;
        const localCol = inTopRight ? col - (size - 7) : col;
        const onBorder = localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6;
        const inCenter = localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
        line.push(onBorder || inCenter);
      } else if ((row < 8 && col < 8) || (row < 8 && col >= size - 8) || (row >= size - 8 && col < 8)) {
        line.push(false);                              // marge blanche autour des grands carrés
      } else {
        seed = (seed * 48271) % 2147483647;            // petit générateur pseudo-aléatoire
        line.push(seed % 100 < 48);
      }
    }
    cells.push(line);
  }
  return cells;
}

function renderQr(seedText) {
  const cells = makeQrCells(seedText);
  let path = '';
  cells.forEach((line, row) => {
    line.forEach((isDark, col) => {
      if (isDark) path += 'M' + col + ' ' + row + 'h1v1h-1z';
    });
  });
  // innerHTML : ici le texte ne contient que des nombres calculés par le programme, donc sans risque.
  cardQr.innerHTML = '<svg viewBox="0 0 21 21" shape-rendering="crispEdges"><path d="' + path + '"></path></svg>';
}

function updateCard() {
  const data = getCardData();

  // --- Contenu : textContent change le texte d’un élément ---
  cardTextFields.forEach((field) => {
    const value = data[field.key];
    field.element.textContent = value || field.placeholder;

    // classList.toggle(nom, vrai/faux) ajoute la classe si vrai, la retire si faux.
    // Le texte d’exemple (placeholder) est affiché atténué.
    field.element.classList.toggle('is-placeholder', !value);
  });

  cardInitials.textContent = data.initials;

  // --- Photo : style.backgroundImage affiche la photo choisie ---
  cardPhoto.style.backgroundImage = photoUrl ? 'url("' + photoUrl + '")' : 'none';
  cardPhoto.classList.toggle('has-photo', Boolean(photoUrl));

  // --- Style : element.style modifie le CSS directement depuis JavaScript ---
  card.style.color = data.ink;                         // couleur du texte (héritée par la carte)
  card.style.setProperty('--card-bg', data.color);     // couleur de fond de la carte

  // --- Visibilité : afficher / masquer avec une classe CSS ---
  idField.classList.toggle('is-hidden', !data.showStudentId);
  yearField.classList.toggle('is-hidden', !data.showAcademicYear);
  cardPattern.classList.toggle('is-hidden', !data.showPattern);

  // --- Code QR du verso ---
  renderQr(data.studentId + data.fullName);
}

function playCardAnimation() {
  // On retire la classe, on force le navigateur à s’en apercevoir (lecture de offsetWidth),
  // puis on la remet pour que l’animation CSS puisse recommencer.
  card.classList.remove('is-updating');
  void card.offsetWidth;
  card.classList.add('is-updating');
}

function setCardSide(side) {
  currentSide = side;
  cardFlipper.classList.toggle('is-flipped', side === 'back');

  sideButtons.forEach((button) => {
    const isActive = button.dataset.side === side;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  // La face cachée est masquée aux lecteurs d’écran
  cardFront.setAttribute('aria-hidden', String(side === 'back'));
  cardBack.setAttribute('aria-hidden', String(side === 'front'));
}


/* =========================================================
   4. NIVEAUX D’ÉTUDES SELON LE DIPLÔME
   ========================================================= */

function populateLevels(degree, preferredLevel) {
  const levels = levelsByDegree[degree] || [];

  levelSelect.replaceChildren();                       // vide la liste
  levels.forEach((levelName) => {
    const option = document.createElement('option');   // crée un nouvel élément <option>
    option.value = levelName;
    option.textContent = levelName;
    levelSelect.appendChild(option);                   // l’ajoute à la page
  });

  // Garde le niveau souhaité s’il existe, sinon prend le premier
  levelSelect.value = levels.includes(preferredLevel) ? preferredLevel : levels[0];
}


/* =========================================================
   5. PHOTO DE L’ÉTUDIANT
   ========================================================= */

function removePhoto() {
  if (photoUrl) URL.revokeObjectURL(photoUrl);         // libère la mémoire
  photoUrl = '';
  uploadedPhoto = null;
  photoInput.value = '';
}


/* =========================================================
   6. VALIDATION
   Chaque règle reçoit la valeur nettoyée et renvoie un message
   d’erreur, ou une chaîne vide si la valeur est correcte.
   ========================================================= */

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validationRules = {
  fullName:   (value) => (value ? '' : 'Veuillez saisir votre nom complet.'),
  studentId:  (value) => (value ? '' : 'Veuillez saisir le numéro de la carte d’étudiant.'),
  email: (value) => {
    if (!value) return 'Veuillez saisir votre adresse e-mail universitaire.';
    if (!emailPattern.test(value)) return 'Adresse e-mail invalide. Exemple : prenom.nom@etu.universite.ac.ma';
    return '';
  },
  university: (value) => (value ? '' : 'Veuillez indiquer votre université.'),
  faculty:    (value) => (value ? '' : 'Veuillez indiquer votre établissement ou votre faculté.'),
  city:       (value) => (value ? '' : 'Veuillez indiquer la ville.'),
  program:    (value) => (value ? '' : 'Veuillez indiquer votre filière.')
};

function showError(input, message) {
  const wrapper = input.closest('.field');             // le <div class="field"> qui entoure le champ
  wrapper.classList.add('has-error');                  // bordure rouge (CSS)
  input.setAttribute('aria-invalid', 'true');          // signale l’erreur aux lecteurs d’écran
  document.getElementById(input.id + 'Error').textContent = message;
}

function clearError(input) {
  const wrapper = input.closest('.field');
  wrapper.classList.remove('has-error');
  input.removeAttribute('aria-invalid');
  document.getElementById(input.id + 'Error').textContent = '';
}

function validateField(fieldId) {
  const input = document.getElementById(fieldId);
  const message = validationRules[fieldId](input.value.trim());

  if (message) {
    showError(input, message);
    return false;
  }
  clearError(input);
  return true;
}

function validateForm() {
  let firstInvalidInput = null;

  // Parcourt chaque champ qui possède une règle
  Object.keys(validationRules).forEach((fieldId) => {
    const isValid = validateField(fieldId);
    if (!isValid && !firstInvalidInput) {
      firstInvalidInput = document.getElementById(fieldId);
    }
  });

  if (firstInvalidInput) {
    firstInvalidInput.focus();                         // place le curseur sur le premier problème
    return false;
  }
  return true;
}

function clearAllErrors() {
  Object.keys(validationRules).forEach((fieldId) => {
    clearError(document.getElementById(fieldId));
  });
}


/* =========================================================
   7. NOTIFICATIONS
   ========================================================= */

// Icônes écrites par nous (aucun texte d’utilisateur) : innerHTML est donc sans risque ici.
const toastIcons = {
  success: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m8 12.5 2.8 2.8L16 9.5"></path></svg>',
  error: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7.5v5M12 16h.01"></path></svg>'
};

function showToast(message, type = 'success') {
  const toast = document.createElement('div');         // crée un nouvel élément
  toast.className = 'toast toast-' + type;

  // innerHTML pour notre icône, textContent pour le message
  toast.innerHTML = toastIcons[type] + '<span></span>';
  toast.querySelector('span').textContent = message;

  toastRegion.appendChild(toast);                      // l’ajoute à la page

  // Après 3 secondes : animation de sortie, puis suppression de l’élément
  setTimeout(() => {
    toast.classList.add('is-leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, 3200);
}


/* =========================================================
   8. TÉLÉCHARGEMENT DE LA CARTE EN PNG
   On redessine la carte sur un <canvas> (une surface de dessin
   intégrée au navigateur) puis on l’enregistre comme image.
   Les coordonnées sont les mêmes que dans style.css.
   ========================================================= */

const CARD_WIDTH = 540;                                // unités de conception
const CARD_HEIGHT = 540 * 54 / 85.6;                   // garde les proportions réelles
const EXPORT_SCALE = 3;                                // x3 pour une image nette

function roundedRectPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function setLetterSpacing(ctx, pixels) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = pixels + 'px';   // absent des très anciens navigateurs
}

// Raccourcit le texte avec « … » pour qu’il tienne dans maxWidth
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxWidth) {
    text = text.slice(0, -1);
  }
  return text.trimEnd() + '…';
}

// Découpe le texte en lignes (maxLines au maximum) qui tiennent dans maxWidth
function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let current = '';

  words.forEach((word) => {
    const attempt = current ? current + ' ' + word : word;
    if (ctx.measureText(attempt).width <= maxWidth || !current) {
      current = attempt;
    } else {
      lines.push(current);
      current = word;
    }
  });
  lines.push(current);

  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] += '…';
  }
  return lines.map((line) => fitText(ctx, line, maxWidth));
}

function starPath(ctx, centerX, centerY, radius) {
  ctx.beginPath();
  starPoints(centerX, centerY, radius).forEach((point, index) => {
    if (index === 0) ctx.moveTo(point[0], point[1]);
    else ctx.lineTo(point[0], point[1]);
  });
  ctx.closePath();
}

// Fond arrondi de la carte (tout ce qui suit est découpé dans ce cadre)
function paintBackground(ctx, data) {
  roundedRectPath(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 24);
  ctx.clip();
  ctx.fillStyle = data.color;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
}

function drawPhoto(ctx, data) {
  const x = 26, y = 129, width = 124, height = 165;

  ctx.save();
  roundedRectPath(ctx, x, y, width, height, 10);
  ctx.clip();

  if (uploadedPhoto) {
    // « cover » : l’image remplit le cadre en étant recadrée
    const scale = Math.max(width / uploadedPhoto.width, height / uploadedPhoto.height);
    const drawWidth = uploadedPhoto.width * scale;
    const drawHeight = uploadedPhoto.height * scale;
    ctx.drawImage(uploadedPhoto, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  } else {
    ctx.fillStyle = data.ink;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(x, y, width, height);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = '650 42px ' + getComputedStyle(document.body).fontFamily;
    ctx.fillText(data.initials, x + width / 2, y + height / 2 + 1);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = data.ink;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, x + 0.75, y + 0.75, width - 1.5, height - 1.5, 9.25);
  ctx.stroke();
  ctx.restore();
}

function drawFront(ctx, data) {
  const bodyFont = getComputedStyle(document.body).fontFamily;
  const left = 26;

  ctx.save();
  ctx.textBaseline = 'middle';
  paintBackground(ctx, data);

  // Motif en étoile
  if (data.showPattern) {
    ctx.strokeStyle = data.ink;
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1.2;
    starPath(ctx, 480, 240, 160); ctx.stroke();
    starPath(ctx, 480, 240, 115); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Emplacement du logo (pointillés + arche)
  ctx.strokeStyle = data.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  roundedRectPath(ctx, 26.75, 26.75, 42.5, 42.5, 10);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(26, 26);
  ctx.lineWidth = 1.8;
  ctx.stroke(new Path2D('M13 33V22a9 9 0 0 1 18 0v11M10 33h24'));
  ctx.restore();

  // Université et établissement
  ctx.fillStyle = data.ink;
  ctx.textAlign = 'left';
  ctx.font = '700 15px ' + bodyFont;
  ctx.fillText(fitText(ctx, data.university, 432), 82, 38);
  ctx.font = '400 11.5px ' + bodyFont;
  ctx.globalAlpha = 0.85;
  ctx.fillText(fitText(ctx, data.faculty, 432), 82, 58);

  // Filet et titre
  ctx.globalAlpha = 0.3;
  ctx.fillRect(left, 80, 488, 1);
  ctx.globalAlpha = 1;
  ctx.font = '700 9.5px ' + bodyFont;
  setLetterSpacing(ctx, 2.28);
  ctx.fillText('CARTE D’ÉTUDIANT', left, 97);
  setLetterSpacing(ctx, 0);

  // Photo
  drawPhoto(ctx, data);
  ctx.fillStyle = data.ink;
  ctx.textAlign = 'left';

  // Nom et diplôme (alignés en haut de la photo)
  ctx.font = '700 24px ' + bodyFont;
  const nameLines = wrapLines(ctx, data.fullName, 342, 2);
  const nameLineHeight = 24 * 1.15;
  let lineY = 129 + nameLineHeight / 2;
  nameLines.forEach((line) => {
    ctx.fillText(line, 172, lineY);
    lineY += nameLineHeight;
  });
  if (data.programLine) {
    ctx.font = '400 13.5px ' + bodyFont;
    ctx.globalAlpha = 0.9;
    ctx.fillText(fitText(ctx, data.programLine, 342), 172, 129 + nameLines.length * nameLineHeight + 4 + 9);
    ctx.globalAlpha = 1;
  }

  // Informations (grille de 2 colonnes alignée sur le bas de la photo)
  const items = [];
  if (data.showStudentId) items.push({ label: 'N° DE CARTE', value: data.studentId });
  items.push({ label: 'NIVEAU D’ÉTUDES', value: data.level });
  if (data.showAcademicYear) items.push({ label: 'ANNÉE UNIVERSITAIRE', value: data.year });

  const rows = Math.ceil(items.length / 2);
  const gridTop = 294 - (rows * 31 + (rows - 1) * 12);
  items.forEach((item, index) => {
    const itemX = 172 + (index % 2) * 176;
    const itemY = gridTop + Math.floor(index / 2) * (31 + 12);

    ctx.font = '600 8px ' + bodyFont;
    setLetterSpacing(ctx, 1.12);
    ctx.globalAlpha = 0.65;
    ctx.fillText(fitText(ctx, item.label, 166), itemX, itemY + 5);
    setLetterSpacing(ctx, 0);
    ctx.globalAlpha = 1;

    ctx.font = '600 13px ' + bodyFont;
    ctx.fillText(fitText(ctx, item.value, 166), itemX, itemY + 22);
  });

  // Bandeau du bas : ville et ornement
  ctx.globalAlpha = 0.12;
  ctx.fillRect(0, CARD_HEIGHT - 22, CARD_WIDTH, 22);
  ctx.globalAlpha = 1;
  ctx.font = '600 9.5px ' + bodyFont;
  setLetterSpacing(ctx, 0.76);
  ctx.fillText(fitText(ctx, data.cityLine || 'Ville', 400), left, CARD_HEIGHT - 11);
  setLetterSpacing(ctx, 0);
  ctx.globalAlpha = 0.8;
  const ornamentX = CARD_WIDTH - 26 - 6;
  const ornamentPoints = starPoints(ornamentX, CARD_HEIGHT - 11, 5.5);
  ctx.beginPath();
  ornamentPoints.forEach((point, index) => (index === 0 ? ctx.moveTo(point[0], point[1]) : ctx.lineTo(point[0], point[1])));
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBack(ctx, data) {
  const bodyFont = getComputedStyle(document.body).fontFamily;
  const left = 26;

  ctx.save();
  ctx.textBaseline = 'middle';
  paintBackground(ctx, data);

  ctx.fillStyle = data.ink;
  ctx.textAlign = 'left';

  // En-tête
  ctx.font = '700 12px ' + bodyFont;
  ctx.fillText(fitText(ctx, data.university, 488), left, 34);
  ctx.globalAlpha = 0.3;
  ctx.fillRect(left, 52, 488, 1);
  ctx.globalAlpha = 1;

  // Trois blocs d’information
  const blocks = [
    { label: 'ÉTABLISSEMENT', value: data.facultyCity, top: 66 },
    { label: 'ADRESSE E-MAIL', value: data.email, top: 110 },
    { label: 'ANNÉE UNIVERSITAIRE', value: data.year, top: 154 }
  ];
  blocks.forEach((block) => {
    ctx.font = '600 8px ' + bodyFont;
    setLetterSpacing(ctx, 1.12);
    ctx.globalAlpha = 0.65;
    ctx.fillText(block.label, left, block.top + 5);
    setLetterSpacing(ctx, 0);
    ctx.globalAlpha = 1;
    ctx.font = '600 12.5px ' + bodyFont;
    ctx.fillText(fitText(ctx, block.value, 350), left, block.top + 13 + 8.5);
  });

  // Note d’utilisation
  const note = 'Cette carte est strictement personnelle. Elle sert à identifier l’étudiant au sein de l’établissement et doit être présentée à toute demande. En cas de perte, prévenir la scolarité.';
  ctx.font = '400 9.5px ' + bodyFont;
  ctx.globalAlpha = 0.85;
  wrapLines(ctx, note, 340, 5).forEach((line, index) => {
    ctx.fillText(line, left, 200 + index * 13.5 + 6.75);
  });

  // Signature
  ctx.font = '600 8px ' + bodyFont;
  setLetterSpacing(ctx, 1.12);
  ctx.globalAlpha = 0.65;
  ctx.fillText('SIGNATURE DU TITULAIRE', left, 287);
  setLetterSpacing(ctx, 0);
  ctx.globalAlpha = 0.5;
  ctx.fillRect(left, 308, 190, 1);
  ctx.globalAlpha = 1;

  // Code QR d’exemple (fond blanc, modules noirs)
  ctx.fillStyle = '#FFFFFF';
  roundedRectPath(ctx, 402, 66, 112, 112, 8);
  ctx.fill();
  ctx.fillStyle = '#111111';
  const cells = makeQrCells(data.studentId + data.fullName);
  const cellSize = 100 / 21;
  cells.forEach((line, row) => {
    line.forEach((isDark, col) => {
      if (isDark) ctx.fillRect(408 + col * cellSize, 72 + row * cellSize, cellSize + 0.2, cellSize + 0.2);
    });
  });

  ctx.fillStyle = data.ink;
  ctx.textAlign = 'center';
  ctx.font = '400 8px ' + bodyFont;
  ctx.globalAlpha = 0.7;
  ctx.fillText('Code QR d’exemple', 458, 191.5);

  ctx.restore();
}

function downloadCard() {
  // On n’exporte pas une carte incomplète
  if (!validateForm()) {
    showToast('Complétez les champs signalés avant de télécharger.', 'error');
    return;
  }

  const data = getCardData();
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH * EXPORT_SCALE;
  canvas.height = Math.round(CARD_HEIGHT * EXPORT_SCALE);

  const ctx = canvas.getContext('2d');
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);

  // On exporte la face actuellement affichée
  if (currentSide === 'back') drawBack(ctx, data);
  else drawFront(ctx, data);

  // Transforme le canvas en PNG puis « clique » sur un lien de téléchargement temporaire
  const nameForFile = data.fullName.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // enlève les accents
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const sideName = currentSide === 'back' ? 'verso' : 'recto';

  const link = document.createElement('a');
  link.download = 'carte-etudiant-' + (nameForFile || 'etudiant') + '-' + sideName + '.png';
  link.href = canvas.toDataURL('image/png');
  link.click();

  showToast('Carte téléchargée (' + sideName + ').');
}


/* =========================================================
   9. THÈME CLAIR / SOMBRE
   ========================================================= */

function applyTheme(isDark) {
  document.body.classList.toggle('theme-dark', isDark);
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? 'Passer en mode clair' : 'Passer en mode sombre');
}


/* =========================================================
   10. ÉCOUTEURS D’ÉVÉNEMENTS
   addEventListener('événement', fonction) exécute la fonction
   à chaque fois que l’événement se produit sur l’élément.
   ========================================================= */

// INPUT : à chaque frappe, la carte se met à jour pendant la saisie
liveFields.forEach((field) => {
  field.addEventListener('input', () => {
    updateCard();

    // Si ce champ affiche une erreur, on le revérifie : l’erreur disparaît dès qu’elle est corrigée
    if (field.closest('.field').classList.contains('has-error')) {
      validateField(field.id);
    }
  });

  // CHANGE : quand l’utilisateur quitte le champ après l’avoir modifié
  field.addEventListener('change', () => {
    if (validationRules[field.id]) validateField(field.id);
  });
});

// CHANGE : le diplôme change, donc la liste des niveaux change aussi
degreeSelect.addEventListener('change', () => {
  populateLevels(degreeSelect.value, '');
  updateCard();
  playCardAnimation();
});

// CHANGE : une autre pastille de couleur est choisie
colorOptions.forEach((option) => {
  option.addEventListener('change', () => {
    // Chaque couleur propose un texte lisible : clair sur fond foncé, foncé sur l’ivoire.
    // dataset.ink lit l’attribut data-ink="..." du HTML.
    const suggestedInk = option.dataset.ink;
    document.getElementById('ink-' + suggestedInk).checked = true;

    updateCard();
    playCardAnimation();
  });
});

// CHANGE : texte clair / foncé
inkOptions.forEach((option) => {
  option.addEventListener('change', () => {
    updateCard();
    playCardAnimation();
  });
});

// CLICK : les trois interrupteurs d’affichage
[showIdToggle, showYearToggle, showPatternToggle].forEach((toggle) => {
  toggle.addEventListener('click', () => {
    updateCard();
    playCardAnimation();
  });
});

// CLICK : boutons Recto / Verso
sideButtons.forEach((button) => {
  button.addEventListener('click', () => {
    setCardSide(button.dataset.side);
  });
});

// CHANGE : choix d’un fichier photo
photoInput.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Fichier non valide : choisissez une image (JPG ou PNG).', 'error');
    photoInput.value = '';
    return;
  }

  const url = URL.createObjectURL(file);               // adresse temporaire vers le fichier
  const image = new Image();
  image.addEventListener('load', () => {
    removePhoto();                                     // libère l’ancienne photo
    photoUrl = url;
    uploadedPhoto = image;
    updateCard();
    playCardAnimation();
    showToast('Photo ajoutée.');
  });
  image.addEventListener('error', () => {
    URL.revokeObjectURL(url);
    showToast('Impossible de lire cette image.', 'error');
  });
  image.src = url;
});

// CLICK : retirer la photo
removePhotoBtn.addEventListener('click', () => {
  if (!photoUrl) return;
  removePhoto();
  updateCard();
  showToast('Photo retirée.');
});

// SUBMIT : on valide puis on confirme. event.preventDefault() empêche le rechargement de la page.
form.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!validateForm()) {
    showToast('Vérifiez les champs signalés.', 'error');
    return;
  }

  updateCard();
  playCardAnimation();
  showToast('Carte générée avec succès. Vous pouvez la télécharger au format PNG.');
});

// CLICK : télécharger
downloadBtn.addEventListener('click', downloadCard);

// CLICK : réinitialiser = retrouver le profil d’exemple
resetBtn.addEventListener('click', () => {
  form.reset();                                        // remet chaque champ à sa valeur d’origine (écrite dans le HTML)
  populateLevels(degreeSelect.value, levelSelect.dataset.default);
  removePhoto();
  clearAllErrors();
  setCardSide('front');
  updateCard();
  playCardAnimation();
  showToast('Profil d’exemple restauré.');
});

// CLICK : vider les champs de texte pour saisir ses propres informations
clearBtn.addEventListener('click', () => {
  const textFields = form.querySelectorAll('input[type="text"], input[type="email"]');
  textFields.forEach((field) => {
    field.value = '';
  });
  clearAllErrors();
  updateCard();
  playCardAnimation();
  document.getElementById('fullName').focus();
  showToast('Champs vidés. Saisissez vos informations.');
});

// CLICK : bouton du thème
themeToggle.addEventListener('click', () => {
  const willBeDark = !document.body.classList.contains('theme-dark');
  applyTheme(willBeDark);

  try {
    localStorage.setItem('carteEtudiantTheme', willBeDark ? 'dark' : 'light');
  } catch (error) {
    // Le stockage peut être bloqué ; le thème fonctionne quand même pour cette visite.
  }
});

// MOUSEOVER / MOUSEOUT : la carte se soulève légèrement quand le pointeur la survole
card.addEventListener('mouseover', () => {
  card.classList.add('is-lifted');
});
card.addEventListener('mouseout', () => {
  card.classList.remove('is-lifted');
});

// Quand l’animation est terminée, on retire la classe pour pouvoir la rejouer
card.addEventListener('animationend', () => {
  card.classList.remove('is-updating');
});


/* =========================================================
   11. DÉMARRAGE
   ========================================================= */

try {
  applyTheme(localStorage.getItem('carteEtudiantTheme') === 'dark');
} catch (error) {
  applyTheme(false);
}

// Dessine les étoiles du motif (SVG) : grande étoile, étoile intérieure, petit ornement
setStarPoints(document.getElementById('starOuter'), 480, 240, 160);
setStarPoints(document.getElementById('starInner'), 480, 240, 115);
setStarPoints(document.getElementById('starSmall'), 6, 6, 5.5);

populateLevels(degreeSelect.value, levelSelect.dataset.default);
setCardSide('front');
updateCard();                                          // affiche le profil d’exemple dans la carte
