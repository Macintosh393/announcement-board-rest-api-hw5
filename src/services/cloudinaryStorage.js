import fs from "fs/promises";
import cloudinary from "../config/cloudinary.js";
import createHttpError from "http-errors";
import prisma from "../../prisma/client.js";

export const uploadImageToCloudinary = async (imagePath) => {
  try {
    const result = await cloudinary.uploader.upload(imagePath, {
      folder: "announcement-board",
    });
    return result.secure_url;
  } catch (error) {
    throw createHttpError(500, "Failed to upload image");
  } finally {
    await fs.unlink(imagePath).catch(() => {});
  }
};
