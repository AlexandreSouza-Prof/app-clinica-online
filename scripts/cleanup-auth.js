/**
 * Script de Limpeza do Firebase Authentication
 * Remove todos os usuários exceto o Super Admin Master.
 * 
 * Como usar:
 *   1. Coloque sua serviceAccountKey.json em scripts/
 *   2. node scripts/cleanup-auth.js
 */

const admin = require('firebase-admin');
const path = require('path');

// E-mail que NUNCA deve ser excluído
const MASTER_EMAIL = 'alexandre.a.souza@gmail.com';

const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');

try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
} catch (error) {
  console.error('\n❌ ERRO: Arquivo "scripts/serviceAccountKey.json" não encontrado.');
  console.log('Por favor, baixe a chave no Firebase Console em:');
  console.log('Configurações do Projeto -> Contas de Serviço -> Gerar nova chave privada\n');
  process.exit(1);
}

async function cleanup() {
  console.log('🔄 Iniciando limpeza de usuários...');
  
  let usersDeleted = 0;
  let nextPageToken;

  do {
    const listUsersResult = await admin.auth().listUsers(1000, nextPageToken);
    const usersToDelete = listUsersResult.users
      .filter(user => user.email !== MASTER_EMAIL)
      .map(user => user.uid);

    if (usersToDelete.length > 0) {
      await admin.auth().deleteUsers(usersToDelete);
      usersDeleted += usersToDelete.length;
      console.log(`  ✅ ${usersToDelete.length} usuários removidos.`);
    }

    nextPageToken = listUsersResult.pageToken;
  } while (nextPageToken);

  console.log(`\n✨ Limpeza concluída! Total de usuários removidos: ${usersDeleted}`);
  console.log(`👑 Super Admin ${MASTER_EMAIL} preservado.`);
  
  process.exit(0);
}

cleanup().catch(err => {
  console.error('❌ Erro fatal:', err);
  process.exit(1);
});
