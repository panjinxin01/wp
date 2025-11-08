import { createUser, findUserByEmail } from '../models/user.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const register = async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Check if user already exists
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return errorResponse(res, new Error('User with this email already exists'), 'Registration failed', 409);
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await createUser({
      email,
      password: hashedPassword,
      name,
    });

    // Generate token
    const token = generateToken({ userId: user.id });

    return successResponse(res, {
      user,
      token,
    }, 'User registered successfully', 201);
  } catch (error) {
    return errorResponse(res, error, 'Registration failed');
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await findUserByEmail(email);
    if (!user) {
      return errorResponse(res, new Error('Invalid credentials'), 'Login failed', 401);
    }

    // Check password
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      return errorResponse(res, new Error('Invalid credentials'), 'Login failed', 401);
    }

    // Generate token
    const token = generateToken({ userId: user.id });

    // Return user without password
    // eslint-disable-next-line no-unused-vars
    const { password: _password, ...userWithoutPassword } = user;

    return successResponse(res, {
      user: userWithoutPassword,
      token,
    }, 'Login successful');
  } catch (error) {
    return errorResponse(res, error, 'Login failed');
  }
};

export const getProfile = async (req, res) => {
  try {
    return successResponse(res, {
      user: req.user,
    }, 'Profile retrieved successfully');
  } catch (error) {
    return errorResponse(res, error, 'Failed to retrieve profile');
  }
};