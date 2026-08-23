const { asyncHandler } = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });

  req.log.info({ userId: result.user.id }, 'user logged in');

  res.status(200).json({
    success: true,
    data: result,
  });
});

const register = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.register({ email, password });

  req.log.info({ userId: result.user.id }, 'user registered');

  res.status(201).json({
    success: true,
    data: result,
  });
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};
  await authService.logout({ accessToken: req.token, refreshToken });

  res.status(200).json({ success: true, data: { message: 'Logged out' } });
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};
  const result = await authService.refresh({ refreshToken });

  res.status(200).json({ success: true, data: result });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user } });
});

module.exports = { login, register, logout, refresh, me };
