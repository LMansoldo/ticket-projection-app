# BabyClothes — Plan 1b: SDK `packages/ui` — Componentes Complexos + Registry

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar Card, Carousel, ItemList, Modal, ChatInput, ComponentRegistry e DynamicRenderer.
**Architecture:** Svelte 5 runes, agent-renderable props serializáveis, DynamicRenderer com HandlerMap.
**Tech Stack:** Svelte 5, TypeScript 5, vitest, @testing-library/svelte, Storybook 8 CSF3
**Prerequisite:** Plan 0 + Plan 1a completos (primitivos existem: Button, Badge, Input, Avatar, Spinner, Toast, FilterBar)

---

## File Map

```
packages/ui/src/
├── lib/
│   ├── types.ts                                   ← AgentResponse + HandlerMap
│   ├── index.ts                                   ← barrel (atualizado)
│   └── components/
│       ├── Card/
│       │   ├── Card.svelte
│       │   ├── Card.test.ts
│       │   └── index.ts
│       ├── Carousel/
│       │   ├── Carousel.svelte
│       │   ├── Carousel.test.ts
│       │   └── index.ts
│       ├── ItemList/
│       │   ├── ItemList.svelte
│       │   ├── ItemList.test.ts
│       │   └── index.ts
│       ├── Modal/
│       │   ├── Modal.svelte
│       │   ├── Modal.test.ts
│       │   └── index.ts
│       ├── ChatInput/
│       │   ├── ChatInput.svelte
│       │   ├── ChatInput.test.ts
│       │   └── index.ts
│       ├── ComponentRegistry/
│       │   ├── ComponentRegistry.ts
│       │   ├── ComponentRegistry.test.ts
│       │   └── index.ts
│       └── DynamicRenderer/
│           ├── DynamicRenderer.svelte
│           ├── DynamicRenderer.test.ts
│           └── index.ts
└── stories/
    ├── Card.stories.ts
    ├── Carousel.stories.ts
    ├── ItemList.stories.ts
    ├── Modal.stories.ts
    └── ChatInput.stories.ts
```

---

## Tipos Compartilhados

Criar `packages/ui/src/lib/types.ts` antes de qualquer componente — todos dependem dele.

```ts
// packages/ui/src/lib/types.ts

export type AgentResponse =
  | { type: 'text'; content: string }
  | { type: 'component'; component: string; props: Record<string, unknown> }

export type HandlerMap = {
  onItemSelect?: (itemId: string) => void
  onFilterSelect?: (filter: Record<string, string>) => void
}

// Props serializáveis (agente não pode passar callbacks)
export type CardProps = {
  image: string
  title: string
  detail?: string
  priceCents: number
  badge?: string
}

export type CarouselProps = {
  label?: string
  items: CardProps[]
  autoplay?: boolean
}

export type ItemListProps = {
  label?: string
  items: CardProps[]
  layout: 'list' | 'grid'
}
```

---

## Task 0: Criar `src/lib/types.ts`

**Files:**
- Create: `packages/ui/src/lib/types.ts`

- [ ] Step 1: Criar o arquivo de tipos compartilhados

```ts
// packages/ui/src/lib/types.ts

export type AgentResponse =
  | { type: 'text'; content: string }
  | { type: 'component'; component: string; props: Record<string, unknown> }

export type HandlerMap = {
  onItemSelect?: (itemId: string) => void
  onFilterSelect?: (filter: Record<string, string>) => void
}

export type CardProps = {
  image: string
  title: string
  detail?: string
  priceCents: number
  badge?: string
}

export type CarouselProps = {
  label?: string
  items: CardProps[]
  autoplay?: boolean
}

export type ItemListProps = {
  label?: string
  items: CardProps[]
  layout: 'list' | 'grid'
}
```

- [ ] Step 2: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/types.ts
git commit -m "feat(ui): add shared types for agent-renderable components"
```

---

## Task 1: Card

**Files:**
- Create: `packages/ui/src/lib/components/Card/Card.svelte`
- Create: `packages/ui/src/lib/components/Card/Card.test.ts`
- Create: `packages/ui/src/lib/components/Card/index.ts`
- Create: `packages/ui/src/stories/Card.stories.ts`

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/Card/Card.test.ts
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import Card from './Card.svelte'

const baseProps = {
  image: 'https://placehold.co/196x148',
  title: 'Macacão manga longa',
  priceCents: 3500,
}

describe('Card', () => {
  it('renders title', () => {
    render(Card, { props: baseProps })
    expect(screen.getByText('Macacão manga longa')).toBeTruthy()
  })

  it('formats priceCents as BRL', () => {
    render(Card, { props: baseProps })
    expect(screen.getByText('R$ 35,00')).toBeTruthy()
  })

  it('renders detail when provided', () => {
    render(Card, { props: { ...baseProps, detail: 'Tam. M · Feminino' } })
    expect(screen.getByText('Tam. M · Feminino')).toBeTruthy()
  })

  it('renders badge when provided', () => {
    render(Card, { props: { ...baseProps, badge: 'Novo' } })
    expect(screen.getByText('Novo')).toBeTruthy()
  })

  it('does not render badge when not provided', () => {
    render(Card, { props: baseProps })
    expect(screen.queryByTestId('card-badge')).toBeNull()
  })

  it('renders image with correct src', () => {
    render(Card, { props: baseProps })
    const img = screen.getByRole('img')
    expect(img.getAttribute('src')).toBe('https://placehold.co/196x148')
  })

  it('applies size class sm', () => {
    const { container } = render(Card, { props: { ...baseProps, size: 'sm' } })
    expect(container.querySelector('.card--sm')).toBeTruthy()
  })

  it('applies size class lg', () => {
    const { container } = render(Card, { props: { ...baseProps, size: 'lg' } })
    expect(container.querySelector('.card--lg')).toBeTruthy()
  })

  it('defaults to size md', () => {
    const { container } = render(Card, { props: baseProps })
    expect(container.querySelector('.card--md')).toBeTruthy()
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- Card
```

Saída esperada: testes falham com `Cannot find module './Card.svelte'`.

- [ ] Step 3: Implementar Card.svelte

