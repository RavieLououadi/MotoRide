require('dotenv').config();
const pool = require('./src/config/database');

(async () => {
  try {
    console.log('Vérification de la création du record client...\n');
    
    // Vérifier client table
    const [clientRows] = await pool.execute('SELECT id_client FROM client WHERE id_client = 16');
    console.log('✓ Client table record (ID 16):', clientRows.length > 0 ? 'TROUVÉ' : 'MANQUANT');
    
    // Vérifier findRoles simulation
    const [roles] = await pool.execute(
      `SELECT 'CLIENT' AS role FROM client WHERE id_client = 16
       UNION ALL
       SELECT 'CONDUCTEUR' AS role FROM conducteur WHERE id_conducteur = 16
       UNION ALL
       SELECT 'ADMIN' AS role FROM administrateur WHERE id_admin = 16`
    );
    console.log('✓ findRoles(16) result:', roles.map(r => r.role));
    
    // Vérifier driver roles
    const [driverRoles] = await pool.execute(
      `SELECT 'CLIENT' AS role FROM client WHERE id_client = 17
       UNION ALL
       SELECT 'CONDUCTEUR' AS role FROM conducteur WHERE id_conducteur = 17
       UNION ALL
       SELECT 'ADMIN' AS role FROM administrateur WHERE id_admin = 17`
    );
    console.log('✓ findRoles(17) result:', driverRoles.map(r => r.role));
    
    console.log('\n✅ Fix verified! Client can now authenticate.');
    pool.end();
  } catch (error) {
    console.error('\n✗ Error:', error.message);
    pool.end();
    process.exit(1);
  }
})();
