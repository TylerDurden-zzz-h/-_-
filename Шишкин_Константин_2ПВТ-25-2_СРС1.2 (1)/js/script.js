/* ==========================================================
   СРС 1.2 — Обслуживание и настройка ПК
   Автор: Шишкин Константин, 2ПВТ-25-2
   Механики: 1 тёмная тема (localStorage) · 2 аккордеон · 3 табы
   4 модальное окно · 5 «Наверх» · 6 поиск по темам · 7 слайдер
   8 прогресс чтения и таймер · 9 валидация формы · 10 лайки/счётчик
   + калькуляторы и мини-тесты внутри тем
   ========================================================== */
'use strict';

// ---------- Вспомогательные функции ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (_) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* хранилище недоступно */ }
  },
};

// ---------- 1. Тема (светлая / тёмная) ----------
const initTheme = () => {
  const root = document.documentElement;
  const btn = $('#themeToggle');
  const icon = $('#themeIcon');
  const apply = (theme) => {
    root.setAttribute('data-theme', theme);
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  };
  apply(root.getAttribute('data-theme') || 'light');
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem('theme', next); } catch (_) { /* ignore */ }
  });
};

// ---------- Меню: гамбургер ----------
const initBurger = () => {
  const burger = $('#burger');
  const sidebar = $('#sidebar');
  const overlay = $('#overlay');
  const set = (open) => {
    sidebar.classList.toggle('is-open', open);
    overlay.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню тем' : 'Открыть меню тем');
  };
  burger.addEventListener('click', () => set(!sidebar.classList.contains('is-open')));
  overlay.addEventListener('click', () => set(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  // на мобильных меню закрывается после выбора темы
  $$('.nav__link').forEach((a) => a.addEventListener('click', () => set(false)));
};

// ---------- Плавная прокрутка и подсветка активного пункта ----------
const initNavScroll = () => {
  const links = $$('.nav__link');
  const byId = new Map(links.map((a) => [a.dataset.target, a]));
  links.forEach((a) => a.addEventListener('click', (e) => {
    const target = document.getElementById(a.dataset.target);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', `#${a.dataset.target}`);
  }));
  if (!('IntersectionObserver' in window)) return;
  let current = null;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      const link = byId.get(target.id);
      if (!link || link === current) return;
      current?.classList.remove('is-active');
      current?.removeAttribute('aria-current');
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'true');
      current = link;
      // показываем активный пункт в списке меню
      const sb = $('#sidebar');
      const top = link.offsetTop - sb.clientHeight / 2;
      if (sb.scrollHeight > sb.clientHeight) sb.scrollTo({ top, behavior: 'smooth' });
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
};

// ---------- 6. Поиск по темам ----------
const initSearch = () => {
  const input = $('#search');
  const empty = $('#searchEmpty');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    $$('.nav__item').forEach((li) => {
      const ok = !q || li.textContent.toLowerCase().includes(q) || li.querySelector('.nav__num').textContent === q;
      li.hidden = !ok;
      if (ok) shown += 1;
    });
    $$('.nav__group').forEach((g) => { g.hidden = !$$('.nav__item:not([hidden])', g).length; });
    empty.hidden = shown > 0;
  });
};

// ---------- 8. Прогресс чтения, таймер, кнопка «Наверх» ----------
const initScrollUi = () => {
  const bar = $('.read-progress__bar');
  const prog = $('#readProgress');
  const toTop = $('#toTop');
  const onScroll = () => {
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    const pct = Math.min(100, Math.round((scrollTop / Math.max(1, scrollHeight - clientHeight)) * 100));
    bar.style.width = `${pct}%`;
    prog.setAttribute('aria-valuenow', String(pct));
    toTop.hidden = scrollTop < 500;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  // 5. Наверх
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  $$('.to-top-link').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));
  // таймер времени на сайте
  const timer = $('#timer');
  const start = Date.now();
  const pad = (n) => String(n).padStart(2, '0');
  setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    timer.textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  }, 1000);
};