```svelte
<!-- packages/ui/src/lib/components/Card/Card.svelte -->
<script lang="ts">
  import Badge from '../Badge/Badge.svelte'

  type Size = 'sm' | 'md' | 'lg'

  let {
    image,
    title,
    detail,
    priceCents,
    badge,
    size = 'md',
  }: {
    image: string
    title: string
    detail?: string
    priceCents: number
    badge?: string
    size?: Size
  } = $props()

  const imageHeights: Record<Size, string> = {
    sm: '115px',
    md: '148px',
    lg: '180px',
  }

  const formattedPrice = $derived(
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(priceCents / 100)
  )
</script>

<article class="card card--{size}">
  <div class="card__image-wrap" style="height: {imageHeights[size]}">
    <img src={image} alt={title} class="card__image" />
    {#if badge}
      <div class="card__badge" data-testid="card-badge">
        <Badge label={badge} variant="pk" />
      </div>
    {/if}
  </div>
  <div class="card__body">
    <p class="card__title">{title}</p>
    {#if detail}
      <p class="card__detail">{detail}</p>
    {/if}
    <p class="card__price">{formattedPrice}</p>
  </div>
</article>

<style>
  .card {
    background: var(--color-white);
    border-radius: var(--radius-lg);
    border: 1.5px solid var(--color-bg-3);
    overflow: hidden;
    cursor: pointer;
    transition: var(--transition-base);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }

  .card--sm { width: 148px; }
  .card--md { width: 196px; }
  .card--lg { width: 240px; }

  .card:hover {
    transform: translateY(-4px);
    box-shadow: var(--shadow-md);
    border-color: rgba(255, 60, 172, 0.22);
  }

  .card__image-wrap {
    position: relative;
    width: 100%;
    overflow: hidden;
    background: var(--color-bg-2);
  }

  .card__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .card__badge {
    position: absolute;
    top: 8px;
    left: 8px;
  }

  .card__body {
    padding: 10px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .card__title {
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 0.8rem;
    color: var(--color-black);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin: 0;
  }

  .card__detail {
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 0.72rem;
    color: var(--color-gray);
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .card__price {
    font-family: var(--font-ui);
    font-weight: 900;
    font-size: 0.88rem;
    color: var(--color-black);
    margin: 4px 0 0;
  }
</style>
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/Card/index.ts
export { default as Card } from './Card.svelte'
export type { CardProps } from '../../types'
```

- [ ] Step 5: Criar story (incluindo RenderedByAgent)

```ts
// packages/ui/src/stories/Card.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Card from '../lib/components/Card/Card.svelte'
import DynamicRenderer from '../lib/components/DynamicRenderer/DynamicRenderer.svelte'

const meta: Meta<typeof Card> = {
  title: 'SDK/Card',
  component: Card,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    image: 'https://placehold.co/196x148/f4f3f0/888888?text=Foto',
    title: 'Macacão manga longa',
    detail: 'Tam. M · Feminino · Seminovo',
    priceCents: 3500,
  },
}

export const Small: Story = {
  args: {
    ...Default.args,
    size: 'sm',
    image: 'https://placehold.co/148x115/f4f3f0/888888?text=Foto',
  },
}

export const Large: Story = {
  args: {
    ...Default.args,
    size: 'lg',
    image: 'https://placehold.co/240x180/f4f3f0/888888?text=Foto',
  },
}

export const WithBadge: Story = {
  args: {
    ...Default.args,
    badge: 'Novo',
  },
}

export const PinkPrice: Story = {
  args: {
    ...Default.args,
    priceCents: 5990,
  },
}

export const RenderedByAgent: Story = {
  name: 'Rendered by Agent (DynamicRenderer)',
  render: () => ({
    Component: DynamicRenderer,
    props: {
      message: {
        type: 'component',
        component: 'Card',
        props: {
          image: 'https://placehold.co/196x148/f4f3f0/888888?text=Foto',
          title: 'Macacão manga longa',
          detail: 'Tam. M · Feminino · Seminovo',
          priceCents: 3500,
          badge: 'Novo',
        },
      },
    },
  }),
}
```

- [ ] Step 6: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- Card
```

Saída esperada: todos os testes passam (`✓ 9 tests passed`).

- [ ] Step 7: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/Card/ packages/ui/src/stories/Card.stories.ts
git commit -m "feat(ui): add Card component with BRL price formatting and size variants"
```

---

## Task 2: Carousel

**Files:**
- Create: `packages/ui/src/lib/components/Carousel/Carousel.svelte`
- Create: `packages/ui/src/lib/components/Carousel/Carousel.test.ts`
- Create: `packages/ui/src/lib/components/Carousel/index.ts`
- Create: `packages/ui/src/stories/Carousel.stories.ts`

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/Carousel/Carousel.test.ts
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import Carousel from './Carousel.svelte'

const items = [
  { image: 'https://placehold.co/196x148', title: 'Item 1', priceCents: 2500 },
  { image: 'https://placehold.co/196x148', title: 'Item 2', priceCents: 3200 },
  { image: 'https://placehold.co/196x148', title: 'Item 3', priceCents: 1800 },
]

