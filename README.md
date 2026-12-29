<p align="center"><img src="assets/AppIcon.png" width="160" alt="Ícone do skip-kit"></p>

<h1 align="center">SkipKit</h1>

<p align="center">Poupa tempo no YouTube: passe o mouse na thumbnail e leia a conclusão do vídeo em uma linha, sem precisar abrir.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-blue" alt="Licença MIT"></a>
  <img src="https://img.shields.io/badge/Chrome-123%2B-black?logo=googlechrome&logoColor=white" alt="Chrome 123+">
</p>

> **Status:** MVP para uso pessoal. Depende de uma API interna do YouTube, que pode mudar a qualquer momento.

<p align="center"><img src="assets/screenshot-popup.png" width="320" alt="Menu do SkipKit, com o campo do prompt e os botões Restaurar padrão e Salvar"></p>

## Recursos

- **A conclusão, não uma resenha:** o resumo traz a resposta do vídeo, com os nomes e números que importam.
- **Prompt configurável** no ícone da extensão. A mudança vale na hora, sem recarregar o YouTube.
- **Sem chave de API e sem servidor:** usa o recurso "Perguntar" do próprio YouTube, com a sua conta já logada.
- **Memória:** os últimos 500 resumos ficam guardados no navegador e aparecem na hora.

## Instalação

Requer **Chrome 123+** e uma conta logada no YouTube.

1. Clone o repositório:

   ```sh
   git clone https://github.com/GuilhermeMendesRosa/skip-kit.git
   ```

2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `skip-kit`.
4. Recarregue as abas do YouTube.

Para atualizar, rode `git pull`, clique no botão de recarregar do SkipKit em `chrome://extensions` e recarregue o YouTube.

## Uso

1. Deixe o mouse parado numa thumbnail por 0,6 s. O balão mostra "Resumindo…" e, em cerca de 2 s, a conclusão.
2. Para mudar o que ele responde, clique no ícone do SkipKit, edite o **Prompt do resumo** e salve. **Restaurar padrão** volta ao original:

   > Resume esse vídeo em 1 linha com a conclusão, pra eu não precisar abrir: me dê direto a resposta, com os nomes e números que importam, em até 30 palavras.

## Limitações

- A API (`youtubei/v1/get_panel`) é interna e não documentada: pode mudar ou parar sem aviso.
- Cada resumo novo é uma pergunta feita pela sua conta, e o limite de uso não é conhecido.
- O YouTube recusa parte dos pedidos feitos em paralelo, então a extensão faz um por vez. Ele também pode recusar certos prompts.
- Shorts não são cobertos.

## Desenvolvimento

JavaScript puro, sem dependências nem build: edite, recarregue a extensão em `chrome://extensions` e recarregue o YouTube.

O `content.js` roda no mundo da página (`MAIN`), porque precisa da configuração do YouTube (`ytcfg`). Lá não existe `chrome.storage`, então o `bridge.js` lê o prompt salvo e o repassa por um atributo no `<html>`.

## Estrutura do repositório

```
.
├── README.md          # Visão geral do projeto (este arquivo)
├── LICENSE            # MIT
├── manifest.json      # Manifest V3
├── content.js         # Hover, chamada ao YouTube, cache e balão
├── bridge.js          # Leva o prompt salvo até o content.js
├── default-prompt.js  # Prompt padrão
├── popup.html         # Menu de configuração (com popup.css e popup.js)
├── icons/             # Ícones da extensão, com bordas arredondadas
└── assets/            # Ícone em alta (AppIcon.png) e captura de tela do README
```

## Licença

[MIT](LICENSE). YouTube é marca do Google; este projeto não tem vínculo com o Google.
