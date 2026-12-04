/* ==========================================================================
   Jeon and Friends — group portfolio behaviour
   Vanilla JavaScript, no dependencies.
   1. Utilities
   2. Header + mobile navigation
   3. Scroll reveal
   4. Gallery filtering
   5. Lightbox
   6. Contact form validation
   ========================================================================== */
(function () {
  "use strict";

  /* 1. Utilities ---------------------------------------------------------- */
  var CONTACT_EMAIL = "jeonandfriends@gmail.com"; // EDIT: keep in sync with the mailto links in the HTML
  var reduceMotion =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  // Footer year
  $$("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* 2. Header + mobile navigation ----------------------------------------- */
  var header = $("[data-header]");
  var nav = $("[data-nav]");
  var navToggle = $("[data-nav-toggle]");
  var navToggleLabel = $("[data-nav-toggle-label]");
  var navLinkSelector = ".nav__list a";

  if (header) {
    var syncHeader = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  function setNav(open, returnFocus) {
    if (!nav || !navToggle) return;
    nav.setAttribute("data-open", String(open));
    navToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
    if (navToggleLabel) navToggleLabel.textContent = open ? "Close" : "Menu";

    if (open) {
      var firstLink = $(navLinkSelector, nav);
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else if (returnFocus) {
      navToggle.focus({ preventScroll: true });
    }
  }

  if (nav && navToggle) {
    navToggle.addEventListener("click", function () {
      var isOpen = nav.getAttribute("data-open") === "true";
      setNav(!isOpen, isOpen);
    });

    // Any in-page link closes the panel
    $$(navLinkSelector, nav).forEach(function (link) {
      link.addEventListener("click", function () {
        if (nav.getAttribute("data-open") === "true") setNav(false, false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.getAttribute("data-open") === "true") {
        setNav(false, true);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && nav.getAttribute("data-open") === "true") {
        setNav(false, false);
      }
    });
  }

  /* 3. Scroll reveal ------------------------------------------------------ */
  // Sections use a load-time CSS entrance (.reveal); nothing to wire up here.

  /* 4. Gallery filtering -------------------------------------------------- */
  var gallery = $("[data-gallery]");
  var filterButtons = $$("[data-filter]");
  var galleryCount = $("[data-gallery-count]");
  var galleryEmpty = $("[data-gallery-empty]");
  var tiles = gallery ? $$(".tile[data-category]", gallery) : [];

  function visibleTiles() {
    return tiles.filter(function (tile) {
      return !tile.classList.contains("is-hidden");
    });
  }

  function applyFilter(value) {
    var shown = 0;

    tiles.forEach(function (tile) {
      var match = value === "all" || tile.getAttribute("data-category") === value;
      tile.classList.toggle("is-hidden", !match);
      if (match) shown += 1;
    });

    filterButtons.forEach(function (button) {
      if (button.hasAttribute("data-filter")) {
        button.setAttribute(
          "aria-pressed",
          String(button.getAttribute("data-filter") === value)
        );
      }
    });

    if (galleryCount) {
      galleryCount.setAttribute("aria-live", "polite");
      galleryCount.textContent = String(shown);
    }
    if (galleryEmpty) galleryEmpty.hidden = shown !== 0;
  }

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-filter");
      if (value) applyFilter(value);
    });
  });

  $$("[data-filter-reset]").forEach(function (button) {
    button.addEventListener("click", function () {
      applyFilter("all");
      var first = $('[data-filter="all"]');
      if (first) first.focus();
    });
  });

  /* 5. Lightbox ----------------------------------------------------------- */
  var lightbox = $("[data-lightbox]");

  if (lightbox && tiles.length) {
    var lightboxImg = $("[data-lightbox-img]", lightbox);
    var lightboxTitle = $("[data-lightbox-title]", lightbox);
    var lightboxMeta = $("[data-lightbox-meta]", lightbox);
    var lightboxCount = $("[data-lightbox-count]", lightbox);
    var closeButton = $("[data-lightbox-close]", lightbox);
    var prevButton = $("[data-lightbox-prev]", lightbox);
    var nextButton = $("[data-lightbox-next]", lightbox);
    var triggers = $$("[data-lightbox-open]", gallery);
    var currentIndex = 0;
    var lastTrigger = null;
    var focusableSelector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

    function currentSet() {
      return triggers.filter(function (trigger) {
        var tile = trigger.closest(".tile");
        return tile && !tile.classList.contains("is-hidden");
      });
    }

    function pad(number) {
      return number < 10 ? "0" + number : String(number);
    }

    function render() {
      var set = currentSet();
      var trigger = set[currentIndex];
      if (!trigger) return;

      var src = trigger.getAttribute("data-src");
      var title = trigger.getAttribute("data-title") || "";
      var meta = trigger.getAttribute("data-meta") || "";
      var alt = trigger.querySelector("img");

      lightboxImg.src = src;
      lightboxImg.alt = alt ? alt.getAttribute("alt") : title;
      lightboxTitle.textContent = title;
      lightboxMeta.textContent = meta;
      lightboxCount.textContent = pad(currentIndex + 1) + " / " + pad(set.length);
      prevButton.disabled = false;
      nextButton.disabled = false;
    }

    function openLightbox(trigger) {
      var set = currentSet();
      var index = set.indexOf(trigger);
      currentIndex = index > -1 ? index : 0;
      lastTrigger = trigger;
      render();
      lightbox.setAttribute("data-open", "true");
      document.body.classList.add("lightbox-open");
      closeButton.focus({ preventScroll: true });
    }

    function closeLightbox() {
      lightbox.setAttribute("data-open", "false");
      document.body.classList.remove("lightbox-open");
      lightboxImg.removeAttribute("src");
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
    }

    function step(direction) {
      var set = currentSet();
      if (!set.length) return;
      currentIndex = (currentIndex + direction + set.length) % set.length;
      render();
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openLightbox(trigger);
      });
    });

    closeButton.addEventListener("click", closeLightbox);
    prevButton.addEventListener("click", function () {
      step(-1);
    });
    nextButton.addEventListener("click", function () {
      step(1);
    });

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox || event.target.classList.contains("lightbox__stage")) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (lightbox.getAttribute("data-open") !== "true") return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      } else if (event.key === "Tab") {
        var focusable = $$(focusableSelector, lightbox).filter(function (el) {
          return !el.disabled && el.offsetParent !== null;
        });
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* 6. Contact form validation -------------------------------------------- */
  var form = $("[data-contact-form]");

  if (form) {
    var summary = $("[data-form-summary]", form);
    var summaryText = $("[data-form-summary-text]", form);
    var summaryList = $("[data-form-summary-list]", form);
    var successPanel = $("[data-form-success]");
    var successName = $("[data-success-name]", successPanel);
    var successMail = $("[data-success-mail]", successPanel);
    var resetButton = $("[data-success-reset]", successPanel);
    var messageField = $("#message", form);
    var messageCount = $("[data-message-count]");
    var touched = {};

    // EDIT: change these messages to match your voice
    var rules = {
      name: {
        test: function (value) {
          return value.trim().length >= 2;
        },
        message: "Please enter your name — at least 2 letters."
      },
      email: {
        test: function (value) {
          return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value.trim());
        },
        message: "That email does not look complete. Try name@example.com."
      },
      subject: {
        test: function (value) {
          return value.trim().length >= 3;
        },
        message: "Add a short subject so I know what this is about."
      },
      message: {
        test: function (value) {
          var length = value.trim().length;
          return length >= 20 && length <= 1200;
        },
        message: "Please write at least 20 characters (and no more than 1,200)."
      }
    };

    function fieldFor(name) {
      return $("#" + name, form);
    }

    function errorFor(name) {
      return $('[data-error-for="' + name + '"]', form);
    }

    function validateField(name) {
      var field = fieldFor(name);
      var error = errorFor(name);
      var rule = rules[name];
      if (!field || !rule) return true;

      var valid = rule.test(field.value);

      if (valid) {
        field.setAttribute("aria-invalid", "false");
        if (error) error.textContent = "";
      } else {
        field.setAttribute("aria-invalid", "true");
        if (error) error.textContent = rule.message;
      }
      return valid;
    }

    function validateAll() {
      var invalid = [];

      Object.keys(rules).forEach(function (name) {
        var valid = validateField(name);
        if (!valid) invalid.push(name);
      });

      if (summary && summaryList) {
        summaryList.innerHTML = "";
        if (invalid.length) {
          invalid.forEach(function (name) {
            var field = fieldFor(name);
            var item = document.createElement("li");
            var link = document.createElement("a");
            link.href = "#" + name;
            link.textContent = field ? field.getAttribute("placeholder") || name : name;
            link.addEventListener("click", function (event) {
              event.preventDefault();
              if (field) field.focus();
            });
            item.appendChild(link);
            summaryList.appendChild(item);
          });
          summaryText.textContent =
            "Please check " +
            invalid.length +
            (invalid.length === 1 ? " field" : " fields") +
            " before sending.";
          summary.hidden = false;
        } else {
          summary.hidden = true;
        }
      }

      return invalid;
    }

    function updateMessageCount() {
      if (!messageField || !messageCount) return;
      messageCount.textContent = String(messageField.value.length);
    }

    updateMessageCount();

    if (messageField) {
      messageField.addEventListener("input", function () {
        updateMessageCount();
        if (touched.message) validateField("message");
      });
      messageField.addEventListener("blur", function () {
        touched.message = true;
        validateField("message");
      });
    }

    ["name", "email", "subject"].forEach(function (name) {
      var field = fieldFor(name);
      if (!field) return;
      field.addEventListener("blur", function () {
        touched[name] = true;
        validateField(name);
      });
      field.addEventListener("input", function () {
        if (touched[name]) validateField(name);
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      Object.keys(rules).forEach(function (name) {
        touched[name] = true;
      });

      var invalid = validateAll();

      if (invalid.length) {
        var firstField = fieldFor(invalid[0]);
        if (summary) summary.focus();
        if (firstField) firstField.focus();
        return;
      }

      var name = fieldFor("name").value.trim();
      var email = fieldFor("email").value.trim();
      var subject = fieldFor("subject").value.trim();
      var message = fieldFor("message").value.trim();
      var body =
        message +
        "\n\n—\n" +
        name +
        "\n" +
        email;

      if (successMail) {
        successMail.href =
          "mailto:" +
          CONTACT_EMAIL +
          "?subject=" +
          encodeURIComponent(subject) +
          "&body=" +
          encodeURIComponent(body);
      }
      if (successName) successName.textContent = name.split(" ")[0];

      form.hidden = true;
      if (summary) summary.hidden = true;
      if (successPanel) {
        successPanel.hidden = false;
        successPanel.focus({ preventScroll: false });
        successPanel.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "center"
        });
      }
    });

    if (resetButton) {
      resetButton.addEventListener("click", function () {
        form.reset();
        touched = {};
        Object.keys(rules).forEach(function (name) {
          var field = fieldFor(name);
          var error = errorFor(name);
          if (field) field.setAttribute("aria-invalid", "false");
          if (error) error.textContent = "";
        });
        updateMessageCount();
        if (summary) summary.hidden = true;
        if (successPanel) successPanel.hidden = true;
        form.hidden = false;
        var first = fieldFor("name");
        if (first) first.focus();
      });
    }
  }
})();
