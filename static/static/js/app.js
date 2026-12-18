function openRelayModal(donorId, displayName, bloodGroup) {
  const modal = document.getElementById('relay-modal');
  const form = document.getElementById('relay-form');
  const title = document.getElementById('relay-title');
  if (!modal || !form || !title) return;
  form.action = `/relay/${donorId}`;
  title.textContent = `Contact ${displayName} (${bloodGroup})`;
  modal.classList.add('open');
}

function closeRelayModal() {
  const modal = document.getElementById('relay-modal');
  if (modal) modal.classList.remove('open');
}

document.addEventListener('DOMContentLoaded', () => {
  const regForm = document.getElementById('register-form');
  const regError = document.getElementById('register-error');
  if (regForm && regError) {
    regForm.addEventListener('submit', (e) => {
      regError.style.display = 'none';
      const age = Number(document.getElementById('age')?.value || 0);
      const weight = Number(document.getElementById('weight_kg')?.value || 0);
      const password = document.getElementById('password')?.value || '';
      let msg = '';
      if (age < 18 || age > 65) {
        msg = 'Voluntary donors must be between 18 and 65 years old.';
      } else if (weight < 50) {
        msg = 'Donors must weigh at least 50 kg.';
      } else if (password.length < 8) {
        msg = 'Password must be at least 8 characters long.';
      }
      if (msg) {
        e.preventDefault();
        regError.textContent = msg;
        regError.style.display = 'block';
      }
    });
  }
});
