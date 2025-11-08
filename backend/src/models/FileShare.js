import { getPool } from '../db.js';

export class FileShare {
  static async create(data) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      const {
        token,
        fileId,
        ownerId,
        accessLevel = 'private',
        passwordHash = null,
        expiryDate = null,
      } = data;

      const [result] = await connection.execute(
        `INSERT INTO file_shares 
         (token, file_id, owner_id, access_level, password_hash, expiry_date) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [token, fileId, ownerId, accessLevel, passwordHash, expiryDate]
      );

      return {
        id: result.insertId,
        token,
        fileId,
        ownerId,
        accessLevel,
        passwordHash,
        expiryDate,
        hitCount: 0,
        lastAccessed: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } finally {
      connection.release();
    }
  }

  static async findByToken(token) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute('SELECT * FROM file_shares WHERE token = ?', [token]);

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  static async findById(id) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute('SELECT * FROM file_shares WHERE id = ?', [id]);

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  static async findByOwnerId(ownerId) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute(
        `SELECT fs.*, f.filename, f.file_size 
         FROM file_shares fs 
         LEFT JOIN files f ON fs.file_id = f.id 
         WHERE fs.owner_id = ? 
         ORDER BY fs.created_at DESC`,
        [ownerId]
      );

      return rows;
    } finally {
      connection.release();
    }
  }

  static async updateHitCount(id) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        `UPDATE file_shares 
         SET hit_count = hit_count + 1, last_accessed = NOW() 
         WHERE id = ?`,
        [id]
      );
    } finally {
      connection.release();
    }
  }

  static async updateAccessLevel(id, accessLevel) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'UPDATE file_shares SET access_level = ?, updated_at = NOW() WHERE id = ?',
        [accessLevel, id]
      );
    } finally {
      connection.release();
    }
  }

  static async updatePassword(id, passwordHash) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'UPDATE file_shares SET password_hash = ?, updated_at = NOW() WHERE id = ?',
        [passwordHash, id]
      );
    } finally {
      connection.release();
    }
  }

  static async updateExpiry(id, expiryDate) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.execute(
        'UPDATE file_shares SET expiry_date = ?, updated_at = NOW() WHERE id = ?',
        [expiryDate, id]
      );
    } finally {
      connection.release();
    }
  }

  static async delete(id) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.execute('DELETE FROM file_shares WHERE id = ?', [id]);
    } finally {
      connection.release();
    }
  }

  static async isExpired(share) {
    if (!share.expiry_date) {
      return false;
    }
    return new Date(share.expiry_date) < new Date();
  }
}

export class File {
  static async findById(id) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      const [rows] = await connection.execute('SELECT * FROM files WHERE id = ?', [id]);

      return rows.length > 0 ? rows[0] : null;
    } finally {
      connection.release();
    }
  }

  static async create(data) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      const { ownerId, filename, filePath, fileSize, mimeType } = data;

      const [result] = await connection.execute(
        `INSERT INTO files (owner_id, filename, file_path, file_size, mime_type) 
         VALUES (?, ?, ?, ?, ?)`,
        [ownerId, filename, filePath, fileSize, mimeType]
      );

      return {
        id: result.insertId,
        ownerId,
        filename,
        filePath,
        fileSize,
        mimeType,
      };
    } finally {
      connection.release();
    }
  }
}
