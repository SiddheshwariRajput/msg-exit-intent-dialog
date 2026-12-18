
(() => {
  "use strict";

  const dialog = document.querySelector("#offerDialog");
  const signupForm = document.querySelector("#signupForm");
  const emailInput = document.querySelector("#emailAddress");
  const couponArea = document.querySelector("#couponArea");
  const couponCode = document.querySelector("#couponCode");
  const copyButton = document.querySelector("#copyCoupon");
  const copyFeedback = document.querySelector("#copyFeedback");

  const SETTINGS = {
    delay: 30000,
    capDays: 7,
    coupon: "NORTHSTAR15",
    closedKey: "northstarOfferClosedAt",
    signedUpKey: "northstarOfferSignedUp",
    visitKey: "northstarOfferTriggeredThisVisit"
  };

  let timerId;
  let hasTriggered = false;

  function readDate(key) {
    const value = Number(localStorage.getItem(key));

    return Number.isFinite(value) && value > 0
      ? value
      : 0;
  }

  function isWithinFrequencyCap() {
    if (localStorage.getItem(SETTINGS.signedUpKey) === "yes") {
      return true;
    }

    const closedAt = readDate(SETTINGS.closedKey);
    const capMs = SETTINGS.capDays * 24 * 60 * 60 * 1000;

    return closedAt > 0 && Date.now() - closedAt < capMs;
  }

  function canShowOffer() {
    return !isWithinFrequencyCap() &&
      sessionStorage.getItem(SETTINGS.visitKey) !== "yes" &&
      !hasTriggered;
  }

  function showOffer() {
    if (!canShowOffer() || dialog.open) return;

    hasTriggered = true;

    sessionStorage.setItem(SETTINGS.visitKey, "yes");

    window.clearTimeout(timerId);

    dialog.showModal();

    window.requestAnimationFrame(() => {
      emailInput.focus();
    });
  }

  function closeOffer() {
    if (dialog.open) {
      dialog.close();
    }
  }

  function rememberDismissal() {
    if (localStorage.getItem(SETTINGS.signedUpKey) !== "yes") {
      localStorage.setItem(
        SETTINGS.closedKey,
        String(Date.now())
      );
    }
  }

  dialog.addEventListener("cancel", rememberDismissal);
  dialog.addEventListener("close", rememberDismissal);

  document.querySelector("#closeDialog")
    .addEventListener("click", closeOffer);

  document.querySelector("#noThanks")
    .addEventListener("click", closeOffer);

  // Desktop exit intent.
  document.addEventListener("mouseout", (event) => {
    if (
      event.clientY <= 0 &&
      !event.relatedTarget &&
      !event.toElement
    ) {
      showOffer();
    }
  });

  // Mobile scroll trigger.
  const isSmallScreen = window.matchMedia(
    "(max-width: 680px), (pointer: coarse)"
  ).matches;

  if (isSmallScreen) {
    window.addEventListener("scroll", () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;

      if (
        scrollable > 0 &&
        window.scrollY / scrollable >= 0.5
      ) {
        showOffer();
      }
    }, { passive: true });
  }

  // 30-second fallback.
  if (canShowOffer()) {
    timerId = window.setTimeout(showOffer, SETTINGS.delay);
  }

  // Email form and coupon reveal.
  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!signupForm.reportValidity()) return;

    localStorage.setItem(SETTINGS.signedUpKey, "yes");
    localStorage.removeItem(SETTINGS.closedKey);

    couponCode.textContent = SETTINGS.coupon;

    signupForm.hidden = true;

    document.querySelector(".offer-description").hidden = true;

    couponArea.hidden = false;

    document.querySelector("#noThanks").textContent = "Close";
  });

  // Coupon copy with a fallback for older browsers.
  async function copyCoupon() {
    const value = couponCode.textContent.trim();

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const temporaryInput = document.createElement("textarea");

        temporaryInput.value = value;
        temporaryInput.setAttribute("readonly", "");

        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";

        document.body.appendChild(temporaryInput);

        temporaryInput.select();

        const copied = document.execCommand("copy");

        temporaryInput.remove();

        if (!copied) {
          throw new Error("Copy unavailable");
        }
      }

      copyFeedback.textContent =
        "Copied! Your code is ready to use.";

      copyButton.innerHTML =
        '<i class="fa-solid fa-check"></i><span>Copied</span>';

    } catch (error) {
      copyFeedback.textContent =
        "Copy isn't available here — select the code to copy it.";
    }
  }

  copyButton.addEventListener("click", copyCoupon);

})();
