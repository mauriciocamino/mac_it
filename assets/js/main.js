/* =========================================================================
   Mac_IT Software Factory — Interacciones (JavaScript vanilla, sin dependencias)
   -------------------------------------------------------------------------
   1. Menú móvil
   2. Header al hacer scroll
   3. Entradas al hacer scroll (IntersectionObserver)
   4. Contadores animados de métricas
   5. Selector "¿Qué describe mejor a tu empresa?"
   6. Enlaces que preseleccionan el servicio en el formulario
   7. Formulario de contacto (Formspree o, si no hay endpoint, correo)
   8. Año actual en el footer
   ========================================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    initMenu();
    initHeader();
    initReveal();
    initCounters();
    initPicker();
    initServiceLinks();
    initForm();
    initYear();
  });

  /* 1. MENÚ MÓVIL ======================================================== */
  function initMenu() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('nav-principal');
    if (!toggle || !nav) return;
    var label = toggle.querySelector('.visually-hidden');
    var use = toggle.querySelector('use');

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      if (label) label.textContent = open ? 'Cerrar menú' : 'Abrir menú';
      if (use) use.setAttribute('href', open ? '#i-close' : '#i-menu');
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    // Cerrar al elegir un enlace o con Escape
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* 2. HEADER ============================================================ */
  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* 3. ENTRADAS AL HACER SCROLL ========================================= */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    // Escalonado: cada elemento dentro de la misma sección entra 80ms después del anterior
    var counters = new Map();
    items.forEach(function (el) {
      var parent = el.closest('section') || document.body;
      var i = counters.get(parent) || 0;
      el.style.setProperty('--delay', Math.min(i * 80, 480) + 'ms');
      counters.set(parent, i + 1);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* 4. CONTADORES ======================================================== */
  function initCounters() {
    var values = document.querySelectorAll('[data-count]');
    if (!values.length || reduceMotion || !('IntersectionObserver' in window)) return;

    function format(el, n) {
      return (el.dataset.prefix || '') + n + (el.dataset.suffix || '');
    }
    function run(el) {
      var target = parseInt(el.dataset.count, 10);
      var duration = 1600;
      var start = null;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = format(el, Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    // El valor final ya está en el HTML (accesible y sin JS); se reinicia a 0 solo
    // al empezar la animación. El ancho no cambia gracias a tabular-nums.
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.setAttribute('aria-label', el.textContent);
          el.textContent = format(el, 0);
          run(el);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.6 });
    values.forEach(function (el) { io.observe(el); });
  }

  /* 5. SELECTOR DE PERFIL =============================================== */
  function initPicker() {
    var picker = document.querySelector('.picker');
    if (!picker) return;
    picker.hidden = false;
    var buttons = Array.prototype.slice.call(picker.querySelectorAll('[role="radio"]'));
    var services = document.querySelectorAll('.service');

    function select(btn, focus) {
      buttons.forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (focus) btn.focus();
      var target = btn.dataset.target;
      services.forEach(function (s) {
        var match = s.dataset.service === target;
        s.classList.toggle('is-recommended', match);
        s.classList.toggle('is-dimmed', !match);
      });
      setFormService(target);
    }

    buttons.forEach(function (btn, i) {
      btn.tabIndex = i === 0 ? 0 : -1;
      btn.addEventListener('click', function () { select(btn, false); });
      // Navegación con flechas, como un grupo de radio nativo
      btn.addEventListener('keydown', function (e) {
        var dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        select(buttons[(i + dir + buttons.length) % buttons.length], true);
      });
    });
  }

  /* 6. PRESELECCIÓN DE SERVICIO ========================================= */
  function setFormService(value) {
    var select = document.getElementById('f-servicio');
    if (select && value && select.querySelector('option[value="' + value + '"]')) select.value = value;
  }
  function initServiceLinks() {
    document.querySelectorAll('a[data-servicio]').forEach(function (a) {
      a.addEventListener('click', function () { setFormService(a.dataset.servicio); });
    });
  }

  /* 7. FORMULARIO ======================================================== */
  function initForm() {
    var form = document.getElementById('form-contacto');
    if (!form) return;
    var status = form.querySelector('.form-status');
    var submit = form.querySelector('button[type="submit"]');
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = {
      nombre: function (v) { return v.trim().length >= 2; },
      email: function (v) { return emailRe.test(v.trim()); },
      mensaje: function (v) { return v.trim().length >= 5; }
    };

    function validateField(name) {
      var input = form.elements[name];
      var ok = rules[name](input.value);
      var err = document.getElementById('e-' + name);
      input.setAttribute('aria-invalid', String(!ok));
      if (err) err.hidden = ok;
      return ok;
    }

    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      input.addEventListener('blur', function () { if (input.value) validateField(name); });
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true') validateField(name);
      });
    });

    function setStatus(msg, type) {
      status.textContent = msg;
      status.className = 'form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      Object.keys(rules).forEach(function (name) {
        if (!validateField(name) && !firstInvalid) firstInvalid = form.elements[name];
      });
      if (firstInvalid) {
        setStatus('Revisa los campos marcados para continuar.', 'error');
        firstInvalid.focus();
        return;
      }
      if (form.elements._gotcha.value) return; // spam

      var data = {
        nombre: form.elements.nombre.value.trim(),
        email: form.elements.email.value.trim(),
        empresa: form.elements.empresa.value.trim(),
        servicio: form.elements.servicio.options[form.elements.servicio.selectedIndex].text,
        mensaje: form.elements.mensaje.value.trim()
      };
      var endpoint = form.dataset.endpoint;

      if (!endpoint) {
        // Sin servicio de formularios configurado: abre el correo con el mensaje redactado
        var subject = 'Consulta desde el sitio web: ' + data.servicio;
        var body = 'Nombre: ' + data.nombre + '\nEmail: ' + data.email + '\nEmpresa: ' + (data.empresa || '-') +
          '\nServicio de interés: ' + data.servicio + '\n\n' + data.mensaje;
        window.location.href = 'mailto:mauriciocamino@gmail.com?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        setStatus('Abrimos tu aplicación de correo con el mensaje listo para enviar. Si no se abrió, escríbenos a mauriciocamino@gmail.com.', 'success');
        return;
      }

      submit.disabled = true;
      setStatus('Enviando…');
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        form.reset();
        setStatus('¡Gracias! Recibimos tu mensaje y te responderemos en un día hábil.', 'success');
      }).catch(function () {
        setStatus('No pudimos enviar tu mensaje. Inténtalo de nuevo o escríbenos a mauriciocamino@gmail.com.', 'error');
      }).finally(function () {
        submit.disabled = false;
      });
    });
  }

  /* 8. AÑO ACTUAL ======================================================== */
  function initYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }
})();
