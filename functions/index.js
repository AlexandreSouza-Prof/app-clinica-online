const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

/**
 * Trigger: onClinicaDelete
 * Descrição: Sempre que uma clínica for excluída do Firestore,
 * remove automaticamente o usuário administrador associado do Firebase Auth.
 */
exports.onClinicaDelete = functions.firestore
  .document('clinicas/{clinicaId}')
  .onDelete(async (snap, context) => {
    const data = snap.data();
    const adminId = data.adminId;
    const email = data.email;

    if (!adminId) {
      console.log(`⚠️ Clínica ${context.params.clinicaId} deletada sem adminId associado.`);
      return null;
    }

    try {
      await admin.auth().deleteUser(adminId);
      console.log(`✅ Usuário ${adminId} (${email}) removido do Auth com sucesso.`);
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        console.log(`ℹ️ Usuário ${adminId} já não existia no Auth.`);
      } else {
        console.error(`❌ Erro ao deletar usuário ${adminId}:`, error);
      }
    }

    // Também limpa o perfil do usuário no Firestore se ainda existir
    try {
      await admin.firestore().collection('usuarios').doc(adminId).delete();
      console.log(`✅ Perfil de usuário ${adminId} removido do Firestore.`);
    } catch (error) {
      console.error(`❌ Erro ao deletar perfil do usuário no Firestore:`, error);
    }

    return null;
  });
