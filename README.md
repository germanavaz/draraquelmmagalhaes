# Dra. Raquel Magalhães — Advogada Empresarial

Landing page em HTML, CSS e JavaScript puros (sem build, sem dependências).
Basta publicar a pasta como está em qualquer hospedagem estática (GitHub Pages, Netlify, Vercel, Hostinger…).

```
index.html
assets/
  css/main.css   estilos (tokens de cor, tipografia e motion no topo)
  js/main.js     navegação, revelação ao rolar, depoimentos, formulário
  img/           imagens otimizadas em WebP + favicons + imagem de compartilhamento
```

## Rodar localmente

```bash
python -m http.server 8000
```

Depois abra http://localhost:8000.

## Como editar

- **Depoimentos**: cada um é um `<figure class="quote">` dentro de `[data-quotes]` no `index.html`. Ao adicionar ou remover, atualize o total exibido (`04`) e os `aria-label` ("1 de 4"…).
- **Posts do Instagram**: troque as imagens `assets/img/post-N.webp` (proporção 4:5, ~560×700) e o link de cada `<li class="post">`. Reels levam a classe `post--reel`.
- **Formulário**: o envio usa o [Web3Forms](https://web3forms.com); a chave fica no campo `access_key` do formulário.

## Direção de motion

Animações seguem os princípios de design engineering de Emil Kowalski: só `transform`, `opacity` e `clip-path`;
curvas fortes de ease-out (nunca ease-in); entrada do hero coreografada uma única vez; revelações ao rolar que
disparam uma vez; hover apenas em dispositivos com mouse; e versão reduzida para `prefers-reduced-motion`.
