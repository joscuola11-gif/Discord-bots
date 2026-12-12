// Carica il file .env se esiste (uso locale). Sull'hosting le variabili sono
// già nell'ambiente e il file non c'è: in quel caso non succede nulla.
// Le variabili già presenti nell'ambiente non vengono sovrascritte.
try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
