const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');
const logger = require('../utils/logger');

class AuthService {
  /**
   * Register a new user
   */
  async register(email, password, fullName) {
    try {
      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .single();

      if (existingUser) {
        return { success: false, error: 'Email already registered' };
      }

      // Create user profile in database
      const { data, error } = await supabase
        .from('profiles')
        .insert([
          {
            email,
            full_name: fullName,
            password_hash: password, // In production, use bcrypt
            role: 'donor',
          },
        ])
        .select('id, email, full_name, role');

      if (error) throw error;

      const user = data[0];
      const token = this.generateToken(user.id, email);

      logger.info('User registered successfully', { userId: user.id, email });

      return {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            fullName: user.full_name,
            role: user.role,
          },
          token,
        },
      };
    } catch (error) {
      logger.error('Error registering user', { email, error: error.message });
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(email, password) {
    try {
      const { data: user, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, password_hash, role')
        .eq('email', email)
        .single();

      if (error || !user) {
        logger.warn('Login attempt with non-existent user', { email });
        return { success: false, error: 'Invalid email or password' };
      }

      // In production, use bcrypt.compare
      if (user.password_hash !== password) {
        logger.warn('Login attempt with wrong password', { email });
        return { success: false, error: 'Invalid email or password' };
      }

      const token = this.generateToken(user.id, email);

      logger.info('User logged in successfully', { userId: user.id, email });

      return {
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            fullName: user.full_name,
            role: user.role,
          },
          token,
        },
      };
    } catch (error) {
      logger.error('Error logging in user', { email, error: error.message });
      throw error;
    }
  }

  /**
   * Get user profile
   */
  async getUserProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, created_at')
        .eq('id', userId)
        .single();

      if (error || !data) {
        return { success: false, error: 'User not found' };
      }

      return {
        success: true,
        data: {
          id: data.id,
          email: data.email,
          fullName: data.full_name,
          role: data.role,
          createdAt: data.created_at,
        },
      };
    } catch (error) {
      logger.error('Error fetching user profile', { userId, error: error.message });
      throw error;
    }
  }

  /**
   * Generate JWT token
   */
  generateToken(userId, email) {
    const token = jwt.sign(
      { id: userId, email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    return token;
  }
}

module.exports = new AuthService();
