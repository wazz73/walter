// Corso di Inglese A1 — script del sito

const STORAGE_KEY = "corso-inglese-progressi";

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    return {};
  }
}

function saveProgress(key, correct, total) {
  try {
    const data = loadProgress();
    const prev = data[key];
    // conserva il risultato migliore
    if (!prev || correct >= prev.correct) {
      data[key] = { correct, total, date: new Date().toISOString().slice(0, 10) };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    /* memoria non disponibile: il corso funziona lo stesso */
  }
}

// Sintesi vocale in inglese (Web Speech API)
function speak(text) {
  if (!("speechSynthesis" in window)) {
    alert("Il tuo browser non supporta la sintesi vocale.");
    return;
  }
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = "en-GB";
  utt.rate = 0.85;
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang === "en-GB") || voices.find((v) => v.lang && v.lang.startsWith("en"));
  if (voice) utt.voice = voice;
  window.speechSynthesis.speak(utt);
}

// Accesso dimostrativo: gli account restano solo in questo browser
const USERS_KEY = "corso-inglese-utenti";
const SESSION_KEY = "corso-inglese-sessione";

function readJSON(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null || v === undefined ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

async function hashPassword(pw) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return btoa(unescape(encodeURIComponent(pw)));
}

document.addEventListener("DOMContentLoaded", () => {
  // Menu mobile
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-header nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  // Voce di menu della pagina corrente
  const current = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-list a").forEach((link) => {
    if (link.getAttribute("href").split("/").pop() === current) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  // Pulsanti audio
  if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  document.querySelectorAll("[data-say]").forEach((btn) => {
    btn.addEventListener("click", () => speak(btn.dataset.say));
  });

  // Quiz con correzione automatica
  document.querySelectorAll("form.quiz").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const sets = form.querySelectorAll("fieldset[data-answer]");
      let correct = 0;
      let firstWrongUnit = null;

      sets.forEach((fs) => {
        const answer = fs.dataset.answer;
        const chosen = fs.querySelector("input:checked");
        fs.classList.remove("ok", "ko");
        fs.querySelectorAll("label").forEach((l) => l.classList.remove("is-correct"));
        const right = fs.querySelector(`input[value="${answer}"]`);
        if (right) right.closest("label").classList.add("is-correct");
        if (chosen && chosen.value === answer) {
          correct++;
          fs.classList.add("ok");
        } else {
          fs.classList.add("ko");
          if (firstWrongUnit === null && fs.dataset.unit) firstWrongUnit = fs.dataset.unit;
        }
      });

      const total = sets.length;
      const result = form.querySelector(".quiz-result");
      let msg = `Risposte corrette: ${correct} su ${total}.`;

      if (form.dataset.pass) {
        const pass = Number(form.dataset.pass);
        msg += correct >= pass
          ? " Complimenti, hai superato il test finale A1!"
          : ` Per superare il test servono almeno ${pass} risposte corrette: ripassa le unità e riprova.`;
      } else if (form.dataset.suggest !== undefined) {
        if (firstWrongUnit === null) {
          msg += ' Ottimo! Conosci già gli argomenti del corso: prova il <a href="test-finale.html">test finale</a>.';
        } else {
          const n = String(firstWrongUnit).padStart(2, "0");
          msg += ` Ti consigliamo di partire dall'<a href="${form.dataset.suggest}unita-${n}.html">Unità ${n}</a>.`;
        }
      } else if (correct === total) {
        msg += " Perfetto!";
      } else {
        msg += " Le risposte giuste sono evidenziate in verde.";
      }

      if (result) {
        result.innerHTML = msg;
        result.className = "quiz-result " + (correct === total ? "good" : "partial");
      }
      if (form.dataset.key) saveProgress(form.dataset.key, correct, total);
    });
  });

  // Filtro di ricerca (glossario)
  document.querySelectorAll("input[data-filter]").forEach((input) => {
    const items = document.querySelectorAll(input.dataset.filter);
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      items.forEach((el) => {
        el.hidden = Boolean(q) && !el.textContent.toLowerCase().includes(q);
      });
    });
  });

  // Modulo contatti (nessun servizio di invio collegato)
  document.querySelectorAll("form[data-demo]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const note = form.querySelector(".form-note");
      if (note) note.textContent = "Grazie! Il modulo non è ancora collegato a un servizio di invio: il messaggio non è stato spedito.";
    });
  });

  // Accesso: pulsante nella testata
  const areaLink = document.querySelector('.header-inner a.btn-small[href$="area-studente.html"]');
  let loginBtn = null;
  let loginItem = null;
  function setHeaderLabel() {
    if (!loginBtn) return;
    const s = readJSON(SESSION_KEY, null);
    const label = s ? "Ciao, " + s.nome : "Accedi";
    loginBtn.textContent = label;
    if (loginItem) loginItem.textContent = label;
  }
  if (areaLink) {
    loginBtn = document.createElement("a");
    loginBtn.className = "btn btn-small btn-outline";
    loginBtn.href = areaLink.getAttribute("href").replace("area-studente.html", "accedi.html");
    areaLink.before(loginBtn);

    // Su telefono i due pulsanti finiscono dentro il menu
    const menu = document.getElementById("menu");
    if (menu) {
      [loginBtn, areaLink].forEach((btn) => {
        const li = document.createElement("li");
        li.className = "nav-extra";
        const a = document.createElement("a");
        a.href = btn.getAttribute("href");
        a.textContent = btn.textContent;
        li.appendChild(a);
        menu.appendChild(li);
        if (btn === loginBtn) loginItem = a;
      });
    }
    setHeaderLabel();
  }

  // Pagina di accesso
  const authBox = document.getElementById("auth");
  if (authBox) {
    const loginForm = document.getElementById("form-login");
    const regForm = document.getElementById("form-registrati");
    const tabsBar = document.getElementById("auth-tabs");
    const welcome = document.getElementById("benvenuto");
    const tabs = authBox.querySelectorAll("[data-tab]");

    function note(form, text, kind) {
      const el = form.querySelector(".form-note");
      el.textContent = text;
      el.className = "form-note" + (kind ? " " + kind : "");
    }
    function showTab(name) {
      tabs.forEach((t) => {
        const on = t.dataset.tab === name;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", String(on));
      });
      loginForm.hidden = name !== "login";
      regForm.hidden = name !== "registrati";
    }
    function refresh() {
      const s = readJSON(SESSION_KEY, null);
      welcome.hidden = !s;
      tabsBar.hidden = Boolean(s);
      if (s) {
        loginForm.hidden = true;
        regForm.hidden = true;
        document.getElementById("nome-utente").textContent = s.nome;
      } else {
        showTab(location.hash === "#registrati" ? "registrati" : "login");
      }
      setHeaderLabel();
    }

    tabs.forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));

    document.getElementById("password-dimenticata").addEventListener("click", () => {
      note(loginForm, "Funzione dimostrativa: nessuna email viene inviata. Puoi creare un nuovo account con un'altra email.", "");
    });

    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nome = regForm.nome.value.trim();
      const email = regForm.email.value.trim().toLowerCase();
      const pw = regForm.password.value;
      if (!nome || !email || !regForm.email.checkValidity()) return note(regForm, "Inserisci nome ed email validi.", "error");
      if (pw.length < 6) return note(regForm, "La password deve avere almeno 6 caratteri.", "error");
      if (pw !== regForm.password2.value) return note(regForm, "Le due password non coincidono.", "error");
      const users = readJSON(USERS_KEY, {});
      if (users[email]) return note(regForm, "Esiste già un account con questa email: prova ad accedere.", "error");
      users[email] = { nome, hash: await hashPassword(pw) };
      if (!writeJSON(USERS_KEY, users) || !writeJSON(SESSION_KEY, { nome, email })) {
        return note(regForm, "Il browser non permette di salvare l'account.", "error");
      }
      regForm.reset();
      refresh();
    });

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = loginForm.email.value.trim().toLowerCase();
      const users = readJSON(USERS_KEY, {});
      const user = users[email];
      if (!user || user.hash !== (await hashPassword(loginForm.password.value))) {
        return note(loginForm, "Email o password non corrette.", "error");
      }
      if (!writeJSON(SESSION_KEY, { nome: user.nome, email })) {
        return note(loginForm, "Il browser non permette di salvare l'accesso.", "error");
      }
      loginForm.reset();
      note(loginForm, "", "");
      refresh();
    });

    document.getElementById("esci").addEventListener("click", () => {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignora */ }
      refresh();
    });

    refresh();
  }

  // Area studente
  const table = document.getElementById("progressi");
  if (table) {
    const data = loadProgress();
    let done = 0;
    let units = 0;
    let nextUnit = null;
    table.querySelectorAll("tr[data-key]").forEach((row) => {
      const key = row.dataset.key;
      const rec = data[key];
      const cell = row.querySelector(".score");
      if (key !== "finale") units++;
      if (rec) {
        cell.textContent = `${rec.correct}/${rec.total} (${rec.date})`;
        if (key !== "finale") done++;
      } else if (key !== "finale" && nextUnit === null) {
        nextUnit = row.querySelector("a").getAttribute("href");
      }
    });
    const bar = document.getElementById("progresso-totale");
    const text = document.getElementById("progresso-testo");
    if (bar) bar.style.width = `${Math.round((done / units) * 100)}%`;
    if (text) text.textContent = done ? `Unità completate: ${done} su ${units}.` : "Nessuna unità completata.";
    const resume = document.getElementById("riprendi");
    if (resume && nextUnit) resume.setAttribute("href", nextUnit);
    if (resume && !nextUnit) {
      resume.setAttribute("href", "test-finale.html");
      resume.textContent = "Vai al test finale";
    }
    const reset = document.getElementById("azzera");
    if (reset) {
      reset.addEventListener("click", () => {
        if (confirm("Vuoi cancellare tutti i progressi salvati?")) {
          try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignora */ }
          location.reload();
        }
      });
    }
  }
});
