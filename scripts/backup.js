/**
 * Script de Backup do Firestore
 * Exporta todos os dados das coleções para um arquivo JSON local.
 * 
 * Como usar:
 *   node scripts/backup.js
 * 
 * Pré-requisito:
 *   npm install firebase-admin (instalar uma vez)
 *   Baixar a Service Account Key do Firebase Console:
 *   Firebase Console → Configurações do Projeto → Contas de Serviço → Gerar nova chave privada
 *   Salvar como scripts/serviceAccountKey.json (NÃO commitar no Git!)
 */

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Inicializa o Firebase Admin
const serviceAccount = require('./serviceAccountKey.json');
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const COLLECTIONS = ['clinicas', 'usuarios', 'pacientes', 'agendamentos', 'sessoes'];

async function backup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupData = { exportedAt: new Date().toISOString(), collections: {} };

  console.log('🔄 Iniciando backup do Firestore...\n');

  for (const colName of COLLECTIONS) {
    const snapshot = await db.collection(colName).get();
    backupData.collections[colName] = {};
    snapshot.forEach(doc => {
      backupData.collections[colName][doc.id] = doc.data();
    });
    console.log(`  ✅ ${colName}: ${snapshot.size} documentos exportados`);
  }

  const outputPath = path.join(__dirname, `backup-${timestamp}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(backupData, null, 2));

  const sizeMB = (fs.statSync(outputPath).size / 1024 / 1024).toFixed(2);
  console.log(`\n✅ Backup concluído!\n📁 Arquivo: ${outputPath}\n📦 Tamanho: ${sizeMB} MB`);

  process.exit(0);
}

backup().catch(err => {
  console.error('❌ Erro no backup:', err);
  process.exit(1);
});