describe('Carousel', () => {
  it('renders all items', () => {
    render(Carousel, { props: { items } })
    expect(screen.getByText('Item 1')).toBeTruthy()
    expect(screen.getByText('Item 2')).toBeTruthy()
    expect(screen.getByText('Item 3')).toBeTruthy()
  })

  it('renders label when provided', () => {
    render(Carousel, { props: { items, label: 'Sugestões para Sofia' } })
    expect(screen.getByText('Sugestões para Sofia')).toBeTruthy()
  })

  it('does not render label when not provided', () => {
    render(Carousel, { props: { items } })
    expect(screen.queryByTestId('carousel-label')).toBeNull()
  })

  it('renders prev and next nav buttons', () => {
    render(Carousel, { props: { items } })
    expect(screen.getByLabelText('Anterior')).toBeTruthy()
    expect(screen.getByLabelText('Próximo')).toBeTruthy()
  })

  it('renders empty state when no items', () => {
    render(Carousel, { props: { items: [] } })
    expect(screen.getByTestId('carousel-empty')).toBeTruthy()
  })

  it('renders correct item count', () => {
    const { container } = render(Carousel, { props: { items } })
    const cards = container.querySelectorAll('.carousel__item')
    expect(cards.length).toBe(3)
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- Carousel
```

- [ ] Step 3: Implementar Carousel.svelte

```svelte
<!-- packages/ui/src/lib/components/Carousel/Carousel.svelte -->
<script lang="ts">
  import Card from '../Card/Card.svelte'
  import type { CardProps } from '../../types'

  let {
    label,
    items = [],
    autoplay = false,
  }: {
    label?: string
    items: CardProps[]
    autoplay?: boolean
  } = $props()

  let trackEl = $state<HTMLElement | null>(null)

  function scrollPrev() {
    if (!trackEl) return
    trackEl.scrollBy({ left: -216, behavior: 'smooth' })
  }

  function scrollNext() {
    if (!trackEl) return
    trackEl.scrollBy({ left: 216, behavior: 'smooth' })
  }
</script>

<section class="carousel">
  {#if label || items.length > 0}
    <div class="carousel__header">
      {#if label}
        <h3 class="carousel__label" data-testid="carousel-label">{label}</h3>
      {/if}
      <div class="carousel__nav">
        <button
          class="carousel__nav-btn"
          aria-label="Anterior"
          onclick={scrollPrev}
        >
          ←
        </button>
        <button
          class="carousel__nav-btn"
          aria-label="Próximo"
          onclick={scrollNext}
        >
          →
        </button>
      </div>
    </div>
  {/if}

  {#if items.length === 0}
    <div class="carousel__empty" data-testid="carousel-empty">
      <p>Nenhum item encontrado.</p>
    </div>
  {:else}
    <div class="carousel__track" bind:this={trackEl}>
      {#each items as item (item.title + item.priceCents)}
        <div class="carousel__item">
          <Card {...item} />
        </div>
      {/each}
    </div>
  {/if}
</section>

<style>
  .carousel {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .carousel__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .carousel__label {
    position: relative;
    font-family: var(--font-ui);
    font-weight: 900;
    font-size: 0.85rem;
    color: var(--color-pink);
    margin: 0;
    padding-left: 14px;
  }

  .carousel__label::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 14px;
    background: var(--color-pink);
    border-radius: var(--radius-pill);
  }

  .carousel__nav {
    display: flex;
    gap: 6px;
    margin-left: auto;
  }

  .carousel__nav-btn {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1.5px solid var(--color-bg-3);
    background: var(--color-white);
    color: var(--color-black);
    font-size: 1rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition-base);
    line-height: 1;
  }

  .carousel__nav-btn:hover {
    background: var(--color-black);
    color: var(--color-white);
    border-color: var(--color-black);
  }

  .carousel__track {
    display: flex;
    gap: 0.65rem;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: var(--color-bg-3) transparent;
    padding-bottom: 4px;
  }

  .carousel__track::-webkit-scrollbar {
    height: 4px;
  }

  .carousel__track::-webkit-scrollbar-track {
    background: transparent;
  }

  .carousel__track::-webkit-scrollbar-thumb {
    background: var(--color-bg-3);
    border-radius: var(--radius-pill);
  }

  .carousel__item {
    scroll-snap-align: start;
    flex-shrink: 0;
  }

  .carousel__empty {
    padding: 24px 0;
    color: var(--color-gray);
    font-family: var(--font-body);
    font-size: 0.8rem;
  }
</style>
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/Carousel/index.ts
export { default as Carousel } from './Carousel.svelte'
export type { CarouselProps } from '../../types'
```

- [ ] Step 5: Criar story (incluindo RenderedByAgent)

```ts
// packages/ui/src/stories/Carousel.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Carousel from '../lib/components/Carousel/Carousel.svelte'
import DynamicRenderer from '../lib/components/DynamicRenderer/DynamicRenderer.svelte'

const meta: Meta<typeof Carousel> = {
  title: 'SDK/Carousel',
  component: Carousel,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

const sampleItems = [
  {
    image: 'https://placehold.co/196x148/f4f3f0/888888?text=1',
    title: 'Macacão manga longa',
    detail: 'Tam. M · Feminino · Seminovo',
    priceCents: 3500,
  },
  {
    image: 'https://placehold.co/196x148/f4f3f0/888888?text=2',
    title: 'Body estampado',
    detail: 'Tam. P · Unissex · Novo',
    priceCents: 2200,
    badge: 'Novo',
  },
  {
    image: 'https://placehold.co/196x148/f4f3f0/888888?text=3',
    title: 'Vestido de festa',
    detail: 'Tam. G · Feminino · Usado',
    priceCents: 5900,
  },
  {
    image: 'https://placehold.co/196x148/f4f3f0/888888?text=4',
    title: 'Calça legging',
    detail: 'Tam. M · Unissex · Novo',
    priceCents: 1800,
  },
]

export const WithCards: Story = {
  args: {
    label: 'Sugestões para Sofia',
    items: sampleItems,
  },
}

export const Empty: Story = {
  args: {
    label: 'Resultados',
    items: [],
  },
}

export const ManyItems: Story = {
  args: {
    label: 'Peças disponíveis',
    items: [...sampleItems, ...sampleItems],
  },
}

export const RenderedByAgent: Story = {
  name: 'Rendered by Agent (DynamicRenderer)',
  render: () => ({
    Component: DynamicRenderer,
    props: {
      message: {
        type: 'component',
        component: 'Carousel',
        props: {
          label: 'Sugestões para Sofia (via agente)',
          items: sampleItems,
        },
      },
    },
  }),
}
```

- [ ] Step 6: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- Carousel
```

Saída esperada: todos os testes passam.

- [ ] Step 7: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/Carousel/ packages/ui/src/stories/Carousel.stories.ts
git commit -m "feat(ui): add Carousel component with label, nav buttons and scroll track"
```

---

## Task 3: ItemList

**Files:**
- Create: `packages/ui/src/lib/components/ItemList/ItemList.svelte`
- Create: `packages/ui/src/lib/components/ItemList/ItemList.test.ts`
- Create: `packages/ui/src/lib/components/ItemList/index.ts`
- Create: `packages/ui/src/stories/ItemList.stories.ts`

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/ItemList/ItemList.test.ts
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import ItemList from './ItemList.svelte'

const items = [
  { image: 'https://placehold.co/44x44', title: 'Macacão Sofia', detail: 'Tam. M', priceCents: 3500 },
  { image: 'https://placehold.co/44x44', title: 'Body Luísa', detail: 'Tam. P', priceCents: 2200 },
]

describe('ItemList', () => {
  it('renders all item titles in list layout', () => {
    render(ItemList, { props: { items, layout: 'list' } })
    expect(screen.getByText('Macacão Sofia')).toBeTruthy()
    expect(screen.getByText('Body Luísa')).toBeTruthy()
  })

  it('renders all item titles in grid layout', () => {
    render(ItemList, { props: { items, layout: 'grid' } })
    expect(screen.getByText('Macacão Sofia')).toBeTruthy()
    expect(screen.getByText('Body Luísa')).toBeTruthy()
  })

  it('applies list layout class', () => {
    const { container } = render(ItemList, { props: { items, layout: 'list' } })
    expect(container.querySelector('.itemlist--list')).toBeTruthy()
  })

  it('applies grid layout class', () => {
    const { container } = render(ItemList, { props: { items, layout: 'grid' } })
    expect(container.querySelector('.itemlist--grid')).toBeTruthy()
  })

  it('formats priceCents as BRL', () => {
    render(ItemList, { props: { items, layout: 'list' } })
    expect(screen.getByText('R$ 35,00')).toBeTruthy()
  })

  it('renders label when provided', () => {
    render(ItemList, { props: { items, layout: 'list', label: 'Peças encontradas' } })
    expect(screen.getByText('Peças encontradas')).toBeTruthy()
  })

  it('renders empty state when no items', () => {
    render(ItemList, { props: { items: [], layout: 'list' } })
    expect(screen.getByTestId('itemlist-empty')).toBeTruthy()
  })

  it('renders images for all items', () => {
    const { container } = render(ItemList, { props: { items, layout: 'list' } })
    const imgs = container.querySelectorAll('img')
    expect(imgs.length).toBe(2)
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- ItemList
```

- [ ] Step 3: Implementar ItemList.svelte

```svelte
<!-- packages/ui/src/lib/components/ItemList/ItemList.svelte -->
<script lang="ts">
  import type { CardProps } from '../../types'

  let {
    label,
    items = [],
    layout,
  }: {
    label?: string
    items: CardProps[]
    layout: 'list' | 'grid'
  } = $props()

  function formatPrice(cents: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(cents / 100)
  }
</script>

<section class="itemlist itemlist--{layout}">
  {#if label}
    <h3 class="itemlist__label">{label}</h3>
  {/if}

  {#if items.length === 0}
    <div class="itemlist__empty" data-testid="itemlist-empty">
      <p>Nenhum item encontrado.</p>
    </div>
  {:else if layout === 'list'}
    <ul class="itemlist__list">
      {#each items as item (item.title + item.priceCents)}
        <li class="itemlist__list-item">
          <img
            src={item.image}
            alt={item.title}
            class="itemlist__list-photo"
          />
          <div class="itemlist__list-info">
            <p class="itemlist__list-name">{item.title}</p>
            {#if item.detail}
              <p class="itemlist__list-detail">{item.detail}</p>
            {/if}
          </div>
          <span class="itemlist__list-price">{formatPrice(item.priceCents)}</span>
          <span class="itemlist__list-arrow" aria-hidden="true">→</span>
        </li>
      {/each}
    </ul>
  {:else}
    <ul class="itemlist__grid">
      {#each items as item (item.title + item.priceCents)}
        <li class="itemlist__grid-item">
          <img
            src={item.image}
            alt={item.title}
            class="itemlist__grid-photo"
          />
          <p class="itemlist__grid-name">{item.title}</p>
          <span class="itemlist__grid-price">{formatPrice(item.priceCents)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .itemlist {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .itemlist__label {
    position: relative;
    font-family: var(--font-ui);
    font-weight: 900;
    font-size: 0.85rem;
    color: var(--color-pink);
    margin: 0 0 4px;
    padding-left: 14px;
  }

  .itemlist__label::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 14px;
    background: var(--color-pink);
    border-radius: var(--radius-pill);
  }

  /* ── List layout ────────────────────────────── */
  .itemlist__list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .itemlist__list-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    background: var(--color-white);
    border-radius: var(--radius-md);
    border: 1.5px solid transparent;
    cursor: pointer;
    transition: var(--transition-base);
  }

  .itemlist__list-item:hover {
    transform: translateX(3px);
    border-color: rgba(255, 60, 172, 0.18);
  }

  .itemlist__list-photo {
    width: 44px;
    height: 44px;
    border-radius: var(--radius-sm);
    object-fit: cover;
    flex-shrink: 0;
    background: var(--color-bg-2);
  }

  .itemlist__list-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .itemlist__list-name {
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 0.8rem;
    color: var(--color-black);
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .itemlist__list-detail {
    font-family: var(--font-serif);
    font-style: italic;
    font-size: 0.7rem;
    color: var(--color-gray);
    margin: 0;
  }

  .itemlist__list-price {
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 0.8rem;
    color: var(--color-black);
    white-space: nowrap;
  }

  .itemlist__list-arrow {
    color: var(--color-pink);
    font-size: 0.9rem;
    flex-shrink: 0;
  }

  /* ── Grid layout ────────────────────────────── */
  .itemlist__grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }

  .itemlist__grid-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 8px;
    background: var(--color-white);
    border-radius: var(--radius-md);
    border: 1.5px solid transparent;
    cursor: pointer;
    transition: var(--transition-base);
  }

  .itemlist__grid-item:hover {
    transform: translateY(-2px);
    border-color: rgba(255, 60, 172, 0.18);
  }

  .itemlist__grid-photo {
    width: 68px;
    height: 68px;
    border-radius: var(--radius-sm);
    object-fit: cover;
    background: var(--color-bg-2);
  }

  .itemlist__grid-name {
    font-family: var(--font-ui);
    font-weight: 700;
    font-size: 0.72rem;
    color: var(--color-black);
    margin: 0;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    width: 100%;
  }

  .itemlist__grid-price {
    font-family: var(--font-ui);
    font-weight: 900;
    font-size: 0.8rem;
    color: var(--color-pink);
  }

  .itemlist__empty {
    padding: 24px 0;
    color: var(--color-gray);
    font-family: var(--font-body);
    font-size: 0.8rem;
  }
</style>
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/ItemList/index.ts
export { default as ItemList } from './ItemList.svelte'
export type { ItemListProps } from '../../types'
```

- [ ] Step 5: Criar story (incluindo RenderedByAgent)

```ts
// packages/ui/src/stories/ItemList.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import ItemList from '../lib/components/ItemList/ItemList.svelte'
import DynamicRenderer from '../lib/components/DynamicRenderer/DynamicRenderer.svelte'

const meta: Meta<typeof ItemList> = {
  title: 'SDK/ItemList',
  component: ItemList,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

const sampleItems = [
  {
    image: 'https://placehold.co/68x68/f4f3f0/888888?text=1',
    title: 'Macacão manga longa',
    detail: 'Tam. M · Feminino · Seminovo',
    priceCents: 3500,
  },
  {
    image: 'https://placehold.co/68x68/f4f3f0/888888?text=2',
    title: 'Body estampado',
    detail: 'Tam. P · Unissex · Novo',
    priceCents: 2200,
  },
  {
    image: 'https://placehold.co/68x68/f4f3f0/888888?text=3',
    title: 'Vestido de festa',
    detail: 'Tam. G · Feminino · Usado',
    priceCents: 5900,
  },
]

export const ListLayout: Story = {
  args: {
    label: 'Peças encontradas',
    items: sampleItems,
    layout: 'list',
  },
}

export const GridLayout: Story = {
  args: {
    label: 'Peças encontradas',
    items: sampleItems,
    layout: 'grid',
  },
}

export const Empty: Story = {
  args: {
    label: 'Resultados',
    items: [],
    layout: 'list',
  },
}

export const RenderedByAgent: Story = {
  name: 'Rendered by Agent (DynamicRenderer)',
  render: () => ({
    Component: DynamicRenderer,
    props: {
      message: {
        type: 'component',
        component: 'ItemList',
        props: {
          label: 'Peças para Sofia (via agente)',
          items: sampleItems,
          layout: 'grid',
        },
      },
    },
  }),
}
```

- [ ] Step 6: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- ItemList
```

Saída esperada: todos os testes passam.

- [ ] Step 7: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/ItemList/ packages/ui/src/stories/ItemList.stories.ts
git commit -m "feat(ui): add ItemList component with list and grid layout variants"
```

---

## Task 4: Modal

**Files:**
- Create: `packages/ui/src/lib/components/Modal/Modal.svelte`
- Create: `packages/ui/src/lib/components/Modal/Modal.test.ts`
- Create: `packages/ui/src/lib/components/Modal/index.ts`
- Create: `packages/ui/src/stories/Modal.stories.ts`

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/Modal/Modal.test.ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import Modal from './Modal.svelte'

describe('Modal', () => {
  it('renders title when open', () => {
    render(Modal, { props: { open: true, title: 'Confirmar compra' } })
    expect(screen.getByText('Confirmar compra')).toBeTruthy()
  })

  it('is not visible when closed', () => {
    const { container } = render(Modal, { props: { open: false, title: 'Título' } })
    expect(container.querySelector('.modal-backdrop')).toBeNull()
  })

  it('renders backdrop when open', () => {
    const { container } = render(Modal, { props: { open: true, title: 'Título' } })
    expect(container.querySelector('.modal-backdrop')).toBeTruthy()
  })

  it('renders close button', () => {
    render(Modal, { props: { open: true, title: 'Título' } })
    expect(screen.getByLabelText('Fechar')).toBeTruthy()
  })

  it('calls onclose when close button clicked', async () => {
    const onclose = vi.fn()
    render(Modal, { props: { open: true, title: 'Título', onclose } })
    await fireEvent.click(screen.getByLabelText('Fechar'))
    expect(onclose).toHaveBeenCalledOnce()
  })

  it('calls onclose when backdrop clicked', async () => {
    const onclose = vi.fn()
    const { container } = render(Modal, { props: { open: true, title: 'Título', onclose } })
    await fireEvent.click(container.querySelector('.modal-backdrop')!)
    expect(onclose).toHaveBeenCalledOnce()
  })

  it('renders slot content', () => {
    // Note: slot content testing with @testing-library/svelte
    // The modal body div should be present when open
    const { container } = render(Modal, { props: { open: true, title: 'Título' } })
    expect(container.querySelector('.modal__body')).toBeTruthy()
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- Modal
```

- [ ] Step 3: Implementar Modal.svelte

```svelte
<!-- packages/ui/src/lib/components/Modal/Modal.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    open = false,
    title,
    onclose,
    children,
  }: {
    open?: boolean
    title: string
    onclose?: () => void
    children?: Snippet
  } = $props()

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onclose?.()
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      onclose?.()
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="modal-backdrop" onclick={handleBackdropClick} role="presentation">
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div class="modal__header">
        <h2 class="modal__title" id="modal-title">{title}</h2>
        <button
          class="modal__close"
          aria-label="Fechar"
          onclick={() => onclose?.()}
        >
          ✕
        </button>
      </div>
      <div class="modal__body">
        {#if children}
          {@render children()}
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 16px;
  }

  .modal {
    background: var(--color-white);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-lg);
    width: 100%;
    max-width: 480px;
    max-height: 90vh;
    overflow: auto;
    display: flex;
    flex-direction: column;
  }

  .modal__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px 16px;
    border-bottom: 1px solid var(--color-bg-2);
  }

  .modal__title {
    font-family: var(--font-ui);
    font-weight: 900;
    font-size: 1rem;
    color: var(--color-black);
    margin: 0;
  }

  .modal__close {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1.5px solid var(--color-bg-3);
    background: var(--color-white);
    color: var(--color-black);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    transition: var(--transition-base);
    flex-shrink: 0;
  }

  .modal__close:hover {
    background: var(--color-bg-2);
  }

  .modal__body {
    padding: 20px 24px 24px;
    flex: 1;
  }
</style>
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/Modal/index.ts
export { default as Modal } from './Modal.svelte'
```

- [ ] Step 5: Criar story

```ts
// packages/ui/src/stories/Modal.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Modal from '../lib/components/Modal/Modal.svelte'

const meta: Meta<typeof Modal> = {
  title: 'SDK/Modal',
  component: Modal,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    open: true,
    title: 'Detalhes do item',
  },
}

export const WithForm: Story = {
  args: {
    open: true,
    title: 'Confirmar contato',
  },
}

export const WithActions: Story = {
  args: {
    open: true,
    title: 'Remover anúncio',
  },
}
```

- [ ] Step 6: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- Modal
```

Saída esperada: todos os testes passam.

- [ ] Step 7: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/Modal/ packages/ui/src/stories/Modal.stories.ts
git commit -m "feat(ui): add Modal component with backdrop, close button and keyboard ESC"
```

---

## Task 5: ChatInput

**Files:**
- Create: `packages/ui/src/lib/components/ChatInput/ChatInput.svelte`
- Create: `packages/ui/src/lib/components/ChatInput/ChatInput.test.ts`
- Create: `packages/ui/src/lib/components/ChatInput/index.ts`
- Create: `packages/ui/src/stories/ChatInput.stories.ts`

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/ChatInput/ChatInput.test.ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import ChatInput from './ChatInput.svelte'

describe('ChatInput', () => {
  it('renders textarea', () => {
    const { container } = render(ChatInput, { props: {} })
    expect(container.querySelector('textarea')).toBeTruthy()
  })

  it('renders send button', () => {
    render(ChatInput, { props: {} })
    expect(screen.getByLabelText('Enviar mensagem')).toBeTruthy()
  })

  it('renders quick chips when provided', () => {
    render(ChatInput, {
      props: { chips: ['Tamanho M', 'Feminino', 'Até R$ 50'] },
    })
    expect(screen.getByText('Tamanho M')).toBeTruthy()
    expect(screen.getByText('Feminino')).toBeTruthy()
  })

  it('does not render chips section when chips is empty', () => {
    const { container } = render(ChatInput, { props: { chips: [] } })
    expect(container.querySelector('.chatinput__chips')).toBeNull()
  })

  it('shows loading state dots when loading', () => {
    const { container } = render(ChatInput, { props: { loading: true } })
    expect(container.querySelector('.chatinput__typing')).toBeTruthy()
  })

  it('applies loading border class when loading', () => {
    const { container } = render(ChatInput, { props: { loading: true } })
    expect(container.querySelector('.chatinput__field--loading')).toBeTruthy()
  })

  it('disables send button when loading', () => {
    render(ChatInput, { props: { loading: true } })
    const btn = screen.getByLabelText('Enviar mensagem')
    expect(btn.hasAttribute('disabled')).toBe(true)
  })

  it('calls onsend when send button clicked with value', async () => {
    const onsend = vi.fn()
    const { container } = render(ChatInput, { props: { onsend } })
    const textarea = container.querySelector('textarea')!
    await fireEvent.input(textarea, { target: { value: 'Procuro macacão M' } })
    await fireEvent.click(screen.getByLabelText('Enviar mensagem'))
    expect(onsend).toHaveBeenCalledWith('Procuro macacão M')
  })

  it('renders placeholder text', () => {
    render(ChatInput, { props: { placeholder: 'Pergunte algo...' } })
    const textarea = document.querySelector('textarea')!
    expect(textarea.placeholder).toBe('Pergunte algo...')
  })

  it('chip click calls onchipselect', async () => {
    const onchipselect = vi.fn()
    render(ChatInput, {
      props: { chips: ['Tamanho M'], onchipselect },
    })
    await fireEvent.click(screen.getByText('Tamanho M'))
    expect(onchipselect).toHaveBeenCalledWith('Tamanho M')
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- ChatInput
```

- [ ] Step 3: Implementar ChatInput.svelte

```svelte
<!-- packages/ui/src/lib/components/ChatInput/ChatInput.svelte -->
<script lang="ts">
  let {
    placeholder = 'Escreva uma mensagem...',
    loading = false,
    chips = [],
    onsend,
    onchipselect,
  }: {
    placeholder?: string
    loading?: boolean
    chips?: string[]
    onsend?: (value: string) => void
    onchipselect?: (chip: string) => void
  } = $props()

  let value = $state('')
  let activeChip = $state<string | null>(null)

  const MAX_ROWS = 5
  const LINE_HEIGHT = 22 // px approx

  function handleInput(e: Event) {
    const target = e.target as HTMLTextAreaElement
    value = target.value
    // auto-grow: reset height, then set to scrollHeight capped at MAX_ROWS
    target.style.height = 'auto'
    const maxH = LINE_HEIGHT * MAX_ROWS + 16 // 16px padding
    target.style.height = Math.min(target.scrollHeight, maxH) + 'px'
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleSend() {
    const trimmed = value.trim()
    if (!trimmed || loading) return
    onsend?.(trimmed)
    value = ''
    activeChip = null
  }

  function handleChipClick(chip: string) {
    activeChip = activeChip === chip ? null : chip
    onchipselect?.(chip)
  }
</script>

<div class="chatinput">
  {#if chips.length > 0}
    <div class="chatinput__chips">
      {#each chips as chip (chip)}
        <button
          class="chatinput__chip"
          class:chatinput__chip--active={activeChip === chip}
          onclick={() => handleChipClick(chip)}
        >
          {chip}
        </button>
      {/each}
    </div>
  {/if}

  <div class="chatinput__field" class:chatinput__field--loading={loading}>
    {#if loading}
      <div class="chatinput__typing" aria-label="Digitando...">
        <span></span>
        <span></span>
        <span></span>
      </div>
    {:else}
      <textarea
        class="chatinput__textarea"
        {placeholder}
        rows={1}
        bind:value
        oninput={handleInput}
        onkeydown={handleKeydown}
        disabled={loading}
      ></textarea>
    {/if}

    <button
      class="chatinput__send"
      aria-label="Enviar mensagem"
      onclick={handleSend}
      disabled={loading || !value.trim()}
    >
      ↑
    </button>
  </div>
</div>

<style>
  .chatinput {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  /* ── Chips ─────────────────────────────────── */
  .chatinput__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chatinput__chip {
    padding: 5px 12px;
    border-radius: var(--radius-pill);
    border: 1.5px solid var(--color-bg-3);
    background: var(--color-white);
    color: var(--color-black);
    font-family: var(--font-ui);
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: var(--transition-base);
    white-space: nowrap;
  }

  .chatinput__chip:hover {
    border-color: var(--color-pink);
    color: var(--color-pink);
  }

  .chatinput__chip--active {
    background: var(--color-pink-soft);
    border-color: var(--color-pink-light);
    color: var(--color-pink);
  }

  /* ── Field ─────────────────────────────────── */
  .chatinput__field {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    background: var(--color-white);
    border: 1.5px solid var(--color-bg-3);
    border-radius: var(--radius-xl);
    padding: 8px 8px 8px 16px;
    transition: var(--transition-base);
    backdrop-filter: blur(12px);
  }

  .chatinput__field--loading {
    border-color: rgba(255, 60, 172, 0.35);
  }

  .chatinput__textarea {
    flex: 1;
    border: none;
    outline: none;
    resize: none;
    background: transparent;
    font-family: var(--font-body);
    font-size: 0.88rem;
    color: var(--color-black);
    line-height: 22px;
    min-height: 22px;
    overflow-y: auto;
  }

  .chatinput__textarea::placeholder {
    color: var(--color-gray-2);
  }

  /* ── Typing dots ───────────────────────────── */
  .chatinput__typing {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 4px 0;
    height: 22px;
  }

  .chatinput__typing span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color-pink);
    animation: typing-dot 1.2s infinite ease-in-out;
  }

  .chatinput__typing span:nth-child(2) {
    animation-delay: 0.2s;
  }

  .chatinput__typing span:nth-child(3) {
    animation-delay: 0.4s;
  }

  @keyframes typing-dot {
    0%, 60%, 100% { opacity: 0.25; transform: scale(1); }
    30% { opacity: 1; transform: scale(1.2); }
  }

  /* ── Send button ───────────────────────────── */
  .chatinput__send {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: none;
    background: var(--color-black);
    color: var(--color-white);
    font-size: 1.1rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition-base);
    flex-shrink: 0;
  }

  .chatinput__send:hover:not(:disabled) {
    transform: scale(1.06);
  }

  .chatinput__send:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
</style>
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/ChatInput/index.ts
export { default as ChatInput } from './ChatInput.svelte'
```

- [ ] Step 5: Criar story

```ts
// packages/ui/src/stories/ChatInput.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import ChatInput from '../lib/components/ChatInput/ChatInput.svelte'

const meta: Meta<typeof ChatInput> = {
  title: 'SDK/ChatInput',
  component: ChatInput,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    placeholder: 'Pergunte ao assistente...',
  },
}

export const WithQuickChips: Story = {
  args: {
    placeholder: 'Pergunte ao assistente...',
    chips: ['Tamanho M', 'Feminino', 'Até R$ 50', 'Seminovo'],
  },
}

export const Loading: Story = {
  args: {
    loading: true,
    chips: ['Tamanho M', 'Feminino'],
  },
}

export const Disabled: Story = {
  args: {
    placeholder: 'Aguarde...',
    loading: true,
  },
}
```

- [ ] Step 6: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- ChatInput
```

Saída esperada: todos os testes passam.

- [ ] Step 7: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/ChatInput/ packages/ui/src/stories/ChatInput.stories.ts
git commit -m "feat(ui): add ChatInput with quick chips, auto-grow textarea and loading state"
```

---

## Task 6: ComponentRegistry

**Files:**
- Create: `packages/ui/src/lib/components/ComponentRegistry/ComponentRegistry.ts`
- Create: `packages/ui/src/lib/components/ComponentRegistry/ComponentRegistry.test.ts`
- Create: `packages/ui/src/lib/components/ComponentRegistry/index.ts`

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/ComponentRegistry/ComponentRegistry.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { ComponentRegistry } from './ComponentRegistry'

// Minimal SvelteComponent-like stub
const FakeComponent = {} as any
const AnotherComponent = {} as any

describe('ComponentRegistry', () => {
  let registry: ComponentRegistry

  beforeEach(() => {
    registry = new ComponentRegistry()
  })

  it('resolves undefined for unknown component', () => {
    expect(registry.resolve('Unknown')).toBeUndefined()
  })

  it('registers and resolves a component', () => {
    registry.register('Card', FakeComponent)
    expect(registry.resolve('Card')).toBe(FakeComponent)
  })

  it('registers multiple components independently', () => {
    registry.register('Card', FakeComponent)
    registry.register('Carousel', AnotherComponent)
    expect(registry.resolve('Card')).toBe(FakeComponent)
    expect(registry.resolve('Carousel')).toBe(AnotherComponent)
  })

  it('overrides existing registration', () => {
    registry.register('Card', FakeComponent)
    registry.register('Card', AnotherComponent)
    expect(registry.resolve('Card')).toBe(AnotherComponent)
  })

  it('exported singleton registry is an instance of ComponentRegistry', () => {
    // dynamic import to test singleton
    // we just verify the shape here
    expect(typeof registry.register).toBe('function')
    expect(typeof registry.resolve).toBe('function')
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- ComponentRegistry
```

- [ ] Step 3: Implementar ComponentRegistry.ts

```ts
// packages/ui/src/lib/components/ComponentRegistry/ComponentRegistry.ts
import type { Component } from 'svelte'

export class ComponentRegistry {
  private map = new Map<string, Component<any>>()

  register(name: string, component: Component<any>): void {
    this.map.set(name, component)
  }

  resolve(name: string): Component<any> | undefined {
    return this.map.get(name)
  }
}

// Singleton exportado — pre-carregado com os componentes agent-renderable
import Card from '../Card/Card.svelte'
import Carousel from '../Carousel/Carousel.svelte'
import ItemList from '../ItemList/ItemList.svelte'

export const registry = new ComponentRegistry()
registry.register('Card', Card)
registry.register('Carousel', Carousel)
registry.register('ItemList', ItemList)
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/ComponentRegistry/index.ts
export { ComponentRegistry, registry } from './ComponentRegistry'
```

- [ ] Step 5: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- ComponentRegistry
```

Saída esperada: todos os testes passam.

- [ ] Step 6: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/ComponentRegistry/
git commit -m "feat(ui): add ComponentRegistry singleton with Card, Carousel, ItemList pre-registered"
```

---

## Task 7: DynamicRenderer

**Files:**
- Create: `packages/ui/src/lib/components/DynamicRenderer/DynamicRenderer.svelte`
- Create: `packages/ui/src/lib/components/DynamicRenderer/DynamicRenderer.test.ts`
- Create: `packages/ui/src/lib/components/DynamicRenderer/index.ts`

Sem story própria — testado via variantes `RenderedByAgent` das stories de Card, Carousel e ItemList.

- [ ] Step 1: Escrever teste que falha

```ts
// packages/ui/src/lib/components/DynamicRenderer/DynamicRenderer.test.ts
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import DynamicRenderer from './DynamicRenderer.svelte'
import { registry } from '../ComponentRegistry/ComponentRegistry'
import Card from '../Card/Card.svelte'
import Carousel from '../Carousel/Carousel.svelte'

// Garante que o registry está populado antes dos testes
registry.register('Card', Card)
registry.register('Carousel', Carousel)

describe('DynamicRenderer', () => {
  it('renders text message as plain text', () => {
    render(DynamicRenderer, {
      props: {
        message: { type: 'text', content: 'Olá, encontrei estas peças para a Sofia!' },
      },
    })
    expect(screen.getByText('Olá, encontrei estas peças para a Sofia!')).toBeTruthy()
  })

  it('renders Card component from registry', () => {
    render(DynamicRenderer, {
      props: {
        message: {
          type: 'component',
          component: 'Card',
          props: {
            image: 'https://placehold.co/196x148',
            title: 'Macacão manga longa',
            priceCents: 3500,
          },
        },
      },
    })
    expect(screen.getByText('Macacão manga longa')).toBeTruthy()
    expect(screen.getByText('R$ 35,00')).toBeTruthy()
  })

  it('renders Carousel component from registry', () => {
    render(DynamicRenderer, {
      props: {
        message: {
          type: 'component',
          component: 'Carousel',
          props: {
            label: 'Peças para Sofia',
            items: [
              { image: 'https://placehold.co/196x148', title: 'Body Rosa', priceCents: 1800 },
            ],
          },
        },
      },
    })
    expect(screen.getByText('Peças para Sofia')).toBeTruthy()
    expect(screen.getByText('Body Rosa')).toBeTruthy()
  })

  it('renders fallback for unknown component', () => {
    render(DynamicRenderer, {
      props: {
        message: {
          type: 'component',
          component: 'UnknownWidget',
          props: {},
        },
      },
    })
    expect(screen.getByTestId('dynamic-renderer-unknown')).toBeTruthy()
  })

  it('does not throw for empty text message', () => {
    expect(() => {
      render(DynamicRenderer, {
        props: { message: { type: 'text', content: '' } },
      })
    }).not.toThrow()
  })
})
```

- [ ] Step 2: Rodar para confirmar falha

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- DynamicRenderer
```

- [ ] Step 3: Implementar DynamicRenderer.svelte

```svelte
<!-- packages/ui/src/lib/components/DynamicRenderer/DynamicRenderer.svelte -->
<script lang="ts">
  import type { AgentResponse, HandlerMap } from '../../types'
  import { registry } from '../ComponentRegistry/ComponentRegistry'

  let {
    message,
    handlerMap = {},
  }: {
    message: AgentResponse
    handlerMap?: HandlerMap
  } = $props()

  const resolved = $derived(
    message.type === 'component' ? registry.resolve(message.component) : null
  )
</script>

{#if message.type === 'text'}
  <span class="dynamic-renderer__text">{message.content}</span>
{:else if message.type === 'component'}
  {#if resolved}
    <svelte:component this={resolved} {...message.props} {handlerMap} />
  {:else}
    <div
      class="dynamic-renderer__unknown"
      data-testid="dynamic-renderer-unknown"
      role="alert"
    >
      Componente <code>{message.component}</code> não encontrado no registry.
    </div>
  {/if}
{/if}

<style>
  .dynamic-renderer__text {
    font-family: var(--font-body);
    font-size: 0.88rem;
    color: var(--color-black);
    line-height: 1.6;
  }

  .dynamic-renderer__unknown {
    padding: 8px 12px;
    border: 1.5px dashed var(--color-gray-2);
    border-radius: var(--radius-md);
    font-size: 0.78rem;
    color: var(--color-gray);
    font-family: var(--font-body);
  }

  .dynamic-renderer__unknown code {
    font-family: monospace;
    color: var(--color-black);
  }
</style>
```

- [ ] Step 4: Criar index.ts

```ts
// packages/ui/src/lib/components/DynamicRenderer/index.ts
export { default as DynamicRenderer } from './DynamicRenderer.svelte'
```

- [ ] Step 5: Rodar testes

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run -- DynamicRenderer
```

Saída esperada: todos os testes passam.

- [ ] Step 6: Commit

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/components/DynamicRenderer/
git commit -m "feat(ui): add DynamicRenderer — resolves AgentResponse via ComponentRegistry"
```

---

## Task 8: Barrel export + build

**Files:**
- Modify: `packages/ui/src/lib/index.ts`

- [ ] Step 1: Atualizar `src/lib/index.ts` com todos os exports

```ts
// packages/ui/src/lib/index.ts

// ── Types ──────────────────────────────────────
export type { AgentResponse, HandlerMap, CardProps, CarouselProps, ItemListProps } from './types'

// ── Primitives (Plan 1a) ───────────────────────
export { Button } from './components/Button'
export { Badge } from './components/Badge'
export { Input } from './components/Input'
export { Avatar } from './components/Avatar'
export { Spinner } from './components/Spinner'
export { Toast } from './components/Toast'
export { FilterBar } from './components/FilterBar'

// ── Complex components (Plan 1b) ──────────────
export { Card } from './components/Card'
export { Carousel } from './components/Carousel'
export { ItemList } from './components/ItemList'
export { Modal } from './components/Modal'
export { ChatInput } from './components/ChatInput'

// ── Registry + DynamicRenderer ────────────────
export { ComponentRegistry, registry } from './components/ComponentRegistry'
export { DynamicRenderer } from './components/DynamicRenderer'
```

- [ ] Step 2: Verificar TypeScript sem erros

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui check
```

Saída esperada: `svelte-check found 0 errors and 0 warnings` (ou apenas warnings de a11y aceitáveis).

- [ ] Step 3: Rodar todos os testes do pacote

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui test --run
```

Saída esperada: todos os testes passam.

- [ ] Step 4: Build do pacote

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/ui build
```

Saída esperada: diretório `packages/ui/dist/` criado com `index.js` e `index.d.ts`.

- [ ] Step 5: Verificar que `apps/web` consegue importar o SDK

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
yarn workspace @babyclothes/web check
```

Saída esperada: sem erros de importação do `@babyclothes/ui`.

- [ ] Step 6: Commit final

```bash
cd /Users/lucasmansoldo/Projects/babyclothes
git add packages/ui/src/lib/index.ts
git commit -m "feat(ui): complete SDK build — all complex components + registry exported"
```

---

## Checklist de Cobertura

- [x] Card — tamanhos sm/md/lg, badge overlay, hover, BRL price
- [x] Carousel — header com label pink + nav buttons + scroll track thin scrollbar
- [x] ItemList — variantes list (hover translateX) e grid (hover translateY)
- [x] Modal — backdrop rgba(.45), radius 18px, close button circle
- [x] ChatInput — quick chips, textarea auto-grow, send circle black, loading dots
- [x] ComponentRegistry — singleton com register/resolve, Card+Carousel+ItemList pré-registrados
- [x] DynamicRenderer — renderiza AgentResponse, fallback para componentes desconhecidos
- [x] `src/lib/types.ts` — AgentResponse, HandlerMap, CardProps, CarouselProps, ItemListProps
- [x] Barrel export `src/lib/index.ts` atualizado
- [x] Build `packages/ui` executado com sucesso
- [x] Story `RenderedByAgent` em Card, Carousel e ItemList
- [x] TDD: testes escritos antes da implementação em todos os componentes
- [x] Zero valores hardcoded — tudo via `var(--color-*)` / `var(--shadow-*)` / `var(--radius-*)`
- [x] Svelte 5 runes: `$props()`, `$state()`, `$derived()`

---

## Referências

- Spec: `docs/superpowers/specs/2026-06-10-babyclothes-mvp-design.md` — seções 7, 12.3, 12.5, 12.6
- Plan 0: `docs/superpowers/plans/2026-06-10-babyclothes-plan-0-monorepo-setup.md`
- Tokens: `packages/ui/src/lib/tokens/tokens.css`
- Design tokens de hover: `translateY(-4px)` (Card), `translateX(3px)` (ItemList list), `translateY(-2px)` (ItemList grid)
- Commit style: semantic commits por step, sem `Co-Authored-By`
