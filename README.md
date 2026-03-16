# PASCOM — Editor de Fotos

> Aplicativo web mobile-first para adicionar marcas d'água e filtros fotográficos a fotos de eventos de igrejas. Desenvolvido para a comunicação da PASCOM (Pastoral da Comunicação), mas utilizável por qualquer comunidade.

---

## Índice

1. [Visão Geral](#visão-geral)
2. [Funcionalidades](#funcionalidades)
3. [Tecnologias e Versões](#tecnologias-e-versões)
4. [Arquitetura do Projeto](#arquitetura-do-projeto)
5. [Estrutura de Arquivos](#estrutura-de-arquivos)
6. [Como Executar Localmente](#como-executar-localmente)
7. [Como Fazer o Deploy](#como-fazer-o-deploy)
8. [Detalhes de Implementação](#detalhes-de-implementação)
9. [Filtros Disponíveis](#filtros-disponíveis)
10. [Configurações de Marca D'Água](#configurações-de-marca-dágua)

---

## Visão Geral

O **PASCOM Editor de Fotos** é uma aplicação 100% client-side — nenhuma foto é enviada para um servidor. Todo o processamento acontece diretamente no navegador usando a **API Canvas do HTML5**. Isso garante privacidade total e funcionamento rápido mesmo em conexões lentas.

O fluxo de uso é guiado por um acordeão de 5 passos:

```
Suas Fotos → Filtro de Foto → Marca D'Água → Posição e Ajustes → Pré-visualização
```

Ao final, o usuário exporta as fotos (com filtro e/ou marca d'água gravados nos pixels) diretamente para o dispositivo.

---

## Funcionalidades

### Upload de Fotos
- Suporte a múltiplas fotos simultâneas via clique ou drag-and-drop
- Formatos aceitos: **JPEG, PNG, WebP**
- Grade de miniaturas com botão de remoção individual ou em lote
- Sem limite de quantidade de fotos por sessão

### Filtros Fotográficos
- 6 filtros implementados via manipulação de pixels no Canvas (sem biblioteca externa)
- Miniaturas ao vivo — cada filtro é renderizado sobre a primeira foto carregada
- Aplicação não-destrutiva: o arquivo original nunca é modificado

### Marca D'Água
- **3 logos predefinidas** da PASCOM (colorido, branco, preto) com um toque para aplicar
- Upload de logo personalizada (PNG, SVG, JPG)
- Completamente opcional — o download funciona sem marca d'água

### Ajustes Finos
- **Posição**: 4 cantos (Superior Esq., Superior Dir., Inferior Esq., Inferior Dir.)
- **Transparência**: 0% a 100%, slider com incremento de 5%
- **Tamanho**: 5% a 50% da largura da foto, slider com incremento de 1%

### Pré-visualização
- Canvas ao vivo mostrando o resultado final da primeira foto
- Renderizado na resolução original da imagem

### Exportação
- Download sequencial de todas as fotos processadas
- Arquivos nomeados com sufixo `_pascom` (ex.: `missa_pascom.jpg`)
- JPEGs exportados com qualidade 0.92 (92%)
- PNGs exportados sem perda de qualidade
- Overlay animado de progresso durante o processamento em lote

---

## Tecnologias e Versões

### Runtime e Tooling

| Ferramenta | Versão | Papel |
|---|---|---|
| **Node.js** | ≥ 20 (LTS) | Runtime de desenvolvimento |
| **pnpm** | ≥ 9 | Gerenciador de pacotes (workspace) |
| **TypeScript** | ~5.9.2 | Tipagem estática |
| **Vite** | ^7.3.0 | Bundler e servidor de desenvolvimento |

### Framework e UI

| Biblioteca | Versão | Papel |
|---|---|---|
| **React** | 19.1.0 | Framework UI |
| **React DOM** | 19.1.0 | Renderização para o navegador |
| **Tailwind CSS** | ^4.1.14 | Estilização utility-first |
| **@tailwindcss/vite** | ^4.1.14 | Plugin Vite para Tailwind v4 |
| **tw-animate-css** | ^1.4.0 | Animações CSS via Tailwind |

### Componentes e Animações

| Biblioteca | Versão | Papel |
|---|---|---|
| **framer-motion** | 12.35.1 | Animações declarativas (acordeão, overlay, grid) |
| **lucide-react** | 0.545.0 | Ícones SVG (UploadCloud, Download, Loader2, etc.) |
| **react-dropzone** | ^15.0.0 | Drag-and-drop e seleção de arquivos |
| **class-variance-authority** | ^0.7.1 | Variantes de classe para componentes |
| **clsx** | 2.1.1 | Merge condicional de classes CSS |
| **tailwind-merge** | 3.5.0 | Merge de classes Tailwind sem conflitos |

### Componentes Radix UI (headless)

Todos os primitivos acessíveis do Radix UI estão instalados (usados pela base de componentes shadcn/ui), incluindo:

| Pacote | Versão |
|---|---|
| @radix-ui/react-accordion | ^1.2.4 |
| @radix-ui/react-dialog | ^1.1.7 |
| @radix-ui/react-slider | ^1.2.4 |
| @radix-ui/react-select | ^2.1.7 |
| @radix-ui/react-toast | ^1.2.7 |
| @radix-ui/react-tooltip | ^1.2.0 |
| *(e outros 20+ primitivos)* | |

### Plugins Vite (Replit)

| Plugin | Versão | Papel |
|---|---|---|
| @replit/vite-plugin-runtime-error-modal | ^0.0.6 | Overlay de erros em desenvolvimento |
| @replit/vite-plugin-cartographer | ^0.5.0 | Navegação de arquivos no IDE (dev only) |
| @replit/vite-plugin-dev-banner | ^0.1.1 | Banner de informações no dev server |

### Outros

| Biblioteca | Versão | Papel |
|---|---|---|
| **@tanstack/react-query** | ^5.90.21 | (infraestrutura base — não usado diretamente neste app) |
| **wouter** | ^3.3.5 | Roteamento client-side leve |
| **zod** | ^3.25.76 | Validação de esquemas |
| **@vitejs/plugin-react** | ^5.0.4 | Suporte a JSX/React no Vite |

---

## Arquitetura do Projeto

Este projeto é um **monorepo pnpm** com a seguinte estrutura de alto nível:

```
workspace/                     ← raiz do monorepo
├── pnpm-workspace.yaml        ← define os pacotes do workspace
├── package.json               ← scripts globais e devDependencies compartilhadas
├── tsconfig.base.json         ← configuração TypeScript base compartilhada
│
├── artifacts/                 ← aplicações entregáveis
│   └── marca-dagua/           ← ← ← o app principal (este projeto)
│
├── lib/                       ← bibliotecas internas compartilhadas
│   └── api-client-react/      ← cliente de API gerado (infraestrutura base)
│
└── attached_assets/           ← assets estáticos do projeto
    ├── pascom_logo_colorido_*.png
    ├── pascom_logo_branco_*.png
    └── pascom_logo_preto_*.png
```

O catálogo de versões (`catalog:`) no `pnpm-workspace.yaml` garante que todas as dependências compartilhadas usem exatamente a mesma versão em todos os pacotes do workspace — evitando conflitos de versão.

---

## Estrutura de Arquivos

```
artifacts/marca-dagua/
│
├── index.html                 ← entrada HTML (viewport mobile, Google Fonts Inter)
├── package.json               ← dependências do app
├── vite.config.ts             ← configuração do bundler (alias, porta, base path)
├── tsconfig.json              ← referencia tsconfig.base.json
│
├── public/
│   ├── favicon.svg
│   └── opengraph.jpg
│
└── src/
    ├── main.tsx               ← ponto de entrada React (monta <App />)
    ├── App.tsx                ← providers globais + roteamento (wouter)
    ├── index.css              ← tokens CSS do Tailwind v4 (cores, radius, etc.)
    │
    ├── pages/
    │   ├── Home.tsx           ← ★ página principal — toda a UI do app
    │   └── not-found.tsx      ← página 404
    │
    ├── hooks/
    │   ├── use-watermark.ts   ← ★ lógica central: estado, filtros, canvas, download
    │   ├── use-mobile.tsx     ← hook de breakpoint mobile
    │   └── use-toast.ts       ← sistema de notificações toast
    │
    ├── lib/
    │   └── utils.ts           ← helpers: cn(), fileToImage()
    │
    └── components/
        └── ui/                ← 50+ componentes shadcn/ui prontos
            ├── button.tsx
            ├── slider.tsx
            ├── accordion.tsx
            └── ...
```

### Arquivos Mais Importantes

#### `src/hooks/use-watermark.ts`
O coração do app. Contém:
- Estado global de fotos e configurações (`useState`)
- Função `applyFilter()` — manipulação direta de pixels ImageData
- Função `drawWatermark()` — composição final no Canvas (foto + filtro + logo)
- Função `processAndDownloadAll()` — loop de exportação sequencial com delay entre downloads

#### `src/pages/Home.tsx`
Toda a interface do usuário:
- Componente `Step` — acordeão customizado com Framer Motion
- Componente `FilterThumb` — canvas de miniatura para preview dos filtros
- Integração com `react-dropzone` para upload de fotos e da marca d'água
- Presets de logos PASCOM importados via alias `@assets`

---

## Como Executar Localmente

### Pré-requisitos

```bash
node --version   # precisa ser >= 20
pnpm --version   # precisa ser >= 9
```

Se não tiver o pnpm:
```bash
npm install -g pnpm
```

### Passo a Passo

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/pascom-editor.git
cd pascom-editor

# 2. Instale todas as dependências do workspace
pnpm install

# 3. Configure as variáveis de ambiente necessárias
# O Vite exige PORT e BASE_PATH para iniciar
export PORT=5173
export BASE_PATH=/

# 4. Inicie o servidor de desenvolvimento
pnpm --filter @workspace/marca-dagua run dev
```

O app estará disponível em `http://localhost:5173`.

### Scripts Disponíveis

```bash
# Desenvolvimento (hot reload)
pnpm --filter @workspace/marca-dagua run dev

# Build de produção
pnpm --filter @workspace/marca-dagua run build

# Preview do build de produção
pnpm --filter @workspace/marca-dagua run serve

# Verificação de tipos TypeScript
pnpm --filter @workspace/marca-dagua run typecheck

# Typecheck de todo o workspace
pnpm run typecheck
```

### Build de Produção

O output do build vai para `artifacts/marca-dagua/dist/public/`. Para servir localmente:

```bash
export PORT=4173
export BASE_PATH=/
pnpm --filter @workspace/marca-dagua run build
pnpm --filter @workspace/marca-dagua run serve
```

---

## Como Fazer o Deploy

O app é 100% estático após o build — gera apenas HTML, CSS e JS. Pode ser deployado em qualquer CDN ou serviço de hospedagem estática.

### Replit (plataforma de desenvolvimento)

O projeto já está configurado para deploy na Replit. O botão **"Deploy"** no canto superior direito da interface publica o app automaticamente. A Replit injeta `PORT` e `BASE_PATH` automaticamente durante o build e a execução.

### Vercel

```bash
# Instale a CLI da Vercel
npm i -g vercel

# Build o projeto antes
export PORT=4173 BASE_PATH=/
pnpm --filter @workspace/marca-dagua run build

# Deploy da pasta de output
vercel artifacts/marca-dagua/dist/public
```

**vercel.json** (opcional, na raiz):
```json
{
  "buildCommand": "export PORT=4173 BASE_PATH=/ && pnpm --filter @workspace/marca-dagua run build",
  "outputDirectory": "artifacts/marca-dagua/dist/public",
  "framework": null
}
```

### Netlify

```toml
# netlify.toml
[build]
  command = "export PORT=4173 BASE_PATH=/ && pnpm --filter @workspace/marca-dagua run build"
  publish = "artifacts/marca-dagua/dist/public"

[build.environment]
  NODE_VERSION = "20"
  PNPM_VERSION = "9"
```

### GitHub Pages

```bash
# Defina BASE_PATH igual ao nome do seu repositório
export PORT=4173
export BASE_PATH=/pascom-editor/

pnpm --filter @workspace/marca-dagua run build

# Faça deploy da pasta dist/public para a branch gh-pages
npx gh-pages -d artifacts/marca-dagua/dist/public
```

> **Atenção:** O `BASE_PATH` deve corresponder ao caminho onde o app será servido. Se estiver na raiz do domínio, use `/`. Se estiver em um subdiretório, use `/nome-do-subdiretorio/`.

---

## Detalhes de Implementação

### Processamento 100% Client-Side

Nenhuma imagem é transmitida para servidor. O pipeline completo roda no navegador:

```
File (upload) → HTMLImageElement → Canvas 2D → ImageData (pixel manipulation) → Blob → Download
```

### Alias de Imports

O `vite.config.ts` define dois aliases:

```typescript
resolve: {
  alias: {
    "@":      "./src",                    // imports internos do app
    "@assets": "../../attached_assets",   // logos e assets estáticos
  }
}
```

### Variáveis de Ambiente Obrigatórias

| Variável | Exemplo | Descrição |
|---|---|---|
| `PORT` | `5173` | Porta do servidor Vite |
| `BASE_PATH` | `/` | Caminho base da aplicação (importante para subdiretórios) |

### Delay na Pré-visualização

O canvas de preview fica dentro do acordeão (AnimatePresence do Framer Motion). Quando o step "Pré-visualização" é aberto, o canvas ainda está sendo montado no DOM enquanto a animação ocorre. Para garantir que o canvas exista antes de tentar desenhar:

```typescript
useEffect(() => {
  if (openStep !== "preview") return;
  const timer = setTimeout(() => {
    if (canvasRef.current) {
      drawWatermark(canvasRef.current, photos[0], config.watermarkImage, config);
    }
  }, 280); // aguarda a animação de 280ms do acordeão
  return () => clearTimeout(timer);
}, [photos, config, drawWatermark, openStep]);
```

### Conversão de URL para File

Os logos predefinidos são importados como URLs pelo Vite. Para usá-los como `File` (necessário para o pipeline do Canvas), um helper converte o URL:

```typescript
async function urlToFile(url: string, filename: string): Promise<File> {
  const res = await fetch(url);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || "image/png" });
}
```

### Download Sequencial com Delay

Para evitar que o navegador bloqueie múltiplos downloads simultâneos, há um delay de 600ms entre cada arquivo:

```typescript
if (i < photos.length - 1) {
  await new Promise(resolve => setTimeout(resolve, 600));
}
```

---

## Filtros Disponíveis

Todos os filtros são aplicados via manipulação direta dos pixels `ImageData` do Canvas. Nenhuma biblioteca de processamento de imagem externa é usada.

| ID | Nome | Descrição | Algoritmo |
|---|---|---|---|
| `original` | Original | Sem alterações | Nenhum — retorna imediatamente |
| `dourado` | Dourado | Tom quente, luz de velas | `R × 1.15 + 20`, `G × 1.05 + 8`, `B × 0.82 − 10` |
| `suave` | Suave | Claro e luminoso, batizados | Desaturação parcial 25% + brilho +25 |
| `sepia` | Sépia | Clássico e atemporal | Matriz de sépia padrão ITU |
| `pb` | P&B | Preto e branco, momentos solenes | Luminosidade: `0.299R + 0.587G + 0.114B` |
| `fosco` | Fosco | Fosco elegante, estilo editorial | Levanta sombras: `R × 0.85 + 30`, tint frio |

Os mesmos algoritmos são executados tanto nas **miniaturas de seleção** (`FilterThumb`) quanto na **renderização final** para download, garantindo fidelidade entre preview e resultado.

---

## Configurações de Marca D'Água

### Valores Padrão

| Configuração | Padrão | Range |
|---|---|---|
| Transparência | 80% | 0% a 100% |
| Tamanho | 20% da largura | 5% a 50% |
| Posição | Inferior Direito | 4 cantos |
| Margem | 3% da largura | Fixo |

### Logos Predefinidas

| Logo | Arquivo | Fundo Recomendado |
|---|---|---|
| Colorido | `pascom_logo_colorido_*.png` | Fotos claras ou neutras |
| Branco | `pascom_logo_branco_*.png` | Fotos escuras ou coloridas |
| Preto | `pascom_logo_preto_*.png` | Fotos claras ou brancas |

### Formatos Aceitos para Logo Personalizada

- **PNG** — recomendado (suporta transparência)
- **SVG** — ideal para logos vetoriais
- **JPG / JPEG** — suportado (sem transparência)
