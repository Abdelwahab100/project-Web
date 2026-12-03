/* =========================================================
   STUDENT ID STUDIO — script.js
   Plain JavaScript, no libraries.

   How the file is organized:
   1. Select the DOM elements we need
   2. Read the form (getCardData)
   3. Update the card (updateCard)
   4. Validation
   5. Toast notifications
   6. Download the card as a PNG (canvas)
   7. Theme switch
   8. Event listeners (where everything is connected)
   9. Start the app
   ========================================================= */

'use strict';


/* =========================================================
   1. SELECT THE DOM ELEMENTS WE NEED
   ========================================================= */

// getElementById: find ONE element by its id
const form = document.getElementById('cardForm');
const card = document.getElementById('idCard');
const toastRegion = document.getElementById('toastRegion');
const showIdToggle = document.getElementById('showStudentId');
const showYearToggle = document.getElementById('showAcademicYear');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const sampleBtn = document.getElementById('sampleBtn');

// querySelector: find the FIRST element that matches a CSS selector
const themeToggle = document.querySelector('#themeToggle');

// querySelectorAll: find ALL elements that match (returns a list we can loop over)
const liveFields = document.querySelectorAll('[data-live]');            // inputs that update the card while typing
const colorOptions = document.querySelectorAll('input[name="cardColor"]'); // the color swatches
const inkOptions = document.querySelectorAll('input[name="inkColor"]');    // light / dark text

// Elements inside the card that show the user's data.
// Each row says: "put the value called `key` into the element with this id,
// and show `placeholder` when the value is empty".
const cardTextFields = [
  { key: 'fullName',   element: document.getElementById('cardName'),       placeholder: 'Your full name' },
  { key: 'university', element: document.getElementById('cardUniversity'), placeholder: 'Your university' },
  { key: 'department', element: document.getElementById('cardDepartment'), placeholder: 'Your department' },
  { key: 'studentId',  element: document.getElementById('cardId'),         placeholder: 'SID-0000' },
  { key: 'year',       element: document.getElementById('cardYear'),       placeholder: '—' },
  { key: 'email',      element: document.getElementById('cardEmail'),      placeholder: 'name@university.edu' }
];

const cardInitials = document.getElementById('cardInitials');
const cardNumber = document.getElementById('cardNumber');
const idField = document.getElementById('idField');
const yearField = document.getElementById('yearField');
const cardMeta = document.getElementById('cardMeta');

// Sample data used by the "Fill sample data" button
const sampleData = {
  fullName: 'Sara Benali',
  studentId: 'SID-2026-0142',
  academicYear: 'Year 3',
  university: 'Northbridge University',
  department: 'Computer Science',
  email: 'sara.benali@northbridge.edu'
};


/* =========================================================
   2. READ THE FORM
   One function collects every value, so the rest of the
   code never has to touch the inputs directly.
   ========================================================= */

