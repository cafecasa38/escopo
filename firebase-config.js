// Configuração da sincronização (Firebase): o mesmo projeto do ARSENAL, "arsenal-2755a".
// Os casos do ESCOPO ficam em users/{uid}/escopo, separados dos dados do ARSENAL.
// Esses valores NÃO são senha: identificam o projeto e podem ficar públicos.
// Quem protege os dados são o login e as regras do Firestore.
// Para desligar a sincronização, troque o bloco por: export const firebaseConfig = null;
export const firebaseConfig = {
  apiKey: 'AIzaSyDkAJlgUElJWy-7hkBVlmLaltGNH7BQXZQ',
  authDomain: 'arsenal-2755a.firebaseapp.com',
  projectId: 'arsenal-2755a',
  storageBucket: 'arsenal-2755a.firebasestorage.app',
  messagingSenderId: '57195757975',
  appId: '1:57195757975:web:d419e0f5409011698704d2',
};
