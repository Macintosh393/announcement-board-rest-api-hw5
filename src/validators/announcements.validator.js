import { Joi, Segments, celebrate } from "celebrate";

export const getAnnouncementsValidator = celebrate({
  [Segments.QUERY]: Joi.object({
    search: Joi.string().optional(),
    sort: Joi.string().valid("newest", "oldest").optional(),
    page: Joi.number().integer().min(1).optional(),
  }),
});

export const getAnnouncementValidator = celebrate({
  [Segments.PARAMS]: Joi.object({
    id: Joi.number().integer().required(),
  }),
});

export const createAnnouncementValidator = celebrate({
  [Segments.BODY]: Joi.object({
    title: Joi.string().min(5).max(100).required(),
    description: Joi.string().min(10).required(),
    price: Joi.number().positive().required(),
    category: Joi.string().valid("sale", "service", "job", "other").required(),
    contactInfo: Joi.string().min(5).required(),
    image: Joi.any().optional(),
  }),
});

export const updateAnnouncementValidator = celebrate({
  [Segments.PARAMS]: Joi.object({
    id: Joi.number().integer().required(),
  }),
  [Segments.BODY]: Joi.object({
    title: Joi.string().min(5).max(100).optional(),
    description: Joi.string().min(10).optional(),
    price: Joi.number().positive().optional(),
    category: Joi.string().valid("sale", "service", "job", "other").optional(),
    contactInfo: Joi.string().min(5).optional(),
    image: Joi.any().optional(),
  }).min(1),
});

export const deleteAnnouncementValidator = celebrate({
  [Segments.PARAMS]: Joi.object({
    id: Joi.number().integer().required(),
  }),
});
