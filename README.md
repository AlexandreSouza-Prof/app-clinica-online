# Clinic CRM & Marketing Studio

Um sistema completo de CRM (Customer Relationship Management) e Estúdio de Marketing, projetado especificamente para clínicas de estética. O sistema opera no modelo SaaS (Multi-tenant), permitindo que múltiplas clínicas gerenciem seus pacientes, agendamentos, prontuários fotográficos e campanhas de marketing em um único ecossistema seguro.

---

## ✨ Principais Funcionalidades

### 👥 Gestão de Pacientes & Prontuários
- **Cadastro Completo:** Gestão detalhada de dados dos pacientes, incluindo anamnese clínica, dados biométricos, endereço e termo de consentimento LGPD.
- **Histórico Clínico (Sessões):** Registro imutável de sessões clínicas, garantindo a integridade do histórico médico. Sessões são bloqueadas para edição após serem salvas.
- **Galeria de Imagens com Carrossel:** Upload e organização de fotos (Antes/Depois) e vídeos vinculados a cada sessão, com visualização em carrossel e lightbox.
- **Paginação e Visualização:** Listagem de prontuários com paginação configurável (5/10/20/50/Todos) e modos de exibição em lista ou grade.
- **Editor de Privacidade Integrado:** Ferramenta para anonimizar o rosto dos pacientes (efeito pixelado) diretamente no navegador antes do upload, protegendo a identidade. Suporta múltiplas áreas de blur por imagem.

### 💰 Módulo Financeiro
- **Catálogo de Serviços (CRUD):** Gestão completa do catálogo de procedimentos da clínica, com nome, preço e quantidade de sessões por pacote.
- **Venda de Pacotes:** Registro de vendas de pacotes de sessões vinculadas a pacientes, com status de pagamento (Pago/Pendente/Cancelado) e controle de parcelas.
- **Formas de Pagamento Customizáveis:** Cadastro e gestão de formas de pagamento aceitas pela clínica (ex.: Pix, Cartão, Dinheiro).
- **Baixa Automática de Sessão:** Ao registrar um atendimento, é possível vincular a sessão a um pacote ativo, que deduz automaticamente uma sessão do saldo restante.
- **Extrato de Receitas:** Visão consolidada das receitas com filtro por período, detalhamento por forma de pagamento e nome do paciente.
- **Histórico de Pacotes:** Separação visual entre pacotes ativos (com saldo) e pacotes concluídos na ficha do paciente.

### 📅 Agenda Inteligente
- **Controle de Consultas:** Interface moderna para visualizar, criar, editar e reagendar horários.
- **Status de Atendimento:** Acompanhamento do ciclo de vida da consulta (Agendado, Confirmado, Em Andamento, Concluído, Cancelado).

### 🎨 Marketing Studio
- **Criação de Artes (Antes/Depois):** Geração automática de colagens e posts para redes sociais com suporte a imagens e vídeos.
- **Edição Touch para Mobile:** Ferramentas de pan e zoom por gestos de toque para enquadramento preciso das mídias no mobile.
- **Temas e Branding Dinâmico:** O sistema aplica automaticamente a identidade visual da clínica (cores, logomarca) nas artes exportadas.
- **Compartilhamento Nativo:** Compartilhamento direto das artes via Web Share API (WhatsApp, Instagram, etc.) ou download do arquivo.

### ⚙️ Administração e Multi-tenant
- **SaaS Multi-Tenant:** Cada clínica opera em seu próprio ambiente (tenant) isolado e seguro.
- **Controle de Quotas por Plano:** Limites customizados de pacientes, sessões e envios de marketing por plano de assinatura.
- **Painel Super Admin:** Visão global para criação e gestão de novas clínicas assinantes, protegido por acesso exclusivo.
- **Navegação Mobile com FAB:** Interface mobile com FAB (Floating Action Button) no estilo Material Design para ação principal de novo agendamento, com menu de navegação inferior otimizado para uso com uma mão.

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Lucide Icons |
| Autenticação | Firebase Authentication |
| Banco de Dados | Firebase Firestore (NoSQL, Multi-tenant) |
| Armazenamento de Mídia | Cloudinary (upload otimizado de imagens e vídeos) |
| Processamento de Imagem | HTML5 Canvas (crop, pixelização, renderização de layouts — client-side) |
| Roteamento | React Router DOM v6 |

---

## 🚀 Como Executar Localmente

