import createHttpError from "http-errors";
import prisma from "../../prisma/client.js";
import { uploadImageToCloudinary } from "../services/cloudinaryStorage.js";

export const getAllAnnouncements = async (req, res) => {
  const { search, sort = "newest", page = 1 } = req.query;

  const where = {};

  if (search && search.trim()) {
    where.title = {
      contains: search.trim(),
    };
  }

  let orderBy = { createdAt: "desc" };
  if (sort === "oldest") {
    orderBy = { createdAt: "asc" };
  }

  const perPage = 10;
  const pageNum = parseInt(page);
  const skip = (pageNum - 1) * perPage;

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      skip,
      take: perPage,
      orderBy,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            name: true,
          },
        },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  res.status(200).json({
    data: announcements,
    pagination: {
      total,
      page: pageNum,
      totalPages: Math.ceil(total / perPage),
      perPage,
    },
  });
};

export const getAnnouncementById = async (req, res) => {
  const { id } = req.params;

  const announcement = await prisma.announcement.findUnique({
    where: { id: parseInt(id) },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          name: true,
        },
      },
    },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement with provided id not found");
  }

  res.status(200).json(announcement);
};

export const createAnnouncement = async (req, res) => {
  const { title, description, price, category, contactInfo } = req.body;

  req.log.info({ userId: Number(req.user.sub) }, "Creating announcement");

  const data = {
    title,
    description,
    price,
    category,
    contactInfo,
    userId: Number(req.user.sub),
  };

  if (req.file) {
    data.imageUrl = uploadImageToCloudinary(req.file.path);
    req.log.info({ imageUrl: updateData.imageUrl }, "Image uploaded");
  }

  const announcement = await prisma.announcement.create({
    data,
    include: {
      user: {
        select: {
          id: true,
          username: true,
          name: true,
        },
      },
    },
  });

  req.log.info(
    { userId: Number(req.user.sub), announcementId: announcement.id },
    "Created announcement successfully",
  );
  res.status(201).json(announcement);
};

export const updateAnnouncement = async (req, res) => {
  const { id } = req.params;

  const announcement = await prisma.announcement.findUnique({
    where: { id: parseInt(id) },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== Number(req.user.sub)) {
    throw createHttpError(403, "You can only edit your own announcements");
  }

  const { title, description, price, category, contactInfo } = req.body;

  const updateData = {
    title,
    description,
    price,
    category,
    contactInfo,
  };

  if (req.file) {
    updateData.imageUrl = await uploadImageToCloudinary(req.file.path);
    req.log.info({ imageUrl: updateData.imageUrl }, "Image uploaded");
  }

  const updated = await prisma.announcement.update({
    where: { id: parseInt(id) },
    data: updateData,
    include: {
      user: {
        select: {
          id: true,
          username: true,
          name: true,
        },
      },
    },
  });

  res.status(200).json(updated);
};

export const deleteAnnouncement = async (req, res) => {
  const { id } = req.params;

  const announcement = await prisma.announcement.findUnique({
    where: { id: parseInt(id) },
  });

  if (!announcement) {
    throw createHttpError(404, "Announcement not found");
  }

  if (announcement.userId !== Number(req.user.sub)) {
    throw createHttpError(403, "You can only delete your own announcements");
  }

  await prisma.announcement.delete({
    where: { id: parseInt(id) },
  });

  res.status(204).end();
};
