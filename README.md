<h1 align="center">SkipKit</h1>

<p align="center">Poupe tempo no YouTube: passe o mouse na thumbnail, leia o vídeo em uma linha e decida se vale assistir.</p>

> **Status:** protótipo para uso pessoal.

## Instalação

1. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
2. Clique em **Carregar sem compactação** e escolha esta pasta.
3. Recarregue o YouTube, com a sua conta logada.

Precisa do Chrome 111 ou mais novo.

## Como funciona

Com o mouse parado por 600 ms numa thumbnail, a extensão pede uma frase de resumo ao recurso "Perguntar" do próprio YouTube e mostra a resposta num balão. Os últimos 500 resumos ficam guardados no navegador.

Não há chave de API nem servidor próprio: a chamada vai só para o youtube.com, com a sessão já aberta.

## Limitações

- Usa uma API interna e não documentada do YouTube (`youtubei/v1/get_panel`), que pode mudar ou parar a qualquer momento.
- Cada resumo novo é uma pergunta feita pela sua conta. O limite de uso não é conhecido.
- Shorts não são cobertos.
