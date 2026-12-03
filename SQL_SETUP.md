# Configuração do Banco de Dados (Supabase)

Para habilitar todas as funcionalidades unificadas da loja Desktop, Mobile, Orçamentos 3D, Portfólio, Carrinho persistente e Painel Admin/ERP, execute os scripts abaixo no **SQL Editor** do seu projeto Supabase:

## 1. Migração Principal Unificada

Execute o conteúdo completo do arquivo **`supabase_migration_unified_am3d.sql`** no SQL Editor do Supabase. Esse script realiza de forma idempotente (`IF NOT EXISTS`):

1. **Categorias (`categories`)**: Adiciona `slug` único, `image_url`, índices e políticas públicas de leitura.
2. **Produtos (`products`)**: Adiciona `sku`, `full_description`, `features`, `material`, `dimensions`, `weight`, `production_deadline`, `promo_price`, `previous_price`, `on_request`, `colors`, `sizes`, `materials`, `accepts_customization`, `customization_instructions`, `in_stock`, `stock_quantity`, `made_to_order`, `out_of_stock`, `is_new`, `is_promo` e `order`.
3. **Custos Internos (`product_costs`)**: Tabela privada acessível exclusivamente pelo administrador para armazenar o custo de produção separado do catálogo público.
4. **Orçamentos 3D (`quotes`)**: Armazena solicitações enviadas em `/orcamento` com código de referência, contato, categoria, quantidade, prazo e caminho do anexo no bucket privado `quote-files`.
5. **Projetos / Portfólio (`projects`)**: Peças personalizadas exibidas em `/projetos` e gerenciadas em `/admin/projetos`.
6. **Pedidos do Site (`orders`)**: Pedidos fechados no `/carrinho` com snapshot de itens, variações, personalização, frete, descontos calculados no servidor e vínculo com `sales`.
7. **Carrinho Persistente (`carts`)**: Persistência por cookie de sessão compartilhada entre Desktop e Mobile.
8. **Configurações (`store_settings`)**: Campos adicionais de personalização **Visual Desktop**, **Visual Mobile** e **Frete / Retirada**.

## 2. Storage Buckets

O script SQL cria automaticamente dois buckets no Supabase Storage:

- **`images`** *(Público)*: Fotos de produtos, categorias, projetos e imagens de capa Desktop/Mobile enviadas via `/api/admin/upload`.
- **`quote-files`** *(Privado)*: Arquivos `.stl`, `.obj`, `.3mf`, `.pdf` e imagens anexadas em `/orcamento`. Apenas o administrador autenticado pode gerar URLs assinadas temporárias em `/api/admin/quotes/file`.

> **Dica de Segurança:** Caso utilize RLS customizado para o administrador, confirme no Supabase SQL Editor que `auth.jwt() ->> 'email'` corresponde ao seu `ADMIN_EMAIL` configurado nas variáveis de ambiente.