// ---------- Плавное появление секций ----------
const initReveal = () => {
  const items = $$('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('is-visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
  }, { threshold: 0.08 });
  items.forEach((el) => io.observe(el));
};

// ---------- 2. Аккордеон ----------
const initAccordion = () => {
  $$('.accordion__btn').forEach((btn) => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
  }));
};

// ---------- 3. Табы (со стрелками клавиатуры) ----------
const initTabs = () => {
  $$('[data-tabs]').forEach((box) => {
    const tabs = $$('[role="tab"]', box);
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') select(tabs[(i + 1) % tabs.length]);
        if (e.key === 'ArrowLeft') select(tabs[(i - 1 + tabs.length) % tabs.length]);
      });
    });
  });
};

// ---------- 4. Модальное окно ----------
const initModal = () => {
  const modal = $('#modal');
  const img = $('#modalImg');
  const close = $('#modalClose');
  let opener = null;
  const open = (btn) => {
    opener = btn;
    const { zoom, alt } = btn.dataset;
    img.src = zoom; img.alt = alt;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    close.focus();
  };
  const hide = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    opener?.focus();
  };
  $$('.zoom').forEach((btn) => btn.addEventListener('click', () => open(btn)));
  close.addEventListener('click', hide);
  modal.addEventListener('click', (e) => { if (e.target === modal) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) hide(); });
};

// ---------- 7. Слайдер ----------
const initCarousel = () => {
  $$('[data-carousel]').forEach((box) => {
    const slides = $$('.carousel__slide', box);
    const count = $('[data-count]', box);
    let i = 0;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.hidden = k !== i; });
      count.textContent = `${i + 1} / ${slides.length}`;
    };
    $('[data-prev]', box).addEventListener('click', () => show(i - 1));
    $('[data-next]', box).addEventListener('click', () => show(i + 1));
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
    });
  });
};

// ---------- Мини-тесты «Проверь себя» ----------
const initQuiz = () => {
  $$('.quiz').forEach((quiz) => {
    const ok = Number(quiz.dataset.ok);
    const res = $('.quiz__res', quiz);
    const opts = $$('.quiz__opt', quiz);
    opts.forEach((o) => o.addEventListener('click', () => {
      const right = Number(o.dataset.i) === ok;
      opts.forEach((x) => { x.disabled = true; });
      o.classList.add(right ? 'is-right' : 'is-wrong');
      opts[ok].classList.add('is-right');
      res.textContent = right ? '✅ Верно!' : '❌ Неверно. Правильный ответ подсвечен.';
    }));
  });
};

// ---------- 10. Лайки и счётчик посещений ----------
const initLikes = () => {
  const likes = store.get('likes', {});
  const mine = store.get('myLikes', {});
  const total = $('#likesTotal');
  const refreshTotal = () => { total.textContent = Object.values(likes).reduce((a, b) => a + b, 0); };
  $$('.like').forEach((btn) => {
    const id = btn.dataset.like;
    const count = $('.like__count', btn);
    const icon = $('.like__icon', btn);
    const paint = () => {
      count.textContent = likes[id] || 0;
      btn.setAttribute('aria-pressed', String(Boolean(mine[id])));
      icon.textContent = mine[id] ? '♥' : '♡';
    };
    paint();
    btn.addEventListener('click', () => {
      mine[id] = !mine[id];
      likes[id] = Math.max(0, (likes[id] || 0) + (mine[id] ? 1 : -1));
      store.set('likes', likes); store.set('myLikes', mine);
      paint(); refreshTotal();
    });
  });
  refreshTotal();
  // счётчик посещений
  const visits = (store.get('visits', 0) || 0) + 1;
  store.set('visits', visits);
  $('#visits').textContent = visits;
};

