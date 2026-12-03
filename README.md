# AM3D Impressões — Plataforma E-commerce & ERP 3D

Sistema completo e independente construído em **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4** e **Supabase**, unificando duas experiências visuais responsivas automáticas no breakpoint **`768px`** sobre a mesma base de dados, rotas, carrinho e painel administrativo.

## Experiências Responsivas

- **Desktop (`>= 768px`)**: Layout claro com foco em vitrine e catálogo web (`DesktopLayout`, `DesktopHeader`, `DesktopHome`, `ProductCard`, `ProductModal`).
- **Mobile (`< 768px`)**: Interface escura estilo aplicativo (`MobileLayout`, `MobileNavigation`, `MobileHome` com `BrandHeader`, `QuickLinks`, `CategoriasDestaque`, `BannerOrcamento` e catálogo em 2 colunas).
- A transição ocorre dinamicamente ao redimensionar a janela sem perder itens do carrinho ou dados preenchidos.

## Configuração Local

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env.local` e preencha suas chaves:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon
   NEXT_PUBLIC_ADMIN_EMAIL=seu-email-admin@gmail.com
   ADMIN_EMAIL=seu-email-admin@gmail.com
   SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
   NEXT_PUBLIC_SITE_URL=https://am3dimpressoes.com.br
   ```

3. Aplique a migração do banco de dados descrita em [`SQL_SETUP.md`](./SQL_SETUP.md).

4. No Supabase Auth (**Authentication → URL Configuration**), adicione as URLs de redirecionamento do OAuth Google:
   - `http://localhost:3000/auth/callback`
   - `https://am3dimpressoes.com.br/auth/callback`

5. Inicie em desenvolvimento ou gere o build de produção:
   ```bash
   npm run dev
   # ou
   npm run build && npm run start
   ```

## Scripts Úteis

- `npm run lint`: Verificação estática ESLint/Next.
- `npm test`: Executa a suíte de segurança em `tests/security.test.mjs`.
