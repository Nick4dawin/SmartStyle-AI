import { User, UserDocument } from '../models/User.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateTokens, verifyRefreshToken } from '../utils/jwt.js';
import { LoginRequest, RegisterRequest, AuthResponse, AuthTokens } from '../types/auth.js';

export class AuthService {
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const { email, password, name } = data;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = new User({
      email,
      passwordHash,
      profile: {
        name,
        preferences: {},
      },
    });

    await user.save();

    // Generate tokens
    const tokens = generateTokens(user._id.toString(), user.email);

    return {
      user: user.toJSON(),
      tokens,
    };
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    const { email, password } = data;

    // Find user
    const user = await User.findOne({ email });
    if (!user || !user.passwordHash) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.passwordHash);
    if (!isValidPassword) {
      throw new Error('Invalid email or password');
    }

    // Generate tokens
    const tokens = generateTokens(user._id.toString(), user.email);

    return {
      user: user.toJSON(),
      tokens,
    };
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    try {
      const payload = verifyRefreshToken(refreshToken);
      
      // Verify user still exists
      const user = await User.findById(payload.userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Generate new tokens
      return generateTokens(user._id.toString(), user.email);
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  async googleAuth(user: UserDocument): Promise<AuthResponse> {
    const tokens = generateTokens(user._id.toString(), user.email);

    return {
      user: user.toJSON(),
      tokens,
    };
  }

  async getProfile(userId: string): Promise<UserDocument | null> {
    return User.findById(userId);
  }
}