// O content.js roda no mundo da página e não enxerga chrome.storage; o prompt chega a ele por este atributo.
const publish = (prompt) => {
  document.documentElement.dataset.skipKitPrompt = prompt || DEFAULT_PROMPT;
};

chrome.storage.sync.get('prompt').then(({ prompt }) => publish(prompt));
chrome.storage.sync.onChanged.addListener(({ prompt }) => {
  if (prompt) publish(prompt.newValue);
});
