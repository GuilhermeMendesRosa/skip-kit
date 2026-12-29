const field = document.querySelector('#prompt');
const status = document.querySelector('#status');

async function save(prompt) {
  try {
    // Só o prompt personalizado é guardado; vazio ou igual ao padrão volta a seguir o padrão.
    if (prompt && prompt !== DEFAULT_PROMPT) await chrome.storage.sync.set({ prompt });
    else await chrome.storage.sync.remove('prompt');
    field.value = prompt || DEFAULT_PROMPT;
    status.textContent = 'Salvo. Já vale para os próximos resumos.';
  } catch (e) {
    status.textContent = `Não foi possível salvar: ${e.message}`;
  }
}

chrome.storage.sync.get('prompt').then(({ prompt }) => {
  field.value = prompt || DEFAULT_PROMPT;
});
field.addEventListener('input', () => {
  status.textContent = '';
});
document.querySelector('form').addEventListener('submit', (event) => {
  event.preventDefault();
  save(field.value.trim());
});
document.querySelector('#reset').addEventListener('click', () => save(DEFAULT_PROMPT));
