/* ==========================================================================
   Guia do Nome Limpo — Navegação acessível (estático, sem coleta de dados)
   ========================================================================== */
(function () {
  'use strict';

  function initNavigation() {
    var menuToggle = document.getElementById('menuToggle');
    var primaryNav = document.getElementById('primaryNav');

    if (menuToggle && primaryNav) {
      menuToggle.addEventListener('click', function () {
        var isOpen = primaryNav.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
      });

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && primaryNav.classList.contains('open')) {
          primaryNav.classList.remove('open');
          menuToggle.setAttribute('aria-expanded', 'false');
          menuToggle.setAttribute('aria-label', 'Abrir menu');
          menuToggle.focus();
        }
      });

      primaryNav.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          if (primaryNav.classList.contains('open')) {
            primaryNav.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
            menuToggle.setAttribute('aria-label', 'Abrir menu');
          }
        });
      });
    }

    var dropdownButtons = document.querySelectorAll('.has-dropdown > button.dropdown-toggle');
    dropdownButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parent = btn.parentElement;
        var isOpen = parent.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(isOpen));
      });
    });

    document.addEventListener('click', function (event) {
      document.querySelectorAll('.has-dropdown.open').forEach(function (item) {
        if (!item.contains(event.target)) {
          item.classList.remove('open');
          var btn = item.querySelector('button.dropdown-toggle');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initNavigation);
    } else {
      initNavigation();
    }
  }
})();