function getInitials(fullName) {
  // "Sara Benali" -> ["Sara", "Benali"] -> "SB"
  const words = fullName.split(/\s+/).filter(Boolean);

  if (words.length === 0) return 'ID';                 // nothing typed yet
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function makeCardNumber(seedText) {
  // A decorative number built from the text, so the same person always gets the same number.
  if (!seedText) return '0000 0000 0000';

  let hash = 7;
  for (const character of seedText) {
    hash = (hash * 31 + character.charCodeAt(0)) % 1000000000000;
  }
  const digits = String(hash).padStart(12, '0');
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');       // add a space every 4 digits
}

function getCardData() {
  // .value gives what the user typed; .trim() removes spaces at the start and end
  const read = (id) => document.getElementById(id).value.trim();

  const fullName = read('fullName');
  const studentId = read('studentId');

  return {
    fullName: fullName,
    studentId: studentId,
    university: read('university'),
    department: read('department'),
    year: read('academicYear'),
    email: read('email'),
    initials: getInitials(fullName),
    cardNumber: makeCardNumber(studentId + fullName.toLowerCase()),
    // :checked finds the selected radio button in each group
    color: form.querySelector('input[name="cardColor"]:checked').value,
    ink: form.querySelector('input[name="inkColor"]:checked').value,
    showStudentId: showIdToggle.checked,
    showAcademicYear: showYearToggle.checked
  };
}


/* =========================================================
   3. UPDATE THE CARD
   ========================================================= */

function updateCard() {
  const data = getCardData();

  // --- Content: textContent changes the text inside an element ---
  cardTextFields.forEach((field) => {
    const value = data[field.key];
    field.element.textContent = value || field.placeholder;

    // classList.toggle(name, true/false) adds the class when true, removes it when false.
    // Placeholder text is shown slightly faded.
    field.element.classList.toggle('is-placeholder', value === '');
  });

  cardInitials.textContent = data.initials;
  cardNumber.textContent = data.cardNumber;

  // --- Style: element.style changes CSS directly from JavaScript ---
  card.style.backgroundColor = data.color;
  card.style.color = data.ink;
  card.style.setProperty('--card-bg', data.color);       // used by the logo's inner dot

  // --- Visibility: show/hide parts of the card with a CSS class ---
  idField.classList.toggle('is-hidden', !data.showStudentId);
  yearField.classList.toggle('is-hidden', !data.showAcademicYear);
  // If both fields are hidden, hide their whole row too
  cardMeta.classList.toggle('is-hidden', !data.showStudentId && !data.showAcademicYear);
}

function playCardAnimation() {
  // Remove the class, force the browser to notice (reading offsetWidth),
  // then add it again so the CSS animation can restart.
  card.classList.remove('is-updating');
  void card.offsetWidth;
  card.classList.add('is-updating');
}


/* =========================================================
   4. VALIDATION
   Each rule receives the trimmed value and returns an error
   message, or an empty string when the value is fine.
   ========================================================= */

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validationRules = {
  fullName:   (value) => (value ? '' : 'Enter your full name.'),
  studentId:  (value) => (value ? '' : 'Enter your student ID.'),
  university: (value) => (value ? '' : 'Enter your university or institution.'),
  email: (value) => {
    if (!value) return 'Enter your email address.';
    if (!emailPattern.test(value)) return 'Use a format like name@university.edu.';
    return '';
  }
};

function showError(input, message) {
  const wrapper = input.closest('.field');             // the <div class="field"> around the input
  wrapper.classList.add('has-error');                  // red border (CSS)
  input.setAttribute('aria-invalid', 'true');          // tells screen readers the value is wrong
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

  // Loop over every field that has a rule
  Object.keys(validationRules).forEach((fieldId) => {
    const isValid = validateField(fieldId);
    if (!isValid && !firstInvalidInput) {
      firstInvalidInput = document.getElementById(fieldId);
    }
  });

  if (firstInvalidInput) {
    firstInvalidInput.focus();                         // move the cursor to the first problem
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
   5. TOAST NOTIFICATIONS
   ========================================================= */

// Fixed icon markup written by us (no user text), so innerHTML is safe here.
const toastIcons = {
  success: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m8 12.5 2.8 2.8L16 9.5"></path></svg>',
  error: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7.5v5M12 16h.01"></path></svg>'
};

function showToast(message, type = 'success') {
  const toast = document.createElement('div');        // create a new element
  toast.className = 'toast toast-' + type;

  // innerHTML for our own icon, textContent for the message
  toast.innerHTML = toastIcons[type] + '<span></span>';
  toast.querySelector('span').textContent = message;

  toastRegion.appendChild(toast);                      // add it to the page

  // After 3 seconds: play the exit animation, then remove the element
  setTimeout(() => {
    toast.classList.add('is-leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, 3000);
}


/* =========================================================
   6. DOWNLOAD THE CARD AS A PNG
   We redraw the card on a <canvas> (a drawing surface built
   into the browser) and save it as an image. No library needed.
   ========================================================= */

const CARD_WIDTH = 540;                                // design units
const CARD_HEIGHT = 540 * 54 / 85.6;                   // keeps the real card proportions
const EXPORT_SCALE = 3;                                // 3x for a sharp image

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
  if ('letterSpacing' in ctx) ctx.letterSpacing = pixels + 'px';   // not supported in very old browsers
}

// Shorten text with "…" so it fits in maxWidth
function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxWidth) {
    text = text.slice(0, -1);
  }
  return text.trimEnd() + '…';
}

// Split text into at most maxLines lines that fit in maxWidth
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
    lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1] + '…', maxWidth);
  }
  return lines.map((line) => fitText(ctx, line, maxWidth));
}

