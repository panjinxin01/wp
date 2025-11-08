/**
 * Example usage of the authentication system
 * This file demonstrates how to use the auth endpoints
 */

import request from 'supertest';
import { app } from '../src/app.js';

const API_URL = 'http://localhost:3000';

// Example user data
const testUser = {
  name: 'John Doe',
  email: 'john@example.com',
  password: 'password123'
};

async function demonstrateAuthFlow() {
  console.log('🔐 Authentication Flow Demonstration\n');

  try {
    // 1. Register a new user
    console.log('1️⃣ Registering new user...');
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    if (registerResponse.status === 201) {
      console.log('✅ Registration successful!');
      console.log('User:', registerResponse.body.data.user.name);
      console.log('Email:', registerResponse.body.data.user.email);
      console.log('Token:', registerResponse.body.data.token.substring(0, 20) + '...');
    } else {
      console.log('❌ Registration failed:', registerResponse.body.message);
      return;
    }

    const token = registerResponse.body.data.token;

    // 2. Login with the same user
    console.log('\n2️⃣ Logging in...');
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });

    if (loginResponse.status === 200) {
      console.log('✅ Login successful!');
      console.log('User:', loginResponse.body.data.user.name);
      console.log('New Token:', loginResponse.body.data.token.substring(0, 20) + '...');
    } else {
      console.log('❌ Login failed:', loginResponse.body.message);
    }

    // 3. Access protected route
    console.log('\n3️⃣ Accessing protected profile route...');
    const profileResponse = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`);

    if (profileResponse.status === 200) {
      console.log('✅ Profile access successful!');
      console.log('User Profile:', profileResponse.body.data.user);
    } else {
      console.log('❌ Profile access failed:', profileResponse.body.message);
    }

    // 4. Demonstrate validation errors
    console.log('\n4️⃣ Testing validation...');
    
    // Invalid email
    const invalidEmailResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jane Doe',
        email: 'invalid-email',
        password: 'password123'
      });

    console.log('Invalid email validation:', invalidEmailResponse.body.message);

    // Short password
    const shortPasswordResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: '123'
      });

    console.log('Short password validation:', shortPasswordResponse.body.message);

    // 5. Demonstrate authentication errors
    console.log('\n5️⃣ Testing authentication errors...');
    
    // No token
    const noTokenResponse = await request(app)
      .get('/api/auth/profile');

    console.log('No token error:', noTokenResponse.body.message);

    // Invalid token
    const invalidTokenResponse = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid-token');

    console.log('Invalid token error:', invalidTokenResponse.body.message);

    console.log('\n🎉 Authentication flow demonstration completed!');

  } catch (error) {
    console.error('❌ Error during demonstration:', error.message);
  }
}

// Run the demonstration if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  demonstrateAuthFlow();
}

export { demonstrateAuthFlow };