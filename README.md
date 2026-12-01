# Luis Souza - Portfólio

## Visão Geral
Portfólio one-page para Luis Souza, designer/developer web em Fortaleza. Projeto está pronto para deploy em Vercel.

## Estrutura do Projeto
```
/home/souza/Projects/luis-souza/
├── index.html          # Página principal
├── src/                # Código-fonte (TypeScript + Three.js)
│   ├── style.css       # Estilos e animações
│   ├── main.ts         # Lógica de navegação e animações
│   └── scene.ts        # Cena 3D do hero
├── public/             # Arquivos estáticos
│   ├── fonts/          # Fontes auto-hospedadas
│   ├── og.png          # Imagem social preview (1200×630)
│   ├── favicon.svg     # Monograma do logo
│   └── robots.txt      # Regras para crawlers
├── vercel.json         # Configuração de rotas e cache
└── README.md           # Este documento
```

## Scripts Locais
| Script | Descrição |
|--------|-----------|
| `npm run build` | Compila o projeto para produção (`dist/`) |
| `npm run dev` | Inicia servidor de desenvolvimento (http://127.0.0.1:4173) |
| `npm run preview` | Pré-visualiza o build localmente |

## Deploy para Vercel
1. Crie uma conta em [vercel.com](https://vercel.com)
2. Importe o repositório ou faça upload da pasta `dist/`
3. Configure:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Conecte seu domínio (se aplicável) ou use o subdomínio gerado

## Checklist para Luis
- [ ] Confirmar texto "a partir de R$ 350" (não "até R$ 500")
- [ ] Confirmar prazo "Em 1 dia" para landing pages (detalhar no FAQ)
- [ ] Confirmar forma de pagamento "50/50 Pix"
- [ ] Confirmar prazo de suporte "30 dias"
- [ ] Validar termos de serviço e política de privacidade

## Observações
- Não há conteúdo de e-mail, redes sociais ou domínio prévio. Não invente.
- O site não está comitado nem deployado ainda.
- 404 page pode ser adicionada em `public/404.html` se necessário.