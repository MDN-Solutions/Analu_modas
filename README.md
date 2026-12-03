# Analu Store — site

Vitrine online da Analu Store (@analustoreolinda), moda feminina em Casa Caiada, Olinda.
Feito pela MDN Solutions.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento
npm test          # testes (links de WhatsApp/Direct/Maps)
npm run build     # typecheck + build em dist/
```

Deploy: projeto Vite estático. Na Vercel, framework "Vite", build `npm run build`, saída `dist`.

## Onde editar os dados da loja

Tudo fica em **`src/config.ts`**. Só preencha com informação confirmada pela loja:

| Campo      | Hoje   | O que acontece quando preencher |
|------------|--------|---------------------------------|
| `whatsapp` | `null` | Todos os botões de contato e o "Consultar esta peça" passam a abrir o WhatsApp com a mensagem pronta. Hoje abrem o Direct do Instagram (a mensagem é copiada para colar). |
| `address`  | `null` | A seção "Visite a loja" mostra endereço, "Como chegar", "Abrir no Google Maps" e o mapa (carregado só após clique). Entra também nos dados estruturados. |
| `hours`    | `null` | Mostra o horário na seção "Visite a loja". |
| `siteUrl`  | `https://analu-store-chi.vercel.app` | Gera canonical, `og:url` e `og:image` com URL absoluta. Preencha quando o domínio existir. |

Peças e fotos: **`src/data/pieces.ts`**. Para nomear uma peça, preencha `name` (só com o nome que a loja usa).
Categorias são agrupamentos visuais; ajuste os `tags` se a loja classificar diferente.

## 3D, vídeo e fallbacks

- **Flor 3D no hero** (`src/three/flower.ts`): a flor do logo modelada em código, sem modelo baixado.
  Gira devagar, inclina com o mouse (só em desktop), para fora da tela e com a aba em segundo plano.
  Sem WebGL ou com economia de dados: flor em SVG. Com movimento reduzido: renderização 3D parada.
- **Vitrine 360** (`src/three/ring.ts`): fotos reais em painéis curvos. Arrastar gira, toque abre a peça,
  botões e miniaturas funcionam por teclado. O Three.js só é baixado quando a vitrine se aproxima.
  Sem WebGL, com movimento reduzido ou economia de dados: trilho de cartões com rolagem lateral.
- **Vídeos**: sem áudio, com poster, `preload="none"`, tocam só quando visíveis e têm botão de pausar.
  Com movimento reduzido ou economia de dados não tocam sozinhos (o botão continua disponível).

## Pendências com a loja

1. Número oficial de WhatsApp (se a loja vende por lá).
2. Endereço completo e horário de funcionamento.
3. Confirmar o uso das fotos e vídeos de campanha: parte do material parece ser de fornecedores/marcas.
   Screenshots de sites e perfis de terceiros **não** foram usados.
4. Nomes das peças (hoje só o "Vestido Virgínia" tem nome, tirado da legenda da própria loja).
5. Domínio próprio (se houver), para trocar o `siteUrl`.
