import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

export const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];

    if (!id) {
      return next(new AppError(`${paramName} parameter is required`, 400, 'MISSING_PARAM'));
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError(`Invalid ${paramName} format`, 400, 'INVALID_ID'));
    }

    next();
  };
};

export const validateObjectIds = (...paramNames) => {
  return (req, res, next) => {
    for (const paramName of paramNames) {
      const id = req.params[paramName];

      if (!id) {
        return next(new AppError(`${paramName} parameter is required`, 400, 'MISSING_PARAM'));
      }

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError(`Invalid ${paramName} format`, 400, 'INVALID_ID'));
      }
    }

    next();
  };
};

export const validateBodyObjectId = (fieldName) => {
  return (req, res, next) => {
    const id = req.body[fieldName];

    if (id !== undefined && id !== null && id !== '') {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError(`Invalid ${fieldName} format`, 400, 'INVALID_ID'));
      }
    }

    next();
  };
};

export const validateQueryObjectId = (fieldName) => {
  return (req, res, next) => {
    const id = req.query[fieldName];

    if (id !== undefined && id !== null && id !== '') {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError(`Invalid ${fieldName} format`, 400, 'INVALID_ID'));
      }
    }

    next();
  };
};

export default {
  validateObjectId,
  validateObjectIds,
  validateBodyObjectId,
  validateQueryObjectId,
};