// ---------- Дата последнего обновления (JS Date) ----------
const initUpdated = () => {
  const d = new Date(document.lastModified);
  const date = Number.isNaN(d.getTime()) ? new Date() : d;
  $('#updated').textContent = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

// ---------- 9. Форма обратной связи ----------
const initForm = () => {
  const form = $('#feedbackForm');
  const ok = $('#formOk');
  const rules = {
    name: (v) => (!v ? 'Введите имя' : v.length < 2 ? 'Имя слишком короткое' : ''),
    email: (v) => (!v ? 'Введите email' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Неверный формат email (пример: name@mail.kz)' : ''),
    topic: (v) => (!v ? 'Выберите тему' : ''),
    msg: (v) => (!v ? 'Напишите сообщение' : v.length < 10 ? 'Минимум 10 символов' : ''),
  };
  const fields = { name: $('#f-name'), email: $('#f-email'), topic: $('#f-topic'), msg: $('#f-msg') };
  const check = (key) => {
    const err = rules[key](fields[key].value.trim());
    $(`#e-${key}`).textContent = err;
    fields[key].setAttribute('aria-invalid', String(Boolean(err)));
    return !err;
  };
  Object.keys(fields).forEach((k) => fields[k].addEventListener('input', () => { ok.hidden = true; if (fields[k].getAttribute('aria-invalid') === 'true') check(k); }));
  Object.keys(fields).forEach((k) => fields[k].addEventListener('blur', () => check(k)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const valid = Object.keys(fields).map(check).every(Boolean);
    ok.hidden = !valid;
    if (valid) {
      form.reset();
      Object.values(fields).forEach((f) => f.setAttribute('aria-invalid', 'false'));
    } else {
      Object.values(fields).find((f) => f.getAttribute('aria-invalid') === 'true')?.focus();
    }
  });
};

// ---------- Виджеты тем ----------
const setOut = (el, text, kind = '') => {
  el.textContent = text;
  el.className = `widget__out${kind ? ` widget__out--${kind}` : ''}`;
};

// Калькулятор блока питания (тема 8)
const initPsu = () => {
  const box = $('[data-psu]');
  if (!box) return;
  const boxes = $$('input[type="checkbox"]', box);
  const calc = () => {
    const sum = boxes.filter((c) => c.checked).reduce((a, c) => a + Number(c.dataset.w), 0);
    const rec = Math.ceil((sum * 1.3) / 50) * 50;
    $('[data-psu-sum]', box).textContent = sum;
    $('[data-psu-rec]', box).textContent = rec;
  };
  boxes.forEach((c) => c.addEventListener('change', calc));
  calc();
};

// Проверка температуры (тема 17)
const initTemp = () => {
  const box = $('[data-temp]');
  if (!box) return;
  const limits = { cpu: [70, 85], gpu: [75, 88], ssd: [60, 75] };
  const part = $('#temp-part'); const val = $('#temp-val'); const out = $('[data-temp-out]', box);
  const calc = () => {
    const t = Number(val.value);
    const [warm, hot] = limits[part.value];
    if (val.value === '' || Number.isNaN(t)) return setOut(out, 'Введите число.');
    if (t < warm) setOut(out, `${t} °C — норма. Охлаждение справляется.`, 'ok');
    else if (t < hot) setOut(out, `${t} °C — тепло. Проверьте пыль и обороты вентиляторов.`, 'warn');
    else setOut(out, `${t} °C — перегрев! Возможен троттлинг. Почистите ПК и замените термопасту.`, 'bad');
  };
  [part, val].forEach((el) => el.addEventListener('input', calc));
  calc();
};

// Проверка плана резервного копирования (тема 20)
const initBackup = () => {
  const box = $('[data-backup]');
  if (!box) return;
  const boxes = $$('input[type="checkbox"]', box); const out = $('[data-backup-out]', box);
  const calc = () => {
    const n = boxes.filter((c) => c.checked).length;
    const text = ['Данные не защищены!', 'Слабая защита — добавьте копию.', 'Неплохо, но можно лучше.', 'Почти идеально — проверьте восстановление.', 'Отлично! План соответствует 3-2-1.'][n];
    setOut(out, `${n} из ${boxes.length}: ${text}`, n === 4 ? 'ok' : n >= 2 ? 'warn' : 'bad');
  };
  boxes.forEach((c) => c.addEventListener('change', calc));
};

// Мастер установки (тема 23)
const initWizard = () => {
  const box = $('[data-wizard]');
  if (!box) return;
  const steps = $$('.wizard__step', box); const fill = $('.progress-bar__fill', box); const bar = $('.progress-bar', box);
  const prev = $('[data-wprev]', box); const next = $('[data-wnext]', box); const count = $('[data-wcount]', box);
  let i = 0;
  const show = (n) => {
    i = Math.min(steps.length - 1, Math.max(0, n));
    steps.forEach((s, k) => { s.hidden = k !== i; });
    fill.style.width = `${((i + 1) / steps.length) * 100}%`;
    bar.setAttribute('aria-valuenow', String(i + 1));
    count.textContent = `Шаг ${i + 1} из ${steps.length}`;
    prev.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? 'Готово ✔' : 'Далее';
  };
  prev.addEventListener('click', () => show(i - 1));
  next.addEventListener('click', () => show(i === steps.length - 1 ? 0 : i + 1));
  show(0);
};

// Надёжность пароля (тема 25)
const initPass = () => {
  const box = $('[data-pass]');
  if (!box) return;
  const input = $('#pass-in'); const fill = $('.meter__fill', box); const meter = $('.meter', box); const out = $('[data-pass-out]', box);
  const levels = [['Пароль пуст', ''], ['Очень слабый', 'bad'], ['Слабый', 'bad'], ['Средний', 'warn'], ['Хороший', 'ok'], ['Отличный', 'ok']];
  input.addEventListener('input', () => {
    const v = input.value;
    let score = 0;
    if (v.length >= 8) score += 1;
    if (v.length >= 12) score += 1;
    if (/[a-zа-я]/.test(v) && /[A-ZА-Я]/.test(v)) score += 1;
    if (/\d/.test(v)) score += 1;
    if (/[^\w\s]/.test(v)) score += 1;
    if (!v) score = 0; else score = Math.max(1, score);
    fill.style.width = `${(score / 5) * 100}%`;
    meter.setAttribute('aria-valuenow', String(Math.min(4, score)));
    const [label, kind] = levels[score];
    setOut(out, `${label}${v ? ` (${v.length} симв.)` : ''}`, kind);
  });
};

// Проверка IPv4 (тема 29)
const initIp = () => {
  const box = $('[data-ip]');
  if (!box) return;
  const input = $('#ip-in'); const out = $('[data-ip-out]', box);
  const calc = () => {
    const parts = input.value.trim().split('.');
    const valid = parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
    if (!valid) return setOut(out, 'Неверный адрес: нужно 4 числа от 0 до 255 через точку.', 'bad');
    const [a, b] = parts.map(Number);
    let kind = 'публичный';
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) kind = 'частный (локальная сеть)';
    else if (a === 127) kind = 'loopback (этот компьютер)';
    else if (a === 169 && b === 254) kind = 'APIPA (DHCP недоступен)';
    const cls = a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : 'D/E';
    setOut(out, `Адрес корректен. Тип: ${kind}. Класс: ${cls}.`, 'ok');
  };
  input.addEventListener('input', calc);
  calc();
};

// Клавиши BIOS (тема 30)
const initBios = () => {
  const box = $('[data-bios]');
  if (!box) return;
  const data = {
    asus: ['Del или F2', 'F8 (или Esc)'], msi: ['Del', 'F11'], gigabyte: ['Del', 'F12'],
    hp: ['Esc, затем F10', 'Esc, затем F9'], lenovo: ['F1 или F2 (кнопка Novo)', 'F12'],
    dell: ['F2', 'F12'], acer: ['F2 или Del', 'F12'],
  };
  const sel = $('#bios-v'); const out = $('[data-bios-out]', box);
  const calc = () => { const [bios, boot] = data[sel.value]; setOut(out, `Вход в BIOS/UEFI: ${bios}. Boot Menu: ${boot}.`, 'ok'); };
  sel.addEventListener('change', calc);
  calc();
};

// Калькулятор разделов (тема 31)
const initPart = () => {
  const box = $('[data-part]');
  if (!box) return;
  const total = $('#disk-total'); const c = $('#disk-c'); const out = $('[data-part-out]', box);
  const bc = $('.partbar__c', box); const bd = $('.partbar__d', box);
  const calc = () => {
    const t = Number(total.value); const cs = Number(c.value);
    if (!t || !cs || cs <= 0) return setOut(out, 'Введите размеры.', 'bad');
    if (cs > t) { bc.style.width = '100%'; bd.style.width = '0'; return setOut(out, 'Раздел C: больше диска!', 'bad'); }
    const d = t - cs;
    bc.style.width = `${(cs / t) * 100}%`; bd.style.width = `${(d / t) * 100}%`;
    setOut(out, `C: ${cs} ГБ (${Math.round((cs / t) * 100)}%), D: ${d} ГБ. ${cs < 80 ? 'Для Windows 11 лучше 80+ ГБ.' : 'Размер C: достаточный.'}`, cs < 80 ? 'warn' : 'ok');
  };
  [total, c].forEach((el) => el.addEventListener('input', calc));
  calc();
};

// Чек-лист ТО с сохранением (тема 35)
const initTodo = () => {
  const box = $('[data-todo]');
  if (!box) return;
  const boxes = $$('input[type="checkbox"]', box); const fill = $('.progress-bar__fill', box); const bar = $('.progress-bar', box); const out = $('[data-todo-out]', box);
  const saved = store.get('todo', {});
  const calc = () => {
    const n = boxes.filter((x) => x.checked).length;
    fill.style.width = `${(n / boxes.length) * 100}%`;
    bar.setAttribute('aria-valuenow', String(n));
    setOut(out, `Выполнено ${n} из ${boxes.length}${n === boxes.length ? ' — ТО завершено!' : ''}`, n === boxes.length ? 'ok' : '');
  };
  boxes.forEach((x) => {
    x.checked = Boolean(saved[x.dataset.save]);
    x.addEventListener('change', () => { saved[x.dataset.save] = x.checked; store.set('todo', saved); calc(); });
  });
  calc();
};

// Итоговый тест (тема 36)
const initFinal = () => {
  const form = $('[data-final]');
  if (!form) return;
  const out = $('[data-final-out]', form);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const sets = $$('.fq', form);
    let score = 0;
    sets.forEach((fs) => {
      const picked = fs.querySelector('input:checked');
      const right = picked && Number(picked.value) === Number(fs.dataset.ok);
      fs.classList.toggle('is-right', Boolean(right));
      fs.classList.toggle('is-wrong', !right);
      if (right) score += 1;
    });
    const pct = Math.round((score / sets.length) * 100);
    const mark = pct >= 90 ? 5 : pct >= 75 ? 4 : pct >= 60 ? 3 : 2;
    setOut(out, `Результат: ${score} из ${sets.length} (${pct}%). Оценка: ${mark}.`, pct >= 60 ? 'ok' : 'bad');
  });
  form.addEventListener('reset', () => {
    $$('.fq', form).forEach((fs) => fs.classList.remove('is-right', 'is-wrong'));
    setOut(out, '');
  });
};

// ---------- Запуск ----------
const init = () => {
  [initTheme, initBurger, initNavScroll, initSearch, initScrollUi, initReveal, initAccordion, initTabs, initModal,
    initCarousel, initQuiz, initLikes, initUpdated, initForm, initPsu, initTemp, initBackup, initWizard, initPass,
    initIp, initBios, initPart, initTodo, initFinal].forEach((fn) => fn());
};
init();
