require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function initializeDatabase() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'qrcode_attendance';

  console.log(`Connecting to MySQL at ${host} as ${user}...`);

  let connection;
  try {
    // Connect without database first to create it
    connection = await mysql.createConnection({
      host,
      user,
      password
    });
    console.log('Successfully connected to MySQL server.');
  } catch (error) {
    console.error('Error connecting to MySQL server:', error.message);
    console.log('\nPlease verify that your MySQL server is running and check the credentials in your .env file.');
    process.exit(1);
  }

  try {
    // Create database
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    console.log(`Database "${database}" verified/created.`);
    
    // Switch to the database
    await connection.query(`USE \`${database}\``);

    // Read and execute schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`schema.sql not found at ${schemaPath}`);
    }

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log(`Loaded schema.sql. File length: ${schemaSql.length} characters.`);
    
    // Split queries by semicolon
    const queries = schemaSql
      .split(';')
      .map(q => q.trim())
      .filter(q => q.length > 0);

    console.log(`Parsed ${queries.length} queries from schema.sql.`);

    console.log('Creating tables...');
    for (const query of queries) {
      if (query.toUpperCase().startsWith('USE')) continue; // Skip USE statements since we handled it
      try {
        console.log(`Executing query: ${query.substring(0, 50)}...`);
        await connection.query(query);
      } catch (qErr) {
        console.error(`Error executing query:\n${query}\nError:`, qErr.message);
        throw qErr;
      }
    }
    console.log('Tables verified/created successfully.');

    // Check if we already have an admin
    const [rows] = await connection.query('SELECT * FROM users WHERE role = "admin" LIMIT 1');
    
    if (rows.length === 0) {
      console.log('No admin found. Seeding default demo accounts...');
      
      const adminPass = await bcrypt.hash('admin123', 10);
      const lecturerPass = await bcrypt.hash('lecturer123', 10);
      const studentPass = await bcrypt.hash('student123', 10);

      await connection.query(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        ['Super Admin', 'admin@attendance.com', adminPass, 'admin']
      );

      await connection.query(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        ['Dr. Smith (Lecturer)', 'lecturer@attendance.com', lecturerPass, 'lecturer']
      );

      await connection.query(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        ['John Doe (Student)', 'student@attendance.com', studentPass, 'student']
      );

      console.log('\n----------------------------------------');
      console.log('DEMO ACCOUNTS CREATED:');
      console.log('1. Admin:');
      console.log('   Email:    admin@attendance.com');
      console.log('   Password: admin123');
      console.log('2. Lecturer:');
      console.log('   Email:    lecturer@attendance.com');
      console.log('   Password: lecturer123');
      console.log('3. Student:');
      console.log('   Email:    student@attendance.com');
      console.log('   Password: student123');
      console.log('----------------------------------------\n');
    } else {
      console.log('Database already has data. Skipping demo account seeding.');
    }

  } catch (error) {
    console.error('Error initializing database structure:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed.');
    }
  }
}

initializeDatabase();