function drawCard(ctx, data) {
  const pad = 30;
  const bodyFont = getComputedStyle(document.body).fontFamily;
  const monoFont = getComputedStyle(cardNumber).fontFamily;

  ctx.save();
  ctx.textBaseline = 'middle';

  // Background (clipped to rounded corners)
  roundedRectPath(ctx, 0, 0, CARD_WIDTH, CARD_HEIGHT, 24);
  ctx.clip();
  ctx.fillStyle = data.color;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Two soft circles
  ctx.fillStyle = data.ink;
  ctx.globalAlpha = 0.06;
  ctx.beginPath(); ctx.arc(480, 40, 130, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(40, CARD_HEIGHT, 90, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  // ----- Header: logo, university, label -----
  ctx.fillStyle = data.ink;
  ctx.globalAlpha = 0.16;
  roundedRectPath(ctx, pad, pad, 36, 36, 10);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.beginPath();                                      // diamond
  ctx.moveTo(48, 37); ctx.lineTo(59, 48); ctx.lineTo(48, 59); ctx.lineTo(37, 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = data.color;                           // center dot
  ctx.beginPath(); ctx.arc(48, 48, 4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = data.ink;
  ctx.textAlign = 'right';
  ctx.font = `600 8.5px ${bodyFont}`;
  setLetterSpacing(ctx, 1.53);
  ctx.globalAlpha = 0.75;
  const labelText = 'STUDENT ID CARD';
  ctx.fillText(labelText, CARD_WIDTH - pad, 48);
  const labelWidth = ctx.measureText(labelText).width;
  ctx.globalAlpha = 1;
  setLetterSpacing(ctx, 0);

  ctx.textAlign = 'left';
  ctx.font = `650 15px ${bodyFont}`;
  const nameMaxWidth = CARD_WIDTH - pad - labelWidth - 12 - 78;
  ctx.fillText(fitText(ctx, data.university, nameMaxWidth), 78, 48);

  // ----- Footer position depends on which fields are visible -----
  const showMeta = data.showStudentId || data.showAcademicYear;
  const footerHeight = (showMeta ? 32 + 12 : 0) + 16;
  const footerTop = CARD_HEIGHT - pad - footerHeight;

  // ----- Body: avatar + name + department -----
  const bodyCenter = (pad + 36 + footerTop) / 2;
  ctx.fillStyle = data.ink;
  ctx.globalAlpha = 0.16;
  roundedRectPath(ctx, pad, bodyCenter - 42, 84, 84, 20);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.font = `650 30px ${bodyFont}`;
  setLetterSpacing(ctx, 0.6);
  ctx.fillText(data.initials, pad + 42, bodyCenter + 1);
  setLetterSpacing(ctx, 0);

  ctx.textAlign = 'left';
  const textX = pad + 84 + 20;
  const textMaxWidth = CARD_WIDTH - pad - textX;
  const nameLineHeight = 27 * 1.15;
  const departmentHeight = data.department ? 4 + 14 * 1.3 : 0;

  ctx.font = `700 27px ${bodyFont}`;
  const nameLines = wrapLines(ctx, data.fullName, textMaxWidth, 2);
  const blockHeight = nameLines.length * nameLineHeight + departmentHeight;
  let lineY = bodyCenter - blockHeight / 2 + nameLineHeight / 2;

  nameLines.forEach((line) => {
    ctx.fillText(line, textX, lineY);
    lineY += nameLineHeight;
  });

  if (data.department) {
    ctx.font = `400 14px ${bodyFont}`;
    ctx.globalAlpha = 0.8;
    ctx.fillText(fitText(ctx, data.department, textMaxWidth), textX, lineY - nameLineHeight / 2 + 4 + 14 * 1.3 / 2);
    ctx.globalAlpha = 1;
  }

  // ----- Footer: ID + year -----
  if (showMeta) {
    const items = [];
    if (data.showStudentId) items.push({ label: 'STUDENT ID', value: data.studentId });
    if (data.showAcademicYear) items.push({ label: 'ACADEMIC YEAR', value: data.year || '—' });

    let x = pad;
    items.forEach((item) => {
      ctx.font = `600 8.5px ${bodyFont}`;
      setLetterSpacing(ctx, 1.2);
      ctx.globalAlpha = 0.65;
      ctx.fillText(item.label, x, footerTop + 5);
      const labelW = ctx.measureText(item.label).width;
      ctx.globalAlpha = 1;
      setLetterSpacing(ctx, 0);

      ctx.font = `600 15px ${bodyFont}`;
      ctx.fillText(item.value, x, footerTop + 14 + 4 + 9 - 4);
      const valueW = ctx.measureText(item.value).width;

      x += Math.max(labelW, valueW) + 28;
    });
  }

  // ----- Footer: email + card number -----
  const lineCenter = CARD_HEIGHT - pad - 8;
  ctx.textAlign = 'right';
  ctx.font = `400 12px ${monoFont}`;
  setLetterSpacing(ctx, 1.44);
  ctx.globalAlpha = 0.85;
  ctx.fillText(data.cardNumber, CARD_WIDTH - pad, lineCenter);
  const numberWidth = ctx.measureText(data.cardNumber).width;
  setLetterSpacing(ctx, 0);

  ctx.textAlign = 'left';
  ctx.font = `400 12px ${bodyFont}`;
  ctx.fillText(fitText(ctx, data.email, CARD_WIDTH - pad * 2 - numberWidth - 16), pad, lineCenter);

  ctx.restore();
}

function downloadCard() {
  // Don't export an incomplete card
  if (!validateForm()) {
    showToast('Complete the highlighted fields to download.', 'error');
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH * EXPORT_SCALE;
  canvas.height = Math.round(CARD_HEIGHT * EXPORT_SCALE);

  const ctx = canvas.getContext('2d');
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);
  drawCard(ctx, getCardData());

  // Turn the canvas into a PNG and click a temporary download link
  const nameForFile = getCardData().fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const link = document.createElement('a');
  link.download = 'student-id-' + (nameForFile || 'card') + '.png';
  link.href = canvas.toDataURL('image/png');
  link.click();

  showToast('Card downloaded as PNG.');
}


/* =========================================================
   7. THEME SWITCH (light / dark interface)
   ========================================================= */

function applyTheme(isDark) {
  document.body.classList.toggle('theme-dark', isDark);
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
}


/* =========================================================
   8. EVENT LISTENERS
   addEventListener('eventName', function) runs the function
   every time that event happens on the element.
   ========================================================= */

// INPUT: runs on every keystroke, so the card updates while typing
liveFields.forEach((field) => {
  field.addEventListener('input', () => {
    updateCard();

    // If this field currently shows an error, re-check it so the error disappears as soon as it's fixed
    if (field.closest('.field').classList.contains('has-error')) {
      validateField(field.id);
    }
  });

  // CHANGE: runs when the user leaves a field after editing it
  field.addEventListener('change', () => {
    if (validationRules[field.id]) validateField(field.id);
  });
});

// CHANGE: runs when a different color swatch is selected
colorOptions.forEach((option) => {
  option.addEventListener('change', () => {
    // Each swatch suggests readable text: light text on dark colors, dark text on the pale one.
    // dataset.ink reads the data-ink="..." attribute from the HTML.
    const suggestedInk = option.dataset.ink;
    document.getElementById('ink-' + suggestedInk).checked = true;

    updateCard();
    playCardAnimation();
  });
});

// CHANGE: runs when Light / Dark text is selected
inkOptions.forEach((option) => {
  option.addEventListener('change', () => {
    updateCard();
    playCardAnimation();
  });
});

// CLICK: the two visibility switches
[showIdToggle, showYearToggle].forEach((toggle) => {
  toggle.addEventListener('click', () => {
    updateCard();
    playCardAnimation();
  });
});

// SUBMIT: validate, then confirm. event.preventDefault() stops the page from reloading.
form.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!validateForm()) {
    showToast('Check the highlighted fields.', 'error');
    return;
  }

  updateCard();
  playCardAnimation();
  showToast('Card generated. Download it as a PNG when you are ready.');
});

// CLICK: download button
downloadBtn.addEventListener('click', downloadCard);

// CLICK: reset button
resetBtn.addEventListener('click', () => {
  form.reset();                                        // restores every field to its original value
  clearAllErrors();
  updateCard();
  playCardAnimation();
  showToast('Form reset.');
});

// CLICK: fill the form with example data (handy for demos)
sampleBtn.addEventListener('click', () => {
  Object.keys(sampleData).forEach((fieldId) => {
    document.getElementById(fieldId).value = sampleData[fieldId];
  });
  clearAllErrors();
  updateCard();
  playCardAnimation();
  showToast('Sample data loaded.');
});

// CLICK: theme button
themeToggle.addEventListener('click', () => {
  const willBeDark = !document.body.classList.contains('theme-dark');
  applyTheme(willBeDark);

  try {
    localStorage.setItem('studentIdStudioTheme', willBeDark ? 'dark' : 'light');
  } catch (error) {
    // Storage can be blocked in some browsers; the theme still works for this visit.
  }
});

// MOUSEOVER / MOUSEOUT: lift the card slightly while the pointer is over it
card.addEventListener('mouseover', () => {
  card.classList.add('is-lifted');
});
card.addEventListener('mouseout', () => {
  card.classList.remove('is-lifted');
});

// When the animation finishes, remove the class so it can run again next time
card.addEventListener('animationend', () => {
  card.classList.remove('is-updating');
});


/* =========================================================
   9. START THE APP
   ========================================================= */

try {
  applyTheme(localStorage.getItem('studentIdStudioTheme') === 'dark');
} catch (error) {
  applyTheme(false);
}

updateCard();                                          // draw the card once with placeholder text
