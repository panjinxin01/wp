export async function up(pool) {
  const connection = await pool.getConnection();

  try {
    // Create users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create files table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS files (
        id INT PRIMARY KEY AUTO_INCREMENT,
        owner_id INT NOT NULL,
        filename VARCHAR(255) NOT NULL,
        file_path VARCHAR(255) NOT NULL,
        file_size BIGINT,
        mime_type VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
        KEY idx_owner (owner_id)
      )
    `);

    // Create file_shares table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS file_shares (
        id INT PRIMARY KEY AUTO_INCREMENT,
        token VARCHAR(255) UNIQUE NOT NULL,
        file_id INT NOT NULL,
        owner_id INT NOT NULL,
        access_level ENUM('public', 'private', 'password') DEFAULT 'private',
        password_hash VARCHAR(255),
        expiry_date DATETIME,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        hit_count INT DEFAULT 0,
        last_accessed DATETIME,
        FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
        KEY idx_token (token),
        KEY idx_owner (owner_id),
        KEY idx_file (file_id)
      )
    `);

    console.log('Tables created successfully');
    connection.release();
  } catch (error) {
    connection.release();
    throw error;
  }
}

export async function down(pool) {
  const connection = await pool.getConnection();

  try {
    await connection.execute('DROP TABLE IF EXISTS file_shares');
    await connection.execute('DROP TABLE IF EXISTS files');
    await connection.execute('DROP TABLE IF EXISTS users');
    console.log('Tables dropped successfully');
    connection.release();
  } catch (error) {
    connection.release();
    throw error;
  }
}
