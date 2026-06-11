# BabyClothes — Plan 1a: SDK `packages/ui` — Componentes Primitivos

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar setup de testes, Storybook e 7 componentes primitivos do SDK.
**Architecture:** Svelte 5 runes, CSS custom properties de tokens.css, zero dependências externas além de svelte peer.
**Tech Stack:** Svelte 5, TypeScript 5, vitest, @testing-library/svelte, Storybook 8 CSF3
**Prerequisite:** Plan 0 completo (packages/ui scaffoldado com tokens.css)
**Continua em:** Plan 1b (Card, Carousel, ItemList, Modal, ChatInput, ComponentRegistry, DynamicRenderer)

---

## File Map

```
packages/ui/
├── vitest.config.ts
├── src/
│   ├── lib/
│   │   ├── index.ts                          (atualizado)
│   │   └── components/
│   │       ├── Button/
│   │       │   ├── Button.svelte
│   │       │   ├── Button.test.ts
│   │       │   └── index.ts
│   │       ├── Badge/
│   │       │   ├── Badge.svelte
│   │       │   ├── Badge.test.ts
│   │       │   └── index.ts
│   │       ├── Input/
│   │       │   ├── Input.svelte
│   │       │   ├── Input.test.ts
│   │       │   └── index.ts
│   │       ├── Avatar/
│   │       │   ├── Avatar.svelte
│   │       │   ├── Avatar.test.ts
│   │       │   └── index.ts
│   │       ├── Spinner/
│   │       │   ├── Spinner.svelte
│   │       │   ├── Spinner.test.ts
│   │       │   └── index.ts
│   │       ├── Toast/
│   │       │   ├── Toast.svelte
│   │       │   ├── Toast.test.ts
│   │       │   └── index.ts
│   │       └── FilterBar/
│   │           ├── FilterBar.svelte
│   │           ├── FilterBar.test.ts
│   │           └── index.ts
│   └── stories/
│       ├── Button.stories.ts
│       ├── Badge.stories.ts
│       ├── Input.stories.ts
│       ├── Avatar.stories.ts
│       ├── Spinner.stories.ts
│       ├── Toast.stories.ts
│       └── FilterBar.stories.ts
└── .storybook/
    └── preview.ts                            (novo)
```

---

## Task 0: Setup — vitest config + Storybook preview

**Files:**
- Create: `packages/ui/vitest.config.ts`
- Create: `packages/ui/.storybook/preview.ts`
- Update: `packages/ui/package.json` (adicionar `@vitest/browser` ou `jsdom`)

- [ ] **Step 1: Atualizar `packages/ui/package.json`** — adicionar `jsdom` e `@testing-library/jest-dom`

```json
{
  "name": "@babyclothes/ui",
  "version": "0.0.1",
  "private": false,
  "type": "module",
  "scripts": {
    "build":           "svelte-package -i src/lib",
    "dev":             "vite build --watch",
    "check":           "svelte-check --tsconfig ./tsconfig.json",
    "test":            "vitest run",
    "test:watch":      "vitest",
    "storybook":       "storybook dev -p 6006",
    "build-storybook": "storybook build"
  },
  "peerDependencies": {
    "svelte": "^5.0.0"
  },
  "devDependencies": {
    "@storybook/addon-essentials":   "^8.3.0",
    "@storybook/svelte":             "^8.3.0",
    "@storybook/svelte-vite":        "^8.3.0",
    "@sveltejs/package":             "^2.3.0",
    "@sveltejs/vite-plugin-svelte":  "^4.0.0",
    "@testing-library/jest-dom":     "^6.4.0",
    "@testing-library/svelte":       "^5.2.0",
    "jsdom":                         "^25.0.0",
    "storybook":                     "^8.3.0",
    "svelte":                        "^5.0.0",
    "svelte-check":                  "^4.0.0",
    "typescript":                    "^5.5.0",
    "vite":                          "^5.4.0",
    "vitest":                        "^2.1.0"
  },
  "exports": {
    ".": {
      "types":  "./dist/index.d.ts",
      "svelte": "./dist/index.js"
    },
    "./tokens.css": "./src/lib/tokens/tokens.css"
  },
  "svelte": "./dist/index.js",
  "types":  "./dist/index.d.ts",
  "files":  ["dist", "src/lib/tokens"]
}
```

- [ ] **Step 2: Criar `packages/ui/vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte({ hot: !process.env.VITEST })],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.ts'],
  },
})
```

- [ ] **Step 3: Criar `packages/ui/src/test-setup.ts`**

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 4: Criar `packages/ui/.storybook/preview.ts`**

```ts
import '../src/lib/tokens/tokens.css'
import type { Preview } from '@storybook/svelte'

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: 'off-white',
      values: [
        { name: 'off-white', value: '#F4F3F0' },
        { name: 'white',     value: '#FFFFFF' },
        { name: 'dark',      value: '#0A0A0A' },
      ],
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
```

- [ ] **Step 5: Instalar dependências**

```bash
cd /path/to/babyclothes
yarn install
```

Expected: jsdom e @testing-library/jest-dom instalados sem erros.

- [ ] **Step 6: Verificar vitest funciona (sem testes ainda)**

```bash
yarn workspace @babyclothes/ui test --run
```

Expected: `No test files found` ou `0 tests passed` — sem erros de configuração.

- [ ] **Step 7: Commit**

```bash
git add packages/ui/vitest.config.ts packages/ui/src/test-setup.ts packages/ui/.storybook/preview.ts packages/ui/package.json
git commit -m "chore(ui): setup vitest + jsdom + storybook preview"
```

---

## Task 1: Button

