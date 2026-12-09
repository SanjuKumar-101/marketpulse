import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../middleware/authMiddleware.js';
import { asyncHandler, ValidationError, AuthenticationError, ConflictError } from '../middleware/errorHandler.js';

const register = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ConflictError('Email already registered');
  }

  const user = await User.create({
    email,
    password,
    firstName,
    lastName,
    role: role || 'viewer',
  });

  await AuditLog.log({
    user: user._id,
    action: 'create',
    resource: 'user',
    resourceId: user._id,
    description: `User registered: ${user.email}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: user.toJSON(),
      token,
      refreshToken,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AuthenticationError('Invalid credentials');
  }

  if (!user.isActive) {
    throw new AuthenticationError('Account is deactivated');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    await AuditLog.log({
      user: user._id,
      action: 'login_failed',
      resource: 'user',
      resourceId: user._id,
      description: `Failed login attempt for ${user.email}`,
      metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
      severity: 'medium',
    });
    throw new AuthenticationError('Invalid credentials');
  }

  user.lastLogin = new Date();
  await user.save();

  await AuditLog.log({
    user: user._id,
    action: 'login',
    resource: 'user',
    resourceId: user._id,
    description: `User logged in: ${user.email}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: user.toJSON(),
      token,
      refreshToken,
    },
  });
});

const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new ValidationError('Refresh token is required');
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      throw new AuthenticationError('User not found or inactive');
    }

    const token = generateToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    res.json({
      success: true,
      data: { token, refreshToken: newRefreshToken },
    });
  } catch (error) {
    throw new AuthenticationError('Invalid refresh token');
  }
});

const logout = asyncHandler(async (req, res) => {
  await AuditLog.log({
    user: req.user._id,
    action: 'logout',
    resource: 'user',
    resourceId: req.user._id,
    description: `User logged out: ${req.user.email}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user.toJSON() },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, avatar, preferences } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { firstName, lastName, avatar, preferences },
    { new: true, runValidators: true }
  );

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'user',
    resourceId: req.user._id,
    description: `User updated profile`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: { user: user.toJSON() },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);

  if (!isMatch) {
    throw new AuthenticationError('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'password_change',
    resource: 'user',
    resourceId: req.user._id,
    description: `User changed password`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return res.json({
      success: true,
      message: 'If the email exists, a reset link will be sent',
    });
  }

  const resetToken = generateToken(user._id);
  user.passwordResetToken = resetToken;
  user.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  await AuditLog.log({
    user: user._id,
    action: 'password_reset_request',
    resource: 'user',
    resourceId: user._id,
    description: `Password reset requested for ${user.email}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  console.log(`[Password Reset] Token for ${email}: ${resetToken}`);

  res.json({
    success: true,
    message: 'If the email exists, a reset link will be sent',
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  try {
    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.id).select('+password');

    if (!user || user.passwordResetToken !== token || user.passwordResetExpires < new Date()) {
      throw new AuthenticationError('Invalid or expired reset token');
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    await AuditLog.log({
      user: user._id,
      action: 'password_reset',
      resource: 'user',
      resourceId: user._id,
      description: `Password reset completed for ${user.email}`,
      metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
      severity: 'medium',
    });

    res.json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    throw new AuthenticationError('Invalid or expired reset token');
  }
});

export {
  register,
  login,
  refreshToken,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};