# Clinica de Estética PWA - Implementation Plan

## Overview
Desenvolvimento de um PWA "Nocode-Friendly" para clínica de estética, centralizando gestão de pacientes, prontuários de sessões e automação de marketing com LGPD.

## Project Type
WEB

## Success Criteria
- Cadastro de pacientes e termos de consentimento funcionais
- Prontuário por sessão com upload direto de fotos para o Firebase Storage
- Engine de Comparação: Filtro automático de rosto (face-api.js), alinhamento, e exportação da montagem (Canvas)
- Postagem automática no Meta (Facebook/Instagram)

## Tech Stack
- Frontend: React (Vite) + Tailwind CSS (Mobile-first, PWA)
- Backend/Storage/Auth: Firebase
- Processamento Imagem: HTML5 Canvas + face-api.js

## File Structure
- `src/components/ImageProcessor.jsx`
- `src/components/SocialShare.jsx`
- `src/pages/PatientsList.jsx`
- `src/pages/PatientDetail.jsx`
- `src/pages/NewSession.jsx`
- `firebase.js`
- `vite.config.js` (PWA setup)

## Task Breakdown

### Task 1: Setup do Projeto e Firebase (Agent: `frontend-specialist`)
**INPUT:** Setup inicial
**OUTPUT:** Vite configurado como PWA, `.env` com Meta/Firebase configurados, e `firebase.js` exportando serviços.
**VERIFY:** `npm run dev` roda, e Firebase App não lança erros.

### Task 2: Firestore Schema & Auth (Agent: `backend-specialist`)
**INPUT:** Schema de Patients e Sessions
**OUTPUT:** Regras do Firestore, hooks para CRUD de pacientes e sessões.
**VERIFY:** Criação de paciente e sessão mock com sucesso.

### Task 3: UI - Prontuário e Cadastro (Agent: `frontend-specialist`)
**INPUT:** Telas e navegação
**OUTPUT:** Telas de lista, detalhes e nova sessão responsivas (mobile first, botões grandes).
**VERIFY:** Componentes renderizam sem quebrar e suportam input mobile de câmera.

### Task 4: Image Processor - Desfoque IA (Agent: `frontend-specialist`)
**INPUT:** face-api.js + Canvas
**OUTPUT:** Componente que aplica o "blur" automático e alinha duas fotos "Antes" e "Depois".
**VERIFY:** Ao enviar fotos, os rostos são borrados e as fotos não tocam no disco local de forma persistente.

### Task 5: Social Share (Agent: `backend-specialist`)
**INPUT:** Imagem gerada no Canvas em Base64/Blob
**OUTPUT:** Integração com Meta Graph API para post.
**VERIFY:** Requisição POST dispara para a API (mock ou sandbox).

## ✅ PHASE X COMPLETE
(A preencher após a implementação)
