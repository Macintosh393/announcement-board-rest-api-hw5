import bcrypt from "bcrypt";
import createHttpError from "http-errors";
import prisma from "../../prisma/client.js";
import { createTokens, setRefreshTokenCookie } from "../services/auth.js";
import { access } from "node:fs";

export const register = async (req, res) => {
  const { username, email, password, name } = req.body;

  req.log.info({ username, email }, "Register attempt");

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    req.log.info({ username, email }, "Register failed");
    throw createHttpError(409, "Username or email already taken");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      name,
    },
  });

  const tokens = await createTokens(user.id);
  setRefreshTokenCookie(res, tokens.refreshToken);

  req.log.info({ username, email }, "Register successful");
  res.status(201).json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
  });
};

export const login = async (req, res) => {
  const { username, password } = req.body;

  req.log.info({ username }, "Login attempt");

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    req.log.warn({ username }, "Login failed: unknown username");
    throw createHttpError(401, "Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    req.log.warn({ username }, "Login failed: wrong password");
    throw createHttpError(401, "Invalid credentials");
  }

  const tokens = await createTokens(user.id);
  setRefreshTokenCookie(res, tokens.refreshToken);

  req.log.info({ username }, "Login successful");
  res.status(201).json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
  });
};

export const refresh = async (req, res) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    throw createHttpError(401, "Refresh token not provided");
  }

  const storedToken = await prisma.refreshToken.findFirst({
    where: { token: refreshToken },
  });

  if (!storedToken) {
    throw createHttpError(401, "Invalid refresh token");
  }

  if (new Date() > storedToken.expiresAt) {
    await prisma.refreshToken.delete({
      where: { id: storedToken.id },
    });
    throw createHttpError(401, "Refresh token expired");
  }

  await prisma.refreshToken.delete({
    where: { id: storedToken.id },
  });

  const tokens = await createTokens(storedToken.userId);
  setRefreshTokenCookie(res, tokens.refreshToken);

  res.status(200).json({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  });
};

export const logout = async (req, res) => {
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

  if (refreshToken) {
    await prisma.refreshToken.deleteMany({
      where: { token: refreshToken },
    });
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  res.status(204).end();
};

export const me = async (req, res) => {
  const userId = Number(req.user.sub);

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw createHttpError(404, "No user associated with the provided id");
  }

  res.status(200).json({
    id: user.id,
    username: user.username,
    name: user.name,
    createdAt: user.createdAt,
  });
};
