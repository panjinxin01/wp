// In-memory user store for demonstration
// In production, this would be replaced with a database
let users = [];
let nextId = 1;

export const createUser = async (userData) => {
  const existingUser = users.find(user => user.email === userData.email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const user = {
    id: nextId++,
    email: userData.email,
    name: userData.name,
    password: userData.password, // This should be hashed
    role: 'user',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  users.push(user);
  return { ...user, password: undefined }; // Don't return password
};

export const findUserByEmail = async (email) => {
  const user = users.find(user => user.email === email);
  return user || null;
};

export const findUserById = async (id) => {
  const user = users.find(user => user.id === parseInt(id));
  return user || null;
};

export const getAllUsers = async () => {
  return users.map(user => ({ ...user, password: undefined }));
};

// Reset function for testing
export const resetUsers = () => {
  users = [];
  nextId = 1;
};