**1. Clone o repositório:**
```bash
git clone https://github.com/AlexandreSouza-Prof/clinica-crm.git
cd clinica-crm
```

**2. Instale as dependências:**
```bash
npm install
```

**3. Configuração de Ambiente:**
Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:
```env
VITE_FIREBASE_API_KEY=sua_api_key
VITE_FIREBASE_AUTH_DOMAIN=seu_auth_domain
VITE_FIREBASE_PROJECT_ID=seu_project_id
VITE_FIREBASE_STORAGE_BUCKET=seu_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
VITE_FIREBASE_APP_ID=seu_app_id

VITE_CLOUDINARY_CLOUD_NAME=seu_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=seu_upload_preset
```

**4. Inicie o servidor de desenvolvimento:**
```bash
npm run dev
```

---

## 🏗️ Arquitetura para Desenvolvedores

### Estrutura de Pastas Relevante
```
src/
├── components/
│   ├── ImageEditor.jsx     # Editor de privacidade (pixelização) client-side
│   └── Layout.jsx          # Layout principal com navegação mobile/desktop
├── contexts/
│   └── AuthContext.jsx     # Contexto de autenticação e tenantId
├── hooks/
│   └── useQuota.js         # Hook para verificação de cotas do plano
├── pages/
│   ├── NewSession.jsx      # Registro de atendimento com upload de mídia
│   ├── PatientDetails.jsx  # Ficha completa do paciente (histórico + pacotes)
│   ├── FinancialDashboard.jsx  # Módulo financeiro completo
│   ├── MarketingStudio.jsx     # Estúdio de criação de conteúdo
│   └── SuperAdminDashboard.jsx # Painel administrativo multi-tenant
└── services/
    ├── db.js               # Todas as operações Firestore (CRUD)
    └── cloudinary.js       # Serviço de upload de mídia
```

### Conceitos Importantes

**Multi-tenancy:** Cada documento no Firestore é escopo pelo `tenantId` (ID da clínica no Firebase Auth). **Nunca** faça queries sem filtrar por `tenantId` — consulte sempre `db.js` para os padrões existentes.

**Imutabilidade de Sessões:** Sessões clínicas são salvas com `locked: true`. Não implemente edição de sessões — isso é intencional para garantir integridade do prontuário médico.

**Gerenciamento de Blobs no Mobile:** Ao criar URLs de blob com `URL.createObjectURL()`, revogue-as com `URL.revokeObjectURL()` ao finalizar o uso. O `ImageEditor` e o `NewSession` já implementam esse padrão — siga-o ao adicionar novos fluxos de upload.

**Quotas:** Sempre verifique `hasQuota('recurso')` antes de salvar novos pacientes ou sessões. Consulte o hook `useQuota.js` e o padrão no `NewSession.jsx`.

---

## 🔒 Segurança e Privacidade

- **Isolamento por Tenant:** As Firestore Security Rules garantem que uma clínica jamais acesse dados de outra.
- **Processamento Local:** As operações de pixelização de imagens ocorrem 100% no navegador (client-side via Canvas API), antes de qualquer upload para a nuvem.
- **LGPD:** O sistema registra o aceite do Termo de Consentimento de Uso de Imagem por paciente.

---

## 📋 Changelog Recente

### Correções de Estabilidade Mobile
- **`ImageEditor`:** Adicionado tratamento de erro (`img.onerror`) ao carregar imagens. Caso a imagem não consiga ser decodificada (arquivo corrompido, pressão de memória do dispositivo), o editor fecha automaticamente com mensagem amigável ao invés de travar.
- **`NewSession` + `ImageEditor`:** Implementado `URL.revokeObjectURL()` em todos os pontos de saída do ciclo de vida de fotos (confirmar, cancelar, remover). Evita acúmulo de blobs na RAM em dispositivos com pouca memória durante múltiplos atendimentos consecutivos.

### Módulo Financeiro (v2)
- Implementação completa do catálogo de serviços com CRUD.
- Venda de pacotes com controle de saldo de sessões por paciente.
- Formas de pagamento customizáveis por clínica.
- Extrato de receitas com filtro por período.
- Baixa automática de sessão ao vincular atendimento a pacote ativo.

### UX Mobile
- Navegação inferior com FAB (Floating Action Button) para novo agendamento.
- Ferramentas de edição touch (pan/zoom) no Marketing Studio.
- Carrossel de mídias com paginação na ficha do paciente.