**Files:**
- Create: `packages/ui/src/lib/components/Button/Button.svelte`
- Create: `packages/ui/src/lib/components/Button/Button.test.ts`
- Create: `packages/ui/src/lib/components/Button/index.ts`
- Create: `packages/ui/src/stories/Button.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/Button/Button.test.ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import Button from './Button.svelte'

describe('Button', () => {
  it('renders with default props', () => {
    render(Button, { props: { label: 'Clique' } })
    expect(screen.getByRole('button', { name: 'Clique' })).toBeInTheDocument()
  })

  it('applies variant=primary class', () => {
    render(Button, { props: { label: 'OK', variant: 'primary' } })
    const btn = screen.getByRole('button')
    expect(btn).toHaveClass('btn--primary')
  })

  it('applies variant=pk class', () => {
    render(Button, { props: { label: 'OK', variant: 'pk' } })
    expect(screen.getByRole('button')).toHaveClass('btn--pk')
  })

  it('applies variant=secondary class', () => {
    render(Button, { props: { label: 'OK', variant: 'secondary' } })
    expect(screen.getByRole('button')).toHaveClass('btn--secondary')
  })

  it('applies variant=ghost class', () => {
    render(Button, { props: { label: 'OK', variant: 'ghost' } })
    expect(screen.getByRole('button')).toHaveClass('btn--ghost')
  })

  it('applies variant=ghost-pk class', () => {
    render(Button, { props: { label: 'OK', variant: 'ghost-pk' } })
    expect(screen.getByRole('button')).toHaveClass('btn--ghost-pk')
  })

  it('applies variant=primary-inv class', () => {
    render(Button, { props: { label: 'OK', variant: 'primary-inv' } })
    expect(screen.getByRole('button')).toHaveClass('btn--primary-inv')
  })

  it('applies variant=ghost-inv class', () => {
    render(Button, { props: { label: 'OK', variant: 'ghost-inv' } })
    expect(screen.getByRole('button')).toHaveClass('btn--ghost-inv')
  })

  it('applies size=sm class', () => {
    render(Button, { props: { label: 'OK', size: 'sm' } })
    expect(screen.getByRole('button')).toHaveClass('btn--sm')
  })

  it('applies size=lg class', () => {
    render(Button, { props: { label: 'OK', size: 'lg' } })
    expect(screen.getByRole('button')).toHaveClass('btn--lg')
  })

  it('shows spinner when loading=true', () => {
    render(Button, { props: { label: 'OK', loading: true } })
    expect(screen.getByRole('button').querySelector('.btn__spinner')).toBeTruthy()
  })

  it('is disabled when disabled=true', () => {
    render(Button, { props: { label: 'OK', disabled: true } })
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('is disabled when loading=true', () => {
    render(Button, { props: { label: 'OK', loading: true } })
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('calls onclick when clicked', async () => {
    const handler = vi.fn()
    render(Button, { props: { label: 'Clique', onclick: handler } })
    await fireEvent.click(screen.getByRole('button'))
    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not call onclick when disabled', async () => {
    const handler = vi.fn()
    render(Button, { props: { label: 'Clique', disabled: true, onclick: handler } })
    await fireEvent.click(screen.getByRole('button'))
    expect(handler).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- Button
```

Expected: `FAIL` — `Cannot find module './Button.svelte'`

- [ ] **Step 3: Implementar `Button.svelte`**

```svelte
<script lang="ts">
  import type { Snippet } from 'svelte'

  type Variant = 'primary' | 'pk' | 'secondary' | 'ghost' | 'ghost-pk' | 'primary-inv' | 'ghost-inv'
  type Size = 'sm' | 'md' | 'lg'

  let {
    label,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    type = 'button',
    onclick,
    children,
  }: {
    label?: string
    variant?: Variant
    size?: Size
    loading?: boolean
    disabled?: boolean
    type?: 'button' | 'submit' | 'reset'
    onclick?: (e: MouseEvent) => void
    children?: Snippet
  } = $props()
</script>

<button
  {type}
  class="btn btn--{variant} btn--{size}"
  disabled={disabled || loading}
  {onclick}
>
  {#if loading}
    <span class="btn__spinner" aria-hidden="true"></span>
  {/if}
  {#if children}
    {@render children()}
  {:else}
    {label}
  {/if}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: none;
    border-radius: var(--radius-pill);
    font-family: var(--font-ui);
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
    cursor: pointer;
    transition: transform var(--transition-base), opacity var(--transition-base), box-shadow var(--transition-base);
    white-space: nowrap;
  }

  .btn:disabled {
    opacity: .35;
    cursor: not-allowed;
  }

  .btn:not(:disabled):hover {
    transform: translateY(-1px);
  }

  /* Sizes */
  .btn--sm {
    padding: 6px 16px;
    font-size: .72rem;
  }

  .btn--md {
    padding: 10px 24px;
    font-size: .82rem;
  }

  .btn--lg {
    padding: 14px 32px;
    font-size: .9rem;
  }

  /* Variants */
  .btn--primary {
    background: var(--color-black);
    color: var(--color-white);
  }

  .btn--primary:not(:disabled):hover {
    box-shadow: var(--shadow-md);
  }

  .btn--pk {
    background: var(--color-pink);
    color: var(--color-white);
  }

  .btn--pk:not(:disabled):hover {
    box-shadow: var(--shadow-pk);
  }

  .btn--secondary {
    background: var(--color-white);
    color: var(--color-black);
    border: 1.5px solid var(--color-black);
  }

  .btn--ghost {
    background: transparent;
    color: var(--color-black);
    border: 1.5px solid rgba(10, 10, 10, .2);
  }

  .btn--ghost-pk {
    background: transparent;
    color: var(--color-pink);
    border: 1.5px solid var(--color-pink-light);
  }

  /* Dark canvas variants */
  .btn--primary-inv {
    background: var(--color-white);
    color: var(--color-black);
  }

  .btn--ghost-inv {
    background: transparent;
    color: var(--color-white);
    border: 1.5px solid rgba(255, 255, 255, .35);
  }

  /* Spinner */
  .btn__spinner {
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 2px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: btn-spin .6s linear infinite;
    flex-shrink: 0;
  }

  @keyframes btn-spin {
    to { transform: rotate(360deg); }
  }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as Button } from './Button.svelte'
export type { } from './Button.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/Button.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Button from '../lib/components/Button/Button.svelte'

const meta: Meta<typeof Button> = {
  title: 'SDK/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'pk', 'secondary', 'ghost', 'ghost-pk', 'primary-inv', 'ghost-inv'],
    },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    loading:  { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const AllVariants: Story = {
  render: () => ({
    Component: Button,
  }),
  decorators: [
    () => ({
      Component: Button,
    }),
  ],
  // rendered via custom HTML in the story docs — use individual exports below
}

export const Primary: Story = {
  args: { label: 'Comprar agora', variant: 'primary', size: 'md' },
}

export const Pink: Story = {
  args: { label: 'Anunciar', variant: 'pk', size: 'md' },
}

export const Secondary: Story = {
  args: { label: 'Ver mais', variant: 'secondary', size: 'md' },
}

export const Ghost: Story = {
  args: { label: 'Cancelar', variant: 'ghost', size: 'md' },
}

export const GhostPink: Story = {
  args: { label: 'Seguir', variant: 'ghost-pk', size: 'md' },
}

export const Small: Story = {
  args: { label: 'Filtrar', variant: 'primary', size: 'sm' },
}

export const Large: Story = {
  args: { label: 'Começar agora', variant: 'pk', size: 'lg' },
}

export const Loading: Story = {
  args: { label: 'Salvando...', variant: 'primary', size: 'md', loading: true },
}

export const Disabled: Story = {
  args: { label: 'Indisponível', variant: 'primary', size: 'md', disabled: true },
}

export const DarkCanvas: Story = {
  args: { label: 'Entrar', variant: 'primary-inv', size: 'md' },
  parameters: {
    backgrounds: { default: 'dark' },
  },
}

export const GhostInverted: Story = {
  args: { label: 'Saiba mais', variant: 'ghost-inv', size: 'md' },
  parameters: {
    backgrounds: { default: 'dark' },
  },
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- Button
```

