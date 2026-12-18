/**
 * Blood Donor Finder — Client-Side Enhancements & Validation
 * Compatible with Flask templates (base, index, register, login, request_blood, dashboard, admin)
 */

(function () {
  'use strict';

  const VALID_BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
  const VALID_URGENCIES = ['Normal', 'Urgent', 'Critical'];
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function countDigits(value) {
    return String(value || '').replace(/\D/g, '').length;
  }

  function isValidPhone(value) {
    const digits = countDigits(value);
    return digits >= 8 && digits <= 15;
  }

  function injectScopedStyles() {
    if (document.getElementById('bdf-dynamic-styles')) return;
    const style = document.createElement('style');
    style.id = 'bdf-dynamic-styles';
    style.textContent = `
      .bdf-mobile-toggle {
        display: none;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        border: 1px solid var(--border, #e5e7eb);
        border-radius: 8px;
        background: var(--surface, #ffffff);
        color: var(--text, #111827);
        cursor: pointer;
        flex-shrink: 0;
      }
      .bdf-mobile-toggle:hover {
        background: #f9fafb;
      }
      .bdf-mobile-drawer {
        display: none;
        background: var(--surface, #ffffff);
        border-bottom: 1px solid var(--border, #e5e7eb);
        padding: 0.75rem 1.25rem 1rem;
      }
      .bdf-mobile-drawer.open {
        display: block;
      }
      .bdf-mobile-drawer a {
        display: block;
        padding: 0.65rem 0.75rem;
        border-radius: 8px;
        text-decoration: none;
        color: var(--text, #111827);
        font-size: 0.95rem;
        font-weight: 500;
      }
      .bdf-mobile-drawer a:hover,
      .bdf-mobile-drawer a.active {
        background: var(--crimson-soft, #fef2f2);
        color: var(--crimson, #c81e1e);
      }
      .bdf-mobile-drawer .bdf-mobile-auth {
        margin-top: 0.65rem;
        padding-top: 0.65rem;
        border-top: 1px solid var(--border, #e5e7eb);
      }
      .bdf-mobile-drawer .bdf-mobile-auth a {
        text-align: center;
      }
      .bdf-pw-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .bdf-pw-wrap input {
        padding-right: 4.25rem;
      }
      .bdf-pw-toggle {
        position: absolute;
        right: 0.45rem;
        background: transparent;
        border: none;
        color: var(--muted, #6b7280);
        font-size: 0.78rem;
        font-weight: 600;
        padding: 0.35rem 0.5rem;
        cursor: pointer;
        border-radius: 6px;
      }
      .bdf-pw-toggle:hover {
        color: var(--crimson, #c81e1e);
        background: #f3f4f6;
      }
      .bdf-toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1rem;
      }
      .bdf-filter-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
      }
      .bdf-filter-btn {
        padding: 0.4rem 0.75rem;
        font-size: 0.8rem;
        font-weight: 600;
        border: 1px solid #d1d5db;
        border-radius: 8px;
        background: #ffffff;
        color: var(--text, #111827);
        cursor: pointer;
      }
      .bdf-filter-btn.active {
        background: var(--crimson, #c81e1e);
        border-color: var(--crimson, #c81e1e);
        color: #ffffff;
      }
      .bdf-flash-close {
        float: right;
        background: transparent;
        border: none;
        color: inherit;
        font-size: 1rem;
        line-height: 1;
        cursor: pointer;
        margin-left: 0.75rem;
      }
      @media (max-width: 768px) {
        .bdf-mobile-toggle {
          display: inline-flex;
        }
        .topbar-inner > div:last-of-type {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function showInlineError(container, message) {
    if (!container) return;
    container.textContent = message;
    container.style.display = 'block';
    container.setAttribute('role', 'alert');
    container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideInlineError(container) {
    if (!container) return;
    container.textContent = '';
    container.style.display = 'none';
  }

  function getOrCreateFormError(form, id) {
    let box = document.getElementById(id);
    if (box) return box;
    box = document.createElement('div');
    box.id = id;
    box.className = 'flash error';
    box.style.display = 'none';
    box.style.margin = '0 0 0.75rem 0';
    form.insertBefore(box, form.firstChild);
    return box;
  }

  // ---------------------------------------------------------------------------
  // 1 & 2. Navigation Active State + Mobile Navigation Menu
  // ---------------------------------------------------------------------------
  function initNavigation() {
    const topbar = document.querySelector('.topbar');
    const topbarInner = document.querySelector('.topbar-inner');
    const navLinks = document.querySelector('.nav-links');
    if (!topbar || !topbarInner || !navLinks) return;

    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const anchors = navLinks.querySelectorAll('a');
    anchors.forEach((link) => {
      try {
        const linkPath = new URL(link.href, window.location.origin).pathname.replace(/\/+$/, '') || '/';
        if (linkPath === currentPath) {
          link.classList.add('active');
        }
      } catch {
        // ignore invalid URL
      }
    });

    // Smooth scroll for local hash anchors
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // Mobile hamburger button & drawer
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'bdf-mobile-toggle';
    toggleBtn.setAttribute('aria-label', 'Toggle navigation menu');
    toggleBtn.setAttribute('aria-expanded', 'false');

    const svgNS = 'http://www.w3.org/2000/svg';
    const icon = document.createElementNS(svgNS, 'svg');
    icon.setAttribute('width', '20');
    icon.setAttribute('height', '20');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '2');
    icon.setAttribute('stroke-linecap', 'round');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M4 6h16M4 12h16M4 18h16');
    icon.appendChild(path);
    toggleBtn.appendChild(icon);

    const drawer = document.createElement('div');
    drawer.className = 'bdf-mobile-drawer';
    drawer.setAttribute('aria-label', 'Mobile navigation');

    anchors.forEach((link) => {
      const mobileLink = document.createElement('a');
      mobileLink.href = link.getAttribute('href') || '#';
      mobileLink.textContent = link.textContent || '';
      if (link.classList.contains('active')) {
        mobileLink.classList.add('active');
      }
      mobileLink.addEventListener('click', () => {
        closeDrawer();
      });
      drawer.appendChild(mobileLink);
    });

    const authAction = topbarInner.querySelector('div:last-child a');
    if (authAction) {
      const authWrap = document.createElement('div');
      authWrap.className = 'bdf-mobile-auth';
      const mobileAuth = document.createElement('a');
      mobileAuth.href = authAction.getAttribute('href') || '#';
      mobileAuth.textContent = authAction.textContent || '';
      mobileAuth.className = authAction.className || 'btn btn-primary';
      mobileAuth.style.display = 'block';
      mobileAuth.addEventListener('click', () => {
        closeDrawer();
      });
      authWrap.appendChild(mobileAuth);
      drawer.appendChild(authWrap);
    }

    topbarInner.appendChild(toggleBtn);
    topbar.appendChild(drawer);

    function closeDrawer() {
      drawer.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      path.setAttribute('d', 'M4 6h16M4 12h16M4 18h16');
    }

    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      path.setAttribute(
        'd',
        isOpen ? 'M6 6l12 12M6 18L18 6' : 'M4 6h16M4 12h16M4 18h16'
      );
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        closeDrawer();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        closeDrawer();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5 & 6. Password Visibility Toggle (Show / Hide Password)
  // ---------------------------------------------------------------------------
  function initPasswordToggles() {
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    passwordInputs.forEach((input) => {
      if (!input.parentNode || input.parentElement.classList.contains('bdf-pw-wrap')) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'bdf-pw-wrap';
      input.parentNode.insertBefore(wrapper, input);
      wrapper.appendChild(input);

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'bdf-pw-toggle';
      toggleBtn.textContent = 'Show';
      toggleBtn.setAttribute('aria-label', 'Show password');
      toggleBtn.setAttribute('aria-pressed', 'false');

      toggleBtn.addEventListener('click', () => {
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        toggleBtn.textContent = showing ? 'Show' : 'Hide';
        toggleBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
        toggleBtn.setAttribute('aria-pressed', showing ? 'false' : 'true');
        input.focus();
      });

      wrapper.appendChild(toggleBtn);
    });
  }

  // ---------------------------------------------------------------------------
  // 7. Confirmation Dialog & Flash Message Handling
  // ---------------------------------------------------------------------------
  let confirmModalBackdrop = null;
  let confirmPendingAction = null;

  function ensureConfirmModal() {
    if (confirmModalBackdrop) return confirmModalBackdrop;

    const backdrop = document.createElement('div');
    backdrop.id = 'bdf-confirm-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'bdf-confirm-title');

    const card = document.createElement('div');
    card.className = 'card';
    card.style.maxWidth = '420px';
    card.style.width = '100%';

    const title = document.createElement('h3');
    title.id = 'bdf-confirm-title';
    title.style.marginBottom = '0.5rem';
    title.textContent = 'Confirm Action';

    const msg = document.createElement('p');
    msg.id = 'bdf-confirm-message';
    msg.style.fontSize = '0.9rem';
    msg.style.color = 'var(--muted, #6b7280)';
    msg.style.marginBottom = '1.25rem';

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '0.5rem';
    actions.style.justifyContent = 'flex-end';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-outline';
    cancelBtn.textContent = 'Cancel';

    const proceedBtn = document.createElement('button');
    proceedBtn.type = 'button';
    proceedBtn.id = 'bdf-confirm-proceed';
    proceedBtn.className = 'btn btn-primary';
    proceedBtn.textContent = 'Confirm';

    function closeConfirm() {
      backdrop.classList.remove('open');
      confirmPendingAction = null;
    }

    cancelBtn.addEventListener('click', closeConfirm);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeConfirm();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop.classList.contains('open')) {
        closeConfirm();
      }
    });

    proceedBtn.addEventListener('click', () => {
      const action = confirmPendingAction;
      closeConfirm();
      if (typeof action === 'function') {
        action();
      }
    });

    actions.appendChild(cancelBtn);
    actions.appendChild(proceedBtn);
    card.appendChild(title);
    card.appendChild(msg);
    card.appendChild(actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    confirmModalBackdrop = backdrop;
    return backdrop;
  }

  function askConfirmation(titleText, messageText, confirmLabel, onConfirm) {
    const backdrop = ensureConfirmModal();
    const titleEl = document.getElementById('bdf-confirm-title');
    const msgEl = document.getElementById('bdf-confirm-message');
    const proceedBtn = document.getElementById('bdf-confirm-proceed');

    if (titleEl) titleEl.textContent = titleText;
    if (msgEl) msgEl.textContent = messageText;
    if (proceedBtn) proceedBtn.textContent = confirmLabel || 'Confirm';

    confirmPendingAction = onConfirm;
    backdrop.classList.add('open');
  }

  function initConfirmationsAndFlashes() {
    // Dismissible flash banners
    document.querySelectorAll('.flash').forEach((flashEl) => {
      if (flashEl.id === 'register-error') return;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'bdf-flash-close';
      closeBtn.setAttribute('aria-label', 'Dismiss message');
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', () => {
        flashEl.remove();
      });
      flashEl.appendChild(closeBtn);

      if (flashEl.classList.contains('success')) {
        window.setTimeout(() => {
          if (flashEl.parentNode) flashEl.remove();
        }, 6000);
      }
    });

    // Sign out confirmation
    document.querySelectorAll('a[href="/logout"]').forEach((logoutLink) => {
      logoutLink.addEventListener('click', (e) => {
        e.preventDefault();
        const targetHref = logoutLink.getAttribute('href');
        askConfirmation('Sign Out', 'Are you sure you want to sign out of your account?', 'Sign Out', () => {
          window.location.href = targetHref;
        });
      });
    });

    // Dashboard: toggle availability confirmation
    const toggleAvailForm = document.querySelector('form[action="/dashboard/toggle-availability"]');
    if (toggleAvailForm) {
      toggleAvailForm.addEventListener('submit', (e) => {
        if (toggleAvailForm.dataset.confirmed === 'true') return;
        e.preventDefault();
        const btn = toggleAvailForm.querySelector('button[type="submit"]');
        const isPausing = btn && btn.textContent.toLowerCase().includes('pause');
        askConfirmation(
          isPausing ? 'Pause Availability' : 'Mark Available',
          isPausing
            ? 'Your profile will be temporarily hidden from available donor searches. Continue?'
            : 'Your profile will appear in available donor searches for patients nearby. Continue?',
          isPausing ? 'Pause Availability' : 'Mark Available',
          () => {
            toggleAvailForm.dataset.confirmed = 'true';
            toggleAvailForm.submit();
          }
        );
      });
    }

    // Dashboard: relay accept/decline confirmation
    document.querySelectorAll('form[action^="/dashboard/relay/"]').forEach((relayForm) => {
      let clickedStatus = null;
      relayForm.querySelectorAll('button[name="status"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          clickedStatus = btn.value;
        });
      });

      relayForm.addEventListener('submit', (e) => {
        if (relayForm.dataset.confirmed === 'true') return;
        e.preventDefault();
        const statusChoice = clickedStatus || 'Accepted';
        askConfirmation(
          `${statusChoice === 'Accepted' ? 'Accept' : 'Decline'} Contact Request`,
          statusChoice === 'Accepted'
            ? 'Confirm that you want to accept this patient blood donation request?'
            : 'Confirm that you want to decline this contact request?',
          statusChoice === 'Accepted' ? 'Accept Request' : 'Decline Request',
          () => {
            const hiddenStatus = document.createElement('input');
            hiddenStatus.type = 'hidden';
            hiddenStatus.name = 'status';
            hiddenStatus.value = statusChoice;
            relayForm.appendChild(hiddenStatus);
            relayForm.dataset.confirmed = 'true';
            relayForm.submit();
          }
        );
      });
    });

    // Admin: verify / delete donor and request status confirmation
    document.querySelectorAll('form[action*="/admin/donor/"][action$="/delete"]').forEach((delForm) => {
      delForm.addEventListener('submit', (e) => {
        if (delForm.dataset.confirmed === 'true') return;
        e.preventDefault();
        askConfirmation(
          'Remove Donor Record',
          'This will permanently remove the donor account from the MySQL database. Continue?',
          'Remove Donor',
          () => {
            delForm.dataset.confirmed = 'true';
            delForm.submit();
          }
        );
      });
    });

    document.querySelectorAll('form[action*="/admin/donor/"][action$="/verify"]').forEach((verForm) => {
      verForm.addEventListener('submit', (e) => {
        if (verForm.dataset.confirmed === 'true') return;
        e.preventDefault();
        const btn = verForm.querySelector('button[type="submit"]');
        const actionLabel = btn ? btn.textContent.trim() : 'Update';
        askConfirmation(
          `${actionLabel} Donor`,
          `Are you sure you want to ${actionLabel.toLowerCase()} this donor profile?`,
          actionLabel,
          () => {
            verForm.dataset.confirmed = 'true';
            verForm.submit();
          }
        );
      });
    });

    document.querySelectorAll('form[action*="/admin/request/"][action$="/status"]').forEach((statusForm) => {
      statusForm.addEventListener('submit', (e) => {
        if (statusForm.dataset.confirmed === 'true') return;
        e.preventDefault();
        const select = statusForm.querySelector('select[name="status"]');
        const nextStatus = select ? select.value : 'updated';
        askConfirmation(
          'Update Request Status',
          `Change this blood request status to "${nextStatus}"?`,
          'Save Status',
          () => {
            statusForm.dataset.confirmed = 'true';
            statusForm.submit();
          }
        );
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Registration, Login, and Admin Login Form Validation
  // ---------------------------------------------------------------------------
  function initAuthValidation() {
    const regForm = document.getElementById('register-form');
    const regError = document.getElementById('register-error');

    if (regForm && regError) {
      regForm.addEventListener('submit', (e) => {
        hideInlineError(regError);

        const fullName = (document.getElementById('full_name')?.value || '').trim();
        const bloodGroup = document.getElementById('blood_group')?.value || '';
        const email = (document.getElementById('email')?.value || '').trim();
        const phone = (document.getElementById('phone')?.value || '').trim();
        const age = Number(document.getElementById('age')?.value || 0);
        const weight = Number(document.getElementById('weight_kg')?.value || 0);
        const lastDonation = (document.getElementById('last_donation_date')?.value || '').trim();
        const city = (document.getElementById('city')?.value || '').trim();
        const area = (document.getElementById('area')?.value || '').trim();
        const postalCode = (document.getElementById('postal_code')?.value || '').trim();
        const password = document.getElementById('password')?.value || '';

        let errorMsg = '';
        let focusEl = null;

        if (fullName.length < 2) {
          errorMsg = 'Full name must be at least 2 characters.';
          focusEl = document.getElementById('full_name');
        } else if (!VALID_BLOOD_GROUPS.includes(bloodGroup)) {
          errorMsg = 'Please select a valid blood group.';
          focusEl = document.getElementById('blood_group');
        } else if (!EMAIL_REGEX.test(email)) {
          errorMsg = 'Please enter a valid email address.';
          focusEl = document.getElementById('email');
        } else if (!isValidPhone(phone)) {
          errorMsg = 'Please enter a valid phone number (8 to 15 digits).';
          focusEl = document.getElementById('phone');
        } else if (!Number.isInteger(age) || age < 18 || age > 65) {
          errorMsg = 'Voluntary donors must be between 18 and 65 years old.';
          focusEl = document.getElementById('age');
        } else if (!Number.isFinite(weight) || weight < 50) {
          errorMsg = 'Donors must weigh at least 50 kg.';
          focusEl = document.getElementById('weight_kg');
        } else if (lastDonation) {
          const parsed = new Date(lastDonation + 'T00:00:00');
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          if (Number.isNaN(parsed.getTime()) || parsed > today) {
            errorMsg = 'Last donation date cannot be in the future.';
            focusEl = document.getElementById('last_donation_date');
          }
        }

        if (!errorMsg && city.length < 2) {
          errorMsg = 'Please enter your city (at least 2 characters).';
          focusEl = document.getElementById('city');
        } else if (!errorMsg && area.length < 2) {
          errorMsg = 'Please enter your area or neighborhood.';
          focusEl = document.getElementById('area');
        } else if (!errorMsg && postalCode.length < 3) {
          errorMsg = 'Please enter a valid postal code.';
          focusEl = document.getElementById('postal_code');
        } else if (!errorMsg && password.length < 8) {
          errorMsg = 'Password must be at least 8 characters long.';
          focusEl = document.getElementById('password');
        }

        if (errorMsg) {
          e.preventDefault();
          showInlineError(regError, errorMsg);
          if (focusEl) focusEl.focus();
        }
      });
    }

    const loginForm = document.querySelector('form[action="/login"]');
    if (loginForm) {
      const loginError = getOrCreateFormError(loginForm, 'login-error');
      loginForm.addEventListener('submit', (e) => {
        hideInlineError(loginError);
        const email = (document.getElementById('email')?.value || '').trim();
        const password = document.getElementById('password')?.value || '';

        if (!EMAIL_REGEX.test(email)) {
          e.preventDefault();
          showInlineError(loginError, 'Please enter a valid email address.');
          document.getElementById('email')?.focus();
          return;
        }
        if (password.length === 0) {
          e.preventDefault();
          showInlineError(loginError, 'Please enter your password.');
          document.getElementById('password')?.focus();
        }
      });
    }

    const adminLoginForm = document.querySelector('form[action="/admin/login"]');
    if (adminLoginForm) {
      const adminError = getOrCreateFormError(adminLoginForm, 'admin-login-error');
      adminLoginForm.addEventListener('submit', (e) => {
        hideInlineError(adminError);
        const passcode = document.getElementById('passcode')?.value || '';
        if (passcode.trim().length === 0) {
          e.preventDefault();
          showInlineError(adminError, 'Please enter the administrator passcode.');
          document.getElementById('passcode')?.focus();
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Blood Request Form & Contact Relay Modal Validation
  // ---------------------------------------------------------------------------
  function initRequestValidation() {
    const requestForm = document.querySelector('form[action="/request-blood"]');
    if (requestForm) {
      const reqError = getOrCreateFormError(requestForm, 'request-blood-error');
      requestForm.addEventListener('submit', (e) => {
        hideInlineError(reqError);

        const patientName = (document.getElementById('patient_name')?.value || '').trim();
        const bloodGroup = document.getElementById('blood_group')?.value || '';
        const units = Number(document.getElementById('units_needed')?.value || 0);
        const urgency = document.getElementById('urgency')?.value || '';
        const hospitalName = (document.getElementById('hospital_name')?.value || '').trim();
        const city = (document.getElementById('city')?.value || '').trim();
        const contactName = (document.getElementById('contact_name')?.value || '').trim();
        const contactPhone = (document.getElementById('contact_phone')?.value || '').trim();

        let errorMsg = '';
        let focusEl = null;

        if (patientName.length < 2) {
          errorMsg = 'Patient name must be at least 2 characters.';
          focusEl = document.getElementById('patient_name');
        } else if (!VALID_BLOOD_GROUPS.includes(bloodGroup)) {
          errorMsg = 'Please select a valid blood group.';
          focusEl = document.getElementById('blood_group');
        } else if (!Number.isInteger(units) || units < 1 || units > 20) {
          errorMsg = 'Units needed must be a whole number between 1 and 20.';
          focusEl = document.getElementById('units_needed');
        } else if (!VALID_URGENCIES.includes(urgency)) {
          errorMsg = 'Please select a valid urgency level.';
          focusEl = document.getElementById('urgency');
        } else if (hospitalName.length < 2) {
          errorMsg = 'Hospital name is required.';
          focusEl = document.getElementById('hospital_name');
        } else if (city.length < 2) {
          errorMsg = 'City name is required.';
          focusEl = document.getElementById('city');
        } else if (contactName.length < 2) {
          errorMsg = 'Coordinator name is required.';
          focusEl = document.getElementById('contact_name');
        } else if (!isValidPhone(contactPhone)) {
          errorMsg = 'Please enter a valid coordinator phone number (8 to 15 digits).';
          focusEl = document.getElementById('contact_phone');
        }

        if (errorMsg) {
          e.preventDefault();
          showInlineError(reqError, errorMsg);
          if (focusEl) focusEl.focus();
        }
      });
    }

    const relayModal = document.getElementById('relay-modal');
    const relayForm = document.getElementById('relay-form');
    if (relayModal && relayForm) {
      const relayError = getOrCreateFormError(relayForm, 'relay-form-error');

      relayModal.addEventListener('click', (e) => {
        if (e.target === relayModal) {
          closeRelayModal();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && relayModal.classList.contains('open')) {
          closeRelayModal();
        }
      });

      relayForm.addEventListener('submit', (e) => {
        hideInlineError(relayError);

        const requesterName = (document.getElementById('requester_name')?.value || '').trim();
        const requesterPhone = (document.getElementById('requester_phone')?.value || '').trim();
        const hospitalName = (document.getElementById('hospital_name')?.value || '').trim();
        const message = (document.getElementById('message')?.value || '').trim();

        let errorMsg = '';
        let focusEl = null;

        if (requesterName.length < 2) {
          errorMsg = 'Please enter your name (at least 2 characters).';
          focusEl = document.getElementById('requester_name');
        } else if (!isValidPhone(requesterPhone)) {
          errorMsg = 'Please provide a valid phone number (8 to 15 digits).';
          focusEl = document.getElementById('requester_phone');
        } else if (hospitalName.length < 2) {
          errorMsg = 'Please enter the hospital and location.';
          focusEl = document.getElementById('hospital_name');
        } else if (message.length < 5) {
          errorMsg = 'Please include a short message (at least 5 characters).';
          focusEl = document.getElementById('message');
        }

        if (errorMsg) {
          e.preventDefault();
          showInlineError(relayError, errorMsg);
          if (focusEl) focusEl.focus();
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 8. Live Blood Donor Search & Filtering (/api/donors on index.html)
  // ---------------------------------------------------------------------------
  function buildDonorCard(donor) {
    const article = document.createElement('article');
    article.className = 'card';
    article.style.display = 'flex';
    article.style.flexDirection = 'column';
    article.style.justifyContent = 'space-between';
    article.style.gap = '1rem';

    const topRow = document.createElement('div');
    topRow.style.display = 'flex';
    topRow.style.gap = '0.9rem';
    topRow.style.alignItems = 'flex-start';

    const bloodBox = document.createElement('div');
    bloodBox.className = 'blood-box';
    bloodBox.textContent = donor.blood_group || '';

    const infoWrap = document.createElement('div');
    const nameEl = document.createElement('h3');
    nameEl.style.fontSize = '1rem';
    nameEl.textContent = donor.display_name || 'Voluntary Donor';

    const locEl = document.createElement('p');
    locEl.style.fontSize = '0.82rem';
    locEl.style.color = 'var(--muted)';
    locEl.textContent = `${donor.city}, ${donor.area} · ${donor.postal_code_masked}`;

    const statusEl = document.createElement('p');
    statusEl.style.fontSize = '0.8rem';
    statusEl.style.marginTop = '0.35rem';
    statusEl.style.color = donor.is_available ? 'var(--green)' : 'var(--muted)';
    statusEl.textContent =
      (donor.is_available ? 'Available for donation' : 'Temporarily unavailable') +
      (donor.is_verified ? ' · Verified' : '');

    infoWrap.appendChild(nameEl);
    infoWrap.appendChild(locEl);
    infoWrap.appendChild(statusEl);
    topRow.appendChild(bloodBox);
    topRow.appendChild(infoWrap);

    const contactBtn = document.createElement('button');
    contactBtn.type = 'button';
    contactBtn.className = 'btn btn-primary';
    contactBtn.textContent = 'Request Contact';
    contactBtn.addEventListener('click', () => {
      openRelayModal(donor.id, donor.display_name, donor.blood_group);
    });

    article.appendChild(topRow);
    article.appendChild(contactBtn);
    return article;
  }

  function initDonorLiveSearch() {
    const searchSection = document.getElementById('donor-search');
    if (!searchSection) return;

    const searchForm = searchSection.querySelector('form[method="GET"]');
    const bloodSelect = document.getElementById('blood_group');
    const locationInput = document.getElementById('location');
    const availableSelect = document.getElementById('available_only');
    const grid = searchSection.querySelector('.grid-3');

    if (!searchForm || !bloodSelect || !locationInput || !availableSelect || !grid) return;

    const statusLine = document.createElement('p');
    statusLine.id = 'bdf-search-status';
    statusLine.style.fontSize = '0.85rem';
    statusLine.style.color = 'var(--muted)';
    statusLine.style.marginBottom = '0.9rem';
    searchSection.insertBefore(statusLine, grid);

    let debounceTimer = null;
    let activeController = null;

    async function runLiveSearch() {
      const params = new URLSearchParams({
        blood_group: bloodSelect.value || 'ALL',
        location: locationInput.value.trim(),
        available_only: availableSelect.value || '1',
      });

      if (activeController) {
        activeController.abort();
      }
      activeController = new AbortController();
      statusLine.textContent = 'Searching matching donors...';

      try {
        const res = await fetch(`/api/donors?${params.toString()}`, {
          signal: activeController.signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const donors = Array.isArray(data.donors) ? data.donors : [];

        grid.textContent = '';
        if (donors.length === 0) {
          const emptyCard = document.createElement('div');
          emptyCard.className = 'card';
          emptyCard.textContent = 'No matching donors found for the selected filters.';
          grid.appendChild(emptyCard);
          statusLine.textContent = '0 matching donors found.';
        } else {
          const fragment = document.createDocumentFragment();
          donors.forEach((donor) => fragment.appendChild(buildDonorCard(donor)));
          grid.appendChild(fragment);
          statusLine.textContent = `Showing ${donors.length} matching ${donors.length === 1 ? 'donor' : 'donors'}.`;
        }

        const nextUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.replaceState(null, '', nextUrl);
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        statusLine.textContent = 'Live filtering unavailable right now — submit the form to search.';
      }
    }

    bloodSelect.addEventListener('change', () => {
      void runLiveSearch();
    });

    availableSelect.addEventListener('change', () => {
      void runLiveSearch();
    });

    locationInput.addEventListener('input', () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        void runLiveSearch();
      }, 280);
    });

    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      void runLiveSearch();
    });
  }

  // ---------------------------------------------------------------------------
  // 9. Interactive Donor Dashboard & Admin Console Enhancements
  // ---------------------------------------------------------------------------
  function initDashboardEnhancements() {
    // Donor Dashboard: relay status filter pills
    const relayHeader = Array.from(document.querySelectorAll('h2')).find((h) =>
      h.textContent.includes('Incoming Contact Requests')
    );
    if (relayHeader && relayHeader.parentElement) {
      const containerCard = relayHeader.parentElement;
      const relayRows = Array.from(containerCard.children).filter(
        (el) => el.tagName === 'DIV' && el.querySelector('strong')
      );

      if (relayRows.length > 0) {
        const toolbar = document.createElement('div');
        toolbar.className = 'bdf-toolbar';
        const pillGroup = document.createElement('div');
        pillGroup.className = 'bdf-filter-pills';

        const countText = document.createElement('span');
        countText.style.fontSize = '0.8rem';
        countText.style.color = 'var(--muted)';

        const statuses = ['All', 'Pending', 'Accepted', 'Declined'];
        statuses.forEach((st) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `bdf-filter-btn${st === 'All' ? ' active' : ''}`;
          btn.textContent = st;
          btn.addEventListener('click', () => {
            pillGroup.querySelectorAll('.bdf-filter-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            let visible = 0;
            relayRows.forEach((row) => {
              const match = st === 'All' || row.textContent.includes(`Status: ${st}`);
              row.style.display = match ? 'block' : 'none';
              if (match) visible += 1;
            });
            countText.textContent = `${visible} of ${relayRows.length} shown`;
          });
          pillGroup.appendChild(btn);
        });

        countText.textContent = `${relayRows.length} total`;
        toolbar.appendChild(pillGroup);
        toolbar.appendChild(countText);
        containerCard.insertBefore(toolbar, relayHeader.nextSibling);
      }
    }

    // Admin Dashboard: live table search & request status filter
    const adminHeading = Array.from(document.querySelectorAll('h1')).find((h) =>
      h.textContent.includes('Admin Dashboard')
    );
    if (!adminHeading) return;

    const cards = document.querySelectorAll('.container .card');
    cards.forEach((card) => {
      const heading = card.querySelector('h2');
      const table = card.querySelector('table');
      if (!heading || !table) return;

      const rows = Array.from(table.querySelectorAll('tbody tr'));
      if (rows.length === 0) return;

      const toolbar = document.createElement('div');
      toolbar.className = 'bdf-toolbar';

      const searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.placeholder = heading.textContent.includes('Donors')
        ? 'Filter donors by name, blood group, city, or phone...'
        : 'Filter requests by patient, blood group, hospital, or urgency...';
      searchInput.style.maxWidth = '360px';

      const countSpan = document.createElement('span');
      countSpan.style.fontSize = '0.8rem';
      countSpan.style.color = 'var(--muted)';
      countSpan.textContent = `Showing ${rows.length} of ${rows.length}`;

      function applyTableFilter() {
        const q = searchInput.value.trim().toLowerCase();
        let shown = 0;
        rows.forEach((row) => {
          const selectVal = row.querySelector('select[name="status"]')?.value || '';
          const text = `${row.textContent} ${selectVal}`.toLowerCase();
          const match = !q || text.includes(q);
          row.style.display = match ? '' : 'none';
          if (match) shown += 1;
        });
        countSpan.textContent = `Showing ${shown} of ${rows.length}`;
      }

      searchInput.addEventListener('input', applyTableFilter);
      toolbar.appendChild(searchInput);
      toolbar.appendChild(countSpan);
      card.insertBefore(toolbar, table);
    });
  }

  // ---------------------------------------------------------------------------
  // Global Modal Helpers Expected by index.html Inline Handlers
  // ---------------------------------------------------------------------------
  window.openRelayModal = function openRelayModal(donorId, displayName, bloodGroup) {
    const modal = document.getElementById('relay-modal');
    const form = document.getElementById('relay-form');
    const title = document.getElementById('relay-title');
    if (!modal || !form || !title) return;

    const relayError = document.getElementById('relay-form-error');
    if (relayError) hideInlineError(relayError);

    form.action = `/relay/${encodeURIComponent(donorId)}`;
    title.textContent = `Contact ${displayName} (${bloodGroup})`;
    modal.classList.add('open');

    const firstInput = document.getElementById('requester_name');
    if (firstInput) firstInput.focus();
  };

  window.closeRelayModal = function closeRelayModal() {
    const modal = document.getElementById('relay-modal');
    if (modal) modal.classList.remove('open');
  };

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    try {
      injectScopedStyles();
      initNavigation();
      initPasswordToggles();
      initConfirmationsAndFlashes();
      initAuthValidation();
      initRequestValidation();
      initDonorLiveSearch();
      initDashboardEnhancements();
    } catch (err) {
      console.error('Blood Donor Finder UI initialization error:', err);
    }
  });
})();