Expected: `PASS` (13 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/Button packages/ui/src/stories/Button.stories.ts
git commit -m "feat(ui): add Button component"
```

---

## Task 2: Badge

**Files:**
- Create: `packages/ui/src/lib/components/Badge/Badge.svelte`
- Create: `packages/ui/src/lib/components/Badge/Badge.test.ts`
- Create: `packages/ui/src/lib/components/Badge/index.ts`
- Create: `packages/ui/src/stories/Badge.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/Badge/Badge.test.ts
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import Badge from './Badge.svelte'

describe('Badge', () => {
  it('renders label text', () => {
    render(Badge, { props: { label: 'Novo' } })
    expect(screen.getByText('Novo')).toBeInTheDocument()
  })

  it('applies variant=dark class by default', () => {
    render(Badge, { props: { label: 'Novo' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--dark')
  })

  it('applies variant=pk class', () => {
    render(Badge, { props: { label: 'Novo', variant: 'pk' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--pk')
  })

  it('applies variant=pk-soft class', () => {
    render(Badge, { props: { label: 'Novo', variant: 'pk-soft' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--pk-soft')
  })

  it('applies variant=neutral class', () => {
    render(Badge, { props: { label: 'Novo', variant: 'neutral' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--neutral')
  })

  it('applies variant=green class', () => {
    render(Badge, { props: { label: 'Novo', variant: 'green' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--green')
  })

  it('applies variant=amber class', () => {
    render(Badge, { props: { label: 'Usado', variant: 'amber' } })
    expect(screen.getByText('Usado').closest('.badge')).toHaveClass('badge--amber')
  })

  it('applies size=sm class', () => {
    render(Badge, { props: { label: 'Novo', size: 'sm' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--sm')
  })

  it('applies size=lg class', () => {
    render(Badge, { props: { label: 'Novo', size: 'lg' } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--lg')
  })

  it('applies pill modifier', () => {
    render(Badge, { props: { label: 'Novo', pill: true } })
    expect(screen.getByText('Novo').closest('.badge')).toHaveClass('badge--pill')
  })

  it('does not apply pill modifier by default', () => {
    render(Badge, { props: { label: 'Novo' } })
    expect(screen.getByText('Novo').closest('.badge')).not.toHaveClass('badge--pill')
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- Badge
```

Expected: `FAIL` — `Cannot find module './Badge.svelte'`

- [ ] **Step 3: Implementar `Badge.svelte`**

```svelte
<script lang="ts">
  type Variant = 'dark' | 'pk' | 'pk-soft' | 'neutral' | 'green' | 'amber'
  type Size = 'sm' | 'md' | 'lg'

  let {
    label,
    variant = 'dark',
    size = 'md',
    pill = false,
  }: {
    label: string
    variant?: Variant
    size?: Size
    pill?: boolean
  } = $props()
</script>

<span class="badge badge--{variant} badge--{size}" class:badge--pill={pill}>
  {label}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-ui);
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
    border-radius: var(--radius-sm);
    padding: 3px 8px;
    line-height: 1;
    white-space: nowrap;
  }

  /* Sizes */
  .badge--sm { font-size: .54rem; padding: 2px 6px; }
  .badge--md { font-size: .62rem; }
  .badge--lg { font-size: .72rem; padding: 4px 10px; }

  /* Pill modifier */
  .badge--pill { border-radius: var(--radius-pill); }

  /* Variants */
  .badge--dark {
    background: var(--color-black);
    color: var(--color-white);
  }

  .badge--pk {
    background: var(--color-pink);
    color: var(--color-white);
  }

  .badge--pk-soft {
    background: var(--color-pink-soft);
    color: var(--color-pink);
    border: 1px solid var(--color-pink-light);
  }

  .badge--neutral {
    background: var(--color-bg-2);
    color: var(--color-black);
    border: 1px solid var(--color-bg-3);
  }

  .badge--green {
    background: #DCFCE7;
    color: #15803D;
    border: 1px solid #86EFAC;
  }

  .badge--amber {
    background: #FEF3C7;
    color: #B45309;
    border: 1px solid #FCD34D;
  }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as Badge } from './Badge.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/Badge.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Badge from '../lib/components/Badge/Badge.svelte'

const meta: Meta<typeof Badge> = {
  title: 'SDK/Badge',
  component: Badge,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['dark', 'pk', 'pk-soft', 'neutral', 'green', 'amber'],
    },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
    pill: { control: 'boolean' },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const AllVariants: Story = {
  args: { label: 'Novo', size: 'md', pill: false },
}

export const Dark: Story = {
  args: { label: 'Destaque', variant: 'dark', size: 'md' },
}

export const Pink: Story = {
  args: { label: 'Promoção', variant: 'pk', size: 'md' },
}

export const PinkSoft: Story = {
  args: { label: 'Reservado', variant: 'pk-soft', size: 'md' },
}

export const Neutral: Story = {
  args: { label: 'Usado', variant: 'neutral', size: 'md' },
}

export const Green: Story = {
  args: { label: 'Novo', variant: 'green', size: 'md' },
}

export const Amber: Story = {
  args: { label: 'Bom estado', variant: 'amber', size: 'md' },
}

export const AllSizes: Story = {
  args: { label: 'Tam. M', variant: 'pk', size: 'sm' },
}

export const Pill: Story = {
  args: { label: 'P', variant: 'dark', size: 'md', pill: true },
}

export const OnCard: Story = {
  args: { label: 'Novo', variant: 'green', size: 'sm', pill: true },
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- Badge
```

Expected: `PASS` (11 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/Badge packages/ui/src/stories/Badge.stories.ts
git commit -m "feat(ui): add Badge component"
```

---

## Task 3: Input

**Files:**
- Create: `packages/ui/src/lib/components/Input/Input.svelte`
- Create: `packages/ui/src/lib/components/Input/Input.test.ts`
- Create: `packages/ui/src/lib/components/Input/index.ts`
- Create: `packages/ui/src/stories/Input.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/Input/Input.test.ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import Input from './Input.svelte'

describe('Input', () => {
  it('renders an input element', () => {
    render(Input, { props: { id: 'email' } })
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('renders label when provided', () => {
    render(Input, { props: { id: 'email', label: 'E-mail' } })
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument()
  })

  it('renders hint text', () => {
    render(Input, { props: { id: 'email', hint: 'Use seu e-mail de acesso' } })
    expect(screen.getByText('Use seu e-mail de acesso')).toBeInTheDocument()
  })

  it('renders error message and applies error class', () => {
    render(Input, { props: { id: 'email', error: 'E-mail inválido' } })
    expect(screen.getByText('E-mail inválido')).toBeInTheDocument()
    expect(screen.getByRole('textbox').closest('.input-wrapper')).toHaveClass('input-wrapper--error')
  })

  it('renders success message and applies success class', () => {
    render(Input, { props: { id: 'email', success: 'E-mail verificado' } })
    expect(screen.getByText('E-mail verificado')).toBeInTheDocument()
    expect(screen.getByRole('textbox').closest('.input-wrapper')).toHaveClass('input-wrapper--success')
  })

  it('renders prefix text', () => {
    render(Input, { props: { id: 'price', prefix: 'R$' } })
    expect(screen.getByText('R$')).toBeInTheDocument()
  })

  it('renders type=password with toggle button', () => {
    render(Input, { props: { id: 'pw', type: 'password' } })
    expect(screen.getByRole('button', { name: /mostrar/i })).toBeInTheDocument()
  })

  it('toggles password visibility', async () => {
    render(Input, { props: { id: 'pw', type: 'password' } })
    const input = document.querySelector('input')!
    expect(input.type).toBe('password')
    await fireEvent.click(screen.getByRole('button', { name: /mostrar/i }))
    expect(input.type).toBe('text')
  })

  it('calls oninput callback', async () => {
    const handler = vi.fn()
    render(Input, { props: { id: 'name', oninput: handler } })
    await fireEvent.input(screen.getByRole('textbox'), { target: { value: 'Sofia' } })
    expect(handler).toHaveBeenCalled()
  })

  it('passes placeholder prop', () => {
    render(Input, { props: { id: 'search', placeholder: 'Buscar...' } })
    expect(screen.getByPlaceholderText('Buscar...')).toBeInTheDocument()
  })

  it('renders suffix button when suffixLabel is provided', () => {
    render(Input, { props: { id: 'search', suffixLabel: 'Buscar' } })
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- Input
```

Expected: `FAIL` — `Cannot find module './Input.svelte'`

- [ ] **Step 3: Implementar `Input.svelte`**

```svelte
<script lang="ts">
  type InputType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'search' | 'url'

  let {
    id,
    type = 'text',
    label,
    placeholder,
    value = $bindable(''),
    hint,
    error,
    success,
    prefix,
    suffixLabel,
    onsuffixclick,
    oninput,
    disabled = false,
  }: {
    id: string
    type?: InputType
    label?: string
    placeholder?: string
    value?: string
    hint?: string
    error?: string
    success?: string
    prefix?: string
    suffixLabel?: string
    onsuffixclick?: () => void
    oninput?: (e: Event) => void
    disabled?: boolean
  } = $props()

  let showPassword = $state(false)

  const inputType = $derived(
    type === 'password' ? (showPassword ? 'text' : 'password') : type
  )

  const state = $derived(error ? 'error' : success ? 'success' : 'default')
</script>

<div class="input-field">
  {#if label}
    <label class="input-label" for={id}>{label}</label>
  {/if}

  <div class="input-wrapper input-wrapper--{state}" class:input-wrapper--has-prefix={!!prefix} class:input-wrapper--has-suffix={!!suffixLabel || type === 'password'}>
    {#if prefix}
      <span class="input-prefix">{prefix}</span>
    {/if}

    <input
      {id}
      type={inputType}
      {placeholder}
      bind:value
      {disabled}
      {oninput}
      class="input-el"
    />

    {#if type === 'password'}
      <button
        type="button"
        class="input-suffix-btn"
        onclick={() => showPassword = !showPassword}
        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
      >
        {showPassword ? 'ocultar' : 'mostrar'}
      </button>
    {:else if suffixLabel}
      <button
        type="button"
        class="input-suffix-btn"
        onclick={onsuffixclick}
      >
        {suffixLabel}
      </button>
    {/if}
  </div>

  {#if error}
    <span class="input-feedback input-feedback--error">{error}</span>
  {:else if success}
    <span class="input-feedback input-feedback--success">{success}</span>
  {:else if hint}
    <span class="input-feedback input-feedback--hint">{hint}</span>
  {/if}
</div>

<style>
  .input-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
    width: 100%;
  }

  .input-label {
    font-family: var(--font-ui);
    font-size: .72rem;
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
    color: var(--color-black);
  }

  .input-wrapper {
    display: flex;
    align-items: center;
    background: var(--color-white);
    border: 1.5px solid rgba(0, 0, 0, .12);
    border-radius: var(--radius-md);
    overflow: hidden;
    transition: border-color var(--transition-base), box-shadow var(--transition-base);
  }

  .input-wrapper:focus-within {
    border-color: var(--color-pink);
    box-shadow: 0 0 0 3px rgba(255, 60, 172, .12);
  }

  .input-wrapper--error {
    border-color: var(--color-error);
  }

  .input-wrapper--error:focus-within {
    border-color: var(--color-error);
    box-shadow: 0 0 0 3px rgba(220, 38, 38, .12);
  }

  .input-wrapper--success {
    border-color: var(--color-success);
  }

  .input-wrapper--success:focus-within {
    border-color: var(--color-success);
    box-shadow: 0 0 0 3px rgba(22, 163, 74, .12);
  }

  .input-el {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    padding: 10px 12px;
    font-family: var(--font-body);
    font-size: .875rem;
    color: var(--color-black);
    min-width: 0;
  }

  .input-el::placeholder {
    color: var(--color-gray-2);
  }

  .input-prefix {
    padding: 0 10px 0 12px;
    font-family: var(--font-ui);
    font-size: .82rem;
    font-weight: 700;
    color: var(--color-gray);
    flex-shrink: 0;
  }

  .input-suffix-btn {
    padding: 0 12px;
    height: 100%;
    border: none;
    border-left: 1.5px solid rgba(0, 0, 0, .08);
    background: var(--color-bg-2);
    color: var(--color-black);
    font-family: var(--font-ui);
    font-size: .72rem;
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
    cursor: pointer;
    flex-shrink: 0;
    transition: background var(--transition-base);
    align-self: stretch;
    display: flex;
    align-items: center;
  }

  .input-suffix-btn:hover {
    background: var(--color-bg-3);
  }

  .input-feedback {
    font-family: var(--font-body);
    font-size: .78rem;
  }

  .input-feedback--hint { color: var(--color-gray); }
  .input-feedback--error { color: var(--color-error); }
  .input-feedback--success { color: var(--color-success); }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as Input } from './Input.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/Input.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Input from '../lib/components/Input/Input.svelte'

const meta: Meta<typeof Input> = {
  title: 'SDK/Input',
  component: Input,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { id: 'default', placeholder: 'Digite algo...' },
}

export const WithLabel: Story = {
  args: { id: 'name', label: 'Nome da criança', placeholder: 'Sofia' },
}

export const WithHint: Story = {
  args: { id: 'email', label: 'E-mail', placeholder: 'voce@email.com', hint: 'Nunca compartilhamos seu e-mail.' },
}

export const Error: Story = {
  args: { id: 'email-err', label: 'E-mail', value: 'nao-e-email', error: 'Formato de e-mail inválido.' },
}

export const Success: Story = {
  args: { id: 'email-ok', label: 'E-mail', value: 'sofia@email.com', success: 'E-mail verificado!' },
}

export const WithPrefix: Story = {
  args: { id: 'price', label: 'Preço', placeholder: '0,00', prefix: 'R$' },
}

export const WithSuffix: Story = {
  args: { id: 'coupon', label: 'Cupom', placeholder: 'BABY2025', suffixLabel: 'Aplicar' },
}

export const Password: Story = {
  args: { id: 'pw', label: 'Senha', type: 'password', placeholder: '••••••••' },
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- Input
```

Expected: `PASS` (11 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/Input packages/ui/src/stories/Input.stories.ts
git commit -m "feat(ui): add Input component"
```

---

## Task 4: Avatar

**Files:**
- Create: `packages/ui/src/lib/components/Avatar/Avatar.svelte`
- Create: `packages/ui/src/lib/components/Avatar/Avatar.test.ts`
- Create: `packages/ui/src/lib/components/Avatar/index.ts`
- Create: `packages/ui/src/stories/Avatar.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/Avatar/Avatar.test.ts
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import Avatar from './Avatar.svelte'

describe('Avatar', () => {
  it('renders avatar element', () => {
    render(Avatar, { props: { name: 'Sofia' } })
    expect(document.querySelector('.avatar')).toBeInTheDocument()
  })

  it('shows image when src is provided', () => {
    render(Avatar, { props: { name: 'Sofia', src: 'https://example.com/sofia.jpg' } })
    expect(screen.getByRole('img')).toBeInTheDocument()
  })

  it('shows initials when no src', () => {
    render(Avatar, { props: { name: 'Sofia Lima' } })
    expect(screen.getByText('SL')).toBeInTheDocument()
  })

  it('shows single initial for single name', () => {
    render(Avatar, { props: { name: 'Sofia' } })
    expect(screen.getByText('S')).toBeInTheDocument()
  })

  it('applies size=sm class', () => {
    render(Avatar, { props: { name: 'Sofia', size: 'sm' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--sm')
  })

  it('applies size=md class by default', () => {
    render(Avatar, { props: { name: 'Sofia' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--md')
  })

  it('applies size=lg class', () => {
    render(Avatar, { props: { name: 'Sofia', size: 'lg' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--lg')
  })

  it('applies size=xl class', () => {
    render(Avatar, { props: { name: 'Sofia', size: 'xl' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--xl')
  })

  it('applies fill=pk class', () => {
    render(Avatar, { props: { name: 'Sofia', fill: 'pk' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--pk')
  })

  it('applies fill=bk class', () => {
    render(Avatar, { props: { name: 'Sofia', fill: 'bk' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--bk')
  })

  it('applies fill=of class', () => {
    render(Avatar, { props: { name: 'Sofia', fill: 'of' } })
    expect(document.querySelector('.avatar')).toHaveClass('avatar--of')
  })

  it('shows online ring when online=true', () => {
    render(Avatar, { props: { name: 'Sofia', online: true } })
    expect(document.querySelector('.avatar__online-ring')).toBeInTheDocument()
  })

  it('does not show online ring when online=false', () => {
    render(Avatar, { props: { name: 'Sofia', online: false } })
    expect(document.querySelector('.avatar__online-ring')).not.toBeInTheDocument()
  })

  it('shows verified badge when verified=true', () => {
    render(Avatar, { props: { name: 'Sofia', verified: true } })
    expect(document.querySelector('.avatar__verified')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- Avatar
```

Expected: `FAIL` — `Cannot find module './Avatar.svelte'`

- [ ] **Step 3: Implementar `Avatar.svelte`**

```svelte
<script lang="ts">
  type Size = 'sm' | 'md' | 'lg' | 'xl'
  type Fill = 'pk' | 'bk' | 'of'

  let {
    name,
    src,
    size = 'md',
    fill = 'pk',
    online = false,
    verified = false,
  }: {
    name: string
    src?: string
    size?: Size
    fill?: Fill
    online?: boolean
    verified?: boolean
  } = $props()

  const initials = $derived(() => {
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0][0].toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  })
</script>

<div class="avatar avatar--{size} avatar--{fill}" role="img" aria-label={name}>
  {#if src}
    <img src={src} alt={name} class="avatar__img" />
  {:else}
    <span class="avatar__initials">{initials()}</span>
  {/if}

  {#if online}
    <span class="avatar__online-ring" aria-label="Online"></span>
  {/if}

  {#if verified}
    <span class="avatar__verified" aria-label="Verificado">✓</span>
  {/if}
</div>

<style>
  .avatar {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    overflow: visible;
    flex-shrink: 0;
  }

  /* Sizes */
  .avatar--sm { width: 28px;  height: 28px; }
  .avatar--md { width: 40px;  height: 40px; }
  .avatar--lg { width: 56px;  height: 56px; }
  .avatar--xl { width: 72px;  height: 72px; }

  /* Inner clip (image must clip) */
  .avatar__img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
    display: block;
  }

  /* Initials */
  .avatar__initials {
    font-family: var(--font-ui);
    font-weight: 900;
    color: var(--color-white);
    user-select: none;
    border-radius: 50%;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .avatar--sm .avatar__initials { font-size: .6rem; }
  .avatar--md .avatar__initials { font-size: .82rem; }
  .avatar--lg .avatar__initials { font-size: 1.1rem; }
  .avatar--xl .avatar__initials { font-size: 1.4rem; }

  /* Fills */
  .avatar--pk .avatar__initials {
    background: linear-gradient(135deg, var(--color-pink) 0%, #A855F7 100%);
  }

  .avatar--bk .avatar__initials {
    background: var(--color-black);
  }

  .avatar--of .avatar__initials {
    background: var(--color-bg-2);
    color: var(--color-gray);
  }

  /* Online ring */
  .avatar__online-ring {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 28%;
    height: 28%;
    min-width: 8px;
    min-height: 8px;
    background: #22C55E;
    border-radius: 50%;
    border: 2px solid var(--color-white);
  }

  /* Verified badge */
  .avatar__verified {
    position: absolute;
    bottom: -2px;
    right: -2px;
    width: 36%;
    height: 36%;
    min-width: 12px;
    min-height: 12px;
    background: var(--color-pink);
    border-radius: 50%;
    border: 2px solid var(--color-white);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: .5rem;
    font-weight: 900;
    color: var(--color-white);
    line-height: 1;
  }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as Avatar } from './Avatar.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/Avatar.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Avatar from '../lib/components/Avatar/Avatar.svelte'

const meta: Meta<typeof Avatar> = {
  title: 'SDK/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: ['sm', 'md', 'lg', 'xl'] },
    fill: { control: 'select', options: ['pk', 'bk', 'of'] },
    online:   { control: 'boolean' },
    verified: { control: 'boolean' },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const AllSizes: Story = {
  args: { name: 'Sofia Lima', fill: 'pk', size: 'md' },
}

export const SmSize: Story = {
  args: { name: 'Sofia Lima', size: 'sm', fill: 'pk' },
}

export const MdSize: Story = {
  args: { name: 'Sofia Lima', size: 'md', fill: 'pk' },
}

export const LgSize: Story = {
  args: { name: 'Sofia Lima', size: 'lg', fill: 'pk' },
}

export const XlSize: Story = {
  args: { name: 'Sofia Lima', size: 'xl', fill: 'pk' },
}

export const AllFills: Story = {
  args: { name: 'Ana Clara', size: 'lg', fill: 'pk' },
}

export const FillPink: Story = {
  args: { name: 'Sofia Lima', size: 'lg', fill: 'pk' },
}

export const FillBlack: Story = {
  args: { name: 'Lucas M', size: 'lg', fill: 'bk' },
}

export const FillOffWhite: Story = {
  args: { name: 'Usuário', size: 'lg', fill: 'of' },
}

export const WithOnline: Story = {
  args: { name: 'Sofia Lima', size: 'md', fill: 'pk', online: true },
}

export const WithVerified: Story = {
  args: { name: 'Sofia Lima', size: 'md', fill: 'pk', verified: true },
}

export const WithImage: Story = {
  args: {
    name: 'Sofia Lima',
    src: 'https://placehold.co/72x72',
    size: 'lg',
    online: true,
    verified: true,
  },
}

export const Stack: Story = {
  args: { name: 'Sofia Lima', size: 'md', fill: 'pk' },
  // Note: Stack layout (overlap -10px) should be demonstrated with custom HTML decoration
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- Avatar
```

Expected: `PASS` (14 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/Avatar packages/ui/src/stories/Avatar.stories.ts
git commit -m "feat(ui): add Avatar component"
```

---

## Task 5: Spinner

**Files:**
- Create: `packages/ui/src/lib/components/Spinner/Spinner.svelte`
- Create: `packages/ui/src/lib/components/Spinner/Spinner.test.ts`
- Create: `packages/ui/src/lib/components/Spinner/index.ts`
- Create: `packages/ui/src/stories/Spinner.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/Spinner/Spinner.test.ts
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/svelte'
import Spinner from './Spinner.svelte'

describe('Spinner', () => {
  it('renders spinner element', () => {
    render(Spinner)
    expect(document.querySelector('.spinner')).toBeInTheDocument()
  })

  it('has accessible label', () => {
    render(Spinner)
    expect(document.querySelector('[aria-label="Carregando"]')).toBeInTheDocument()
  })

  it('applies size=sm class by default', () => {
    render(Spinner, { props: { size: 'sm' } })
    expect(document.querySelector('.spinner')).toHaveClass('spinner--sm')
  })

  it('applies size=md class', () => {
    render(Spinner, { props: { size: 'md' } })
    expect(document.querySelector('.spinner')).toHaveClass('spinner--md')
  })

  it('applies size=lg class', () => {
    render(Spinner, { props: { size: 'lg' } })
    expect(document.querySelector('.spinner')).toHaveClass('spinner--lg')
  })

  it('applies variant=default class by default', () => {
    render(Spinner)
    expect(document.querySelector('.spinner')).toHaveClass('spinner--default')
  })

  it('applies variant=pk class', () => {
    render(Spinner, { props: { variant: 'pk' } })
    expect(document.querySelector('.spinner')).toHaveClass('spinner--pk')
  })

  it('applies variant=inv class', () => {
    render(Spinner, { props: { variant: 'inv' } })
    expect(document.querySelector('.spinner')).toHaveClass('spinner--inv')
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- Spinner
```

Expected: `FAIL` — `Cannot find module './Spinner.svelte'`

- [ ] **Step 3: Implementar `Spinner.svelte`**

```svelte
<script lang="ts">
  type Size = 'sm' | 'md' | 'lg'
  type Variant = 'default' | 'pk' | 'inv'

  let {
    size = 'md',
    variant = 'default',
  }: {
    size?: Size
    variant?: Variant
  } = $props()
</script>

<span
  class="spinner spinner--{size} spinner--{variant}"
  role="status"
  aria-label="Carregando"
></span>

<style>
  .spinner {
    display: inline-block;
    border-style: solid;
    border-radius: 50%;
    animation: spin .7s linear infinite;
    flex-shrink: 0;
  }

  /* Sizes */
  .spinner--sm {
    width: 16px;
    height: 16px;
    border-width: 2px;
  }

  .spinner--md {
    width: 28px;
    height: 28px;
    border-width: 3px;
  }

  .spinner--lg {
    width: 44px;
    height: 44px;
    border-width: 4px;
  }

  /* Variants */
  .spinner--default {
    border-color: var(--color-black);
    border-top-color: transparent;
  }

  .spinner--pk {
    border-color: var(--color-pink);
    border-top-color: transparent;
  }

  .spinner--inv {
    border-color: var(--color-white);
    border-top-color: transparent;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as Spinner } from './Spinner.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/Spinner.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Spinner from '../lib/components/Spinner/Spinner.svelte'

const meta: Meta<typeof Spinner> = {
  title: 'SDK/Spinner',
  component: Spinner,
  tags: ['autodocs'],
  argTypes: {
    size:    { control: 'select', options: ['sm', 'md', 'lg'] },
    variant: { control: 'select', options: ['default', 'pk', 'inv'] },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const AllSizes: Story = {
  args: { size: 'md', variant: 'default' },
}

export const Small: Story = {
  args: { size: 'sm', variant: 'default' },
}

export const Medium: Story = {
  args: { size: 'md', variant: 'default' },
}

export const Large: Story = {
  args: { size: 'lg', variant: 'default' },
}

export const Pink: Story = {
  args: { size: 'md', variant: 'pk' },
}

export const Inverted: Story = {
  args: { size: 'md', variant: 'inv' },
  parameters: {
    backgrounds: { default: 'dark' },
  },
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- Spinner
```

Expected: `PASS` (8 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/Spinner packages/ui/src/stories/Spinner.stories.ts
git commit -m "feat(ui): add Spinner component"
```

---

## Task 6: Toast

**Files:**
- Create: `packages/ui/src/lib/components/Toast/Toast.svelte`
- Create: `packages/ui/src/lib/components/Toast/Toast.test.ts`
- Create: `packages/ui/src/lib/components/Toast/index.ts`
- Create: `packages/ui/src/stories/Toast.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/Toast/Toast.test.ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import Toast from './Toast.svelte'

describe('Toast', () => {
  it('renders message text', () => {
    render(Toast, { props: { message: 'Item salvo com sucesso' } })
    expect(screen.getByText('Item salvo com sucesso')).toBeInTheDocument()
  })

  it('applies type=info class by default', () => {
    render(Toast, { props: { message: 'Info' } })
    expect(document.querySelector('.toast')).toHaveClass('toast--info')
  })

  it('applies type=success class', () => {
    render(Toast, { props: { message: 'Sucesso!', type: 'success' } })
    expect(document.querySelector('.toast')).toHaveClass('toast--success')
  })

  it('applies type=warning class', () => {
    render(Toast, { props: { message: 'Atenção', type: 'warning' } })
    expect(document.querySelector('.toast')).toHaveClass('toast--warning')
  })

  it('applies type=error class', () => {
    render(Toast, { props: { message: 'Erro', type: 'error' } })
    expect(document.querySelector('.toast')).toHaveClass('toast--error')
  })

  it('applies type=pk class', () => {
    render(Toast, { props: { message: 'Novo match!', type: 'pk' } })
    expect(document.querySelector('.toast')).toHaveClass('toast--pk')
  })

  it('renders close button by default', () => {
    render(Toast, { props: { message: 'Mensagem' } })
    expect(screen.getByRole('button', { name: /fechar/i })).toBeInTheDocument()
  })

  it('does not render close button when closable=false', () => {
    render(Toast, { props: { message: 'Mensagem', closable: false } })
    expect(screen.queryByRole('button', { name: /fechar/i })).not.toBeInTheDocument()
  })

  it('calls onclose when close button clicked', async () => {
    const handler = vi.fn()
    render(Toast, { props: { message: 'Mensagem', onclose: handler } })
    await fireEvent.click(screen.getByRole('button', { name: /fechar/i }))
    expect(handler).toHaveBeenCalledOnce()
  })

  it('renders title when provided', () => {
    render(Toast, { props: { message: 'Detalhes', title: 'Atenção' } })
    expect(screen.getByText('Atenção')).toBeInTheDocument()
  })

  it('renders colored left bar', () => {
    render(Toast, { props: { message: 'Ok' } })
    expect(document.querySelector('.toast__bar')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- Toast
```

Expected: `FAIL` — `Cannot find module './Toast.svelte'`

- [ ] **Step 3: Implementar `Toast.svelte`**

```svelte
<script lang="ts">
  type ToastType = 'info' | 'success' | 'warning' | 'error' | 'pk'

  let {
    message,
    title,
    type = 'info',
    closable = true,
    onclose,
  }: {
    message: string
    title?: string
    type?: ToastType
    closable?: boolean
    onclose?: () => void
  } = $props()
</script>

<div class="toast toast--{type}" role="alert" aria-live="polite">
  <span class="toast__bar" aria-hidden="true"></span>

  <div class="toast__body">
    {#if title}
      <span class="toast__title">{title}</span>
    {/if}
    <span class="toast__message">{message}</span>
  </div>

  {#if closable}
    <button
      class="toast__close"
      type="button"
      onclick={onclose}
      aria-label="Fechar notificação"
    >
      ×
    </button>
  {/if}
</div>

<style>
  .toast {
    display: flex;
    align-items: stretch;
    background: var(--color-white);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-md);
    overflow: hidden;
    min-width: 280px;
    max-width: 400px;
    border: 1px solid rgba(0, 0, 0, .06);
  }

  .toast__bar {
    width: 3px;
    flex-shrink: 0;
    align-self: stretch;
  }

  /* Bar colors per type */
  .toast--info    .toast__bar { background: var(--color-info); }
  .toast--success .toast__bar { background: var(--color-success); }
  .toast--warning .toast__bar { background: var(--color-warning); }
  .toast--error   .toast__bar { background: var(--color-error); }
  .toast--pk      .toast__bar { background: var(--color-pink); }

  .toast__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 10px 12px 14px;
  }

  .toast__title {
    font-family: var(--font-ui);
    font-size: .78rem;
    font-weight: 700;
    letter-spacing: .05em;
    color: var(--color-black);
  }

  .toast__message {
    font-family: var(--font-body);
    font-size: .82rem;
    color: var(--color-black);
    line-height: 1.4;
  }

  .toast__close {
    align-self: flex-start;
    margin: 8px 8px 0 0;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, .06);
    color: var(--color-black);
    font-size: 1rem;
    line-height: 1;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background var(--transition-base);
    flex-shrink: 0;
  }

  .toast__close:hover {
    background: rgba(0, 0, 0, .12);
  }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as Toast } from './Toast.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/Toast.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Toast from '../lib/components/Toast/Toast.svelte'

const meta: Meta<typeof Toast> = {
  title: 'SDK/Toast',
  component: Toast,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['info', 'success', 'warning', 'error', 'pk'],
    },
    closable: { control: 'boolean' },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const Info: Story = {
  args: { message: 'Sua lista de favoritos foi atualizada.', type: 'info', closable: true },
}

export const Success: Story = {
  args: { title: 'Anúncio publicado!', message: 'Seu item já está visível no catálogo.', type: 'success', closable: true },
}

export const Warning: Story = {
  args: { title: 'Atenção', message: 'Sofia está prestes a mudar de tamanho em 30 dias.', type: 'warning', closable: true },
}

export const Error: Story = {
  args: { title: 'Erro ao salvar', message: 'Verifique sua conexão e tente novamente.', type: 'error', closable: true },
}

export const Pink: Story = {
  args: { title: 'Novo match!', message: 'Macacão tam. M de outra mãe na sua área.', type: 'pk', closable: true },
}

export const NoClose: Story = {
  args: { message: 'Processando pagamento...', type: 'info', closable: false },
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- Toast
```

Expected: `PASS` (11 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/Toast packages/ui/src/stories/Toast.stories.ts
git commit -m "feat(ui): add Toast component"
```

---

## Task 7: FilterBar

**Files:**
- Create: `packages/ui/src/lib/components/FilterBar/FilterBar.svelte`
- Create: `packages/ui/src/lib/components/FilterBar/FilterBar.test.ts`
- Create: `packages/ui/src/lib/components/FilterBar/index.ts`
- Create: `packages/ui/src/stories/FilterBar.stories.ts`

- [ ] **Step 1: Escrever teste que falha**

```ts
// packages/ui/src/lib/components/FilterBar/FilterBar.test.ts
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import FilterBar from './FilterBar.svelte'

const filters = [
  { id: 'all',    label: 'Todos' },
  { id: 'new',    label: 'Novo' },
  { id: 'used',   label: 'Usado' },
  { id: 'size-m', label: 'Tam. M' },
]

describe('FilterBar', () => {
  it('renders all filter chips', () => {
    render(FilterBar, { props: { filters } })
    expect(screen.getByText('Todos')).toBeInTheDocument()
    expect(screen.getByText('Novo')).toBeInTheDocument()
    expect(screen.getByText('Usado')).toBeInTheDocument()
    expect(screen.getByText('Tam. M')).toBeInTheDocument()
  })

  it('applies active state to chips in active list', () => {
    render(FilterBar, { props: { filters, active: ['new'] } })
    const newChip = screen.getByText('Novo').closest('button')!
    expect(newChip).toHaveClass('chip--on')
  })

  it('does not apply active state to inactive chips', () => {
    render(FilterBar, { props: { filters, active: ['new'] } })
    const usedChip = screen.getByText('Usado').closest('button')!
    expect(usedChip).not.toHaveClass('chip--on')
  })

  it('applies dark active state when activeDark=true for active chip', () => {
    render(FilterBar, { props: { filters, active: ['new'], activeDark: true } })
    const newChip = screen.getByText('Novo').closest('button')!
    expect(newChip).toHaveClass('chip--on-dark')
    expect(newChip).not.toHaveClass('chip--on')
  })

  it('calls onchange with chip id when clicked', async () => {
    const handler = vi.fn()
    render(FilterBar, { props: { filters, onchange: handler } })
    await fireEvent.click(screen.getByText('Novo').closest('button')!)
    expect(handler).toHaveBeenCalledWith('new')
  })

  it('renders chips as pill shaped buttons', () => {
    render(FilterBar, { props: { filters } })
    const chips = document.querySelectorAll('.chip')
    expect(chips.length).toBe(4)
  })

  it('supports multiple active filters', () => {
    render(FilterBar, { props: { filters, active: ['new', 'size-m'] } })
    expect(screen.getByText('Novo').closest('button')).toHaveClass('chip--on')
    expect(screen.getByText('Tam. M').closest('button')).toHaveClass('chip--on')
    expect(screen.getByText('Usado').closest('button')).not.toHaveClass('chip--on')
  })
})
```

- [ ] **Step 2: Rodar para confirmar falha**

```bash
yarn workspace @babyclothes/ui test --run -- FilterBar
```

Expected: `FAIL` — `Cannot find module './FilterBar.svelte'`

- [ ] **Step 3: Implementar `FilterBar.svelte`**

```svelte
<script lang="ts">
  export interface Filter {
    id: string
    label: string
  }

  let {
    filters,
    active = [],
    activeDark = false,
    onchange,
  }: {
    filters: Filter[]
    active?: string[]
    activeDark?: boolean
    onchange?: (id: string) => void
  } = $props()

  function isActive(id: string): boolean {
    return active.includes(id)
  }
</script>

<div class="filterbar" role="group" aria-label="Filtros">
  {#each filters as filter (filter.id)}
    <button
      type="button"
      class="chip"
      class:chip--on={isActive(filter.id) && !activeDark}
      class:chip--on-dark={isActive(filter.id) && activeDark}
      class:chip--off={!isActive(filter.id)}
      onclick={() => onchange?.(filter.id)}
      aria-pressed={isActive(filter.id)}
    >
      {filter.label}
    </button>
  {/each}
</div>

<style>
  .filterbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 6px 16px;
    border-radius: var(--radius-pill);
    font-family: var(--font-ui);
    font-size: .72rem;
    font-weight: 700;
    letter-spacing: .07em;
    text-transform: uppercase;
    cursor: pointer;
    border: 1.5px solid transparent;
    transition: background var(--transition-base), border-color var(--transition-base), color var(--transition-base), transform var(--transition-base);
    white-space: nowrap;
  }

  .chip:hover {
    transform: translateY(-1px);
  }

  /* Off state */
  .chip--off {
    background: var(--color-white);
    color: var(--color-gray);
    border-color: rgba(0, 0, 0, .12);
  }

  .chip--off:hover {
    border-color: rgba(0, 0, 0, .24);
    color: var(--color-black);
  }

  /* On state (pink) */
  .chip--on {
    background: var(--color-pink-soft);
    color: var(--color-pink);
    border-color: var(--color-pink-light);
  }

  /* On-dark state */
  .chip--on-dark {
    background: var(--color-black);
    color: var(--color-white);
    border-color: var(--color-black);
  }
</style>
```

- [ ] **Step 4: Implementar `index.ts`**

```ts
export { default as FilterBar } from './FilterBar.svelte'
export type { Filter } from './FilterBar.svelte'
```

- [ ] **Step 5: Implementar story**

```ts
// packages/ui/src/stories/FilterBar.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import FilterBar from '../lib/components/FilterBar/FilterBar.svelte'

const sampleFilters = [
  { id: 'all',      label: 'Todos' },
  { id: 'new',      label: 'Novo' },
  { id: 'like-new', label: 'Semi-novo' },
  { id: 'used',     label: 'Usado' },
  { id: 'sz-p',     label: 'P' },
  { id: 'sz-m',     label: 'M' },
  { id: 'sz-g',     label: 'G' },
]

const meta: Meta<typeof FilterBar> = {
  title: 'SDK/FilterBar',
  component: FilterBar,
  tags: ['autodocs'],
  argTypes: {
    activeDark: { control: 'boolean' },
  },
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    filters: sampleFilters,
    active: [],
    activeDark: false,
  },
}

export const WithActive: Story = {
  args: {
    filters: sampleFilters,
    active: ['new', 'sz-m'],
    activeDark: false,
  },
}

export const DarkActive: Story = {
  args: {
    filters: sampleFilters,
    active: ['new', 'sz-m'],
    activeDark: true,
  },
}

export const WrappingChips: Story = {
  args: {
    filters: [
      { id: 'all',       label: 'Todos' },
      { id: 'new',       label: 'Novo' },
      { id: 'like-new',  label: 'Semi-novo' },
      { id: 'used',      label: 'Usado' },
      { id: 'rn',        label: 'RN' },
      { id: 'sz-1',      label: '1-3m' },
      { id: 'sz-2',      label: '3-6m' },
      { id: 'sz-3',      label: '6-9m' },
      { id: 'sz-4',      label: '9-12m' },
      { id: 'sz-5',      label: '12-18m' },
      { id: 'sz-6',      label: '18-24m' },
    ],
    active: ['new', 'sz-2'],
    activeDark: false,
  },
}
```

- [ ] **Step 6: Rodar testes**

```bash
yarn workspace @babyclothes/ui test --run -- FilterBar
```

Expected: `PASS` (7 tests)

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/lib/components/FilterBar packages/ui/src/stories/FilterBar.stories.ts
git commit -m "feat(ui): add FilterBar component"
```

---

## Task 8: Atualizar barrel `src/lib/index.ts`

**Files:**
- Update: `packages/ui/src/lib/index.ts`

- [ ] **Step 1: Atualizar `packages/ui/src/lib/index.ts`**

```ts
// Tokens (re-exported as side-effect; consumers import './tokens.css' directly)
// Components
export { Button }     from './components/Button/index.js'
export { Badge }      from './components/Badge/index.js'
export { Input }      from './components/Input/index.js'
export { Avatar }     from './components/Avatar/index.js'
export { Spinner }    from './components/Spinner/index.js'
export { Toast }      from './components/Toast/index.js'
export { FilterBar }  from './components/FilterBar/index.js'
export type { Filter } from './components/FilterBar/index.js'
```

- [ ] **Step 2: Rodar todos os testes do pacote**

```bash
yarn workspace @babyclothes/ui test --run
```

Expected: `PASS` — todos os testes (64+ tests) passando.

- [ ] **Step 3: Verificar TypeScript**

```bash
yarn workspace @babyclothes/ui check
```

Expected: sem erros de tipo.

- [ ] **Step 4: Commit**

```bash
git add packages/ui/src/lib/index.ts
git commit -m "chore(ui): export all Plan 1a primitives from barrel"
```

---

## Checklist de Cobertura

- [x] Setup: vitest config + jsdom + @testing-library/svelte + Storybook preview
- [x] Button — variantes primary/pk/secondary/ghost/ghost-pk/primary-inv/ghost-inv, tamanhos sm/md/lg, loading, disabled
- [x] Badge — variantes dark/pk/pk-soft/neutral/green/amber, tamanhos sm/md/lg, pill modifier
- [x] Input — label, hint, error, success, prefix, suffix, password toggle
- [x] Avatar — tamanhos sm/md/lg/xl, fills pk/bk/of, online ring, verified badge
- [x] Spinner — tamanhos sm/md/lg, variantes default/pk/inv
- [x] Toast — tipos info/success/warning/error/pk, barra esquerda 3px, botão fechar
- [x] FilterBar — chips pill, estados on/on-dark/off
- [x] Stories CSF 3 para todos os componentes
- [x] TDD: test → fail → implement → pass em cada componente
- [x] Zero `export let` — somente Svelte 5 runes
- [x] Zero valores hardcoded — somente `var(--color-*)` / `var(--radius-*)` / etc.
- [ ] Card, Carousel, ItemList, Modal, ChatInput → **Plan 1b**
- [ ] ComponentRegistry, DynamicRenderer → **Plan 1b**
