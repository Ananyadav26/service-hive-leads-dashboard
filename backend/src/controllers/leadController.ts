import { Response, NextFunction } from 'express';
import Lead from '../models/Lead';
import { AuthRequest } from '../types';
import { CustomError } from '../middlewares/errorHandler';
import { Parser } from 'json2csv';

// @desc    Create new lead
// @route   POST /api/leads
// @access  Private
export const createLead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, email, status, source } = req.body;

    const lead = await Lead.create({
      name,
      email,
      status,
      source,
      createdBy: req.user?.id as any,
    });

    res.status(201).json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all leads (with filtering, search, pagination, sort)
// @route   GET /api/leads
// @access  Private
export const getLeads = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    let query;
    const reqQuery = { ...req.query };

    // Fields to exclude from direct match
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach((param) => delete reqQuery[param]);

    // Create query object
    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, (match) => `$${match}`);
    let parsedQuery = JSON.parse(queryStr);

    // Search by Name or Email
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search as string, 'i');
      parsedQuery.$or = [
        { name: searchRegex },
        { email: searchRegex }
      ];
    }

    query = Lead.find(parsedQuery);

    // Sort
    if (req.query.sort) {
      if (req.query.sort === 'Latest') {
         query = query.sort('-createdAt');
      } else if (req.query.sort === 'Oldest') {
         query = query.sort('createdAt');
      } else {
         const sortBy = (req.query.sort as string).split(',').join(' ');
         query = query.sort(sortBy);
      }
    } else {
      query = query.sort('-createdAt'); // Default Latest
    }

    // Pagination
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Lead.countDocuments(parsedQuery);

    query = query.skip(startIndex).limit(limit);

    // Populate createdBy
    query = query.populate('createdBy', 'name email role');

    const leads = await query;

    // Pagination result
    const pagination: any = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit,
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit,
      };
    }

    res.status(200).json({
      success: true,
      count: leads.length,
      pagination,
      total,
      data: leads,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single lead
// @route   GET /api/leads/:id
// @access  Private
export const getLead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const lead = await Lead.findById(req.params.id).populate('createdBy', 'name email role');

    if (!lead) {
      const error = new Error(`Lead not found with id of ${req.params.id}`) as CustomError;
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

// @desc    Update lead
// @route   PUT /api/leads/:id
// @access  Private
export const updateLead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    let lead = await Lead.findById(req.params.id);

    if (!lead) {
      const error = new Error(`Lead not found with id of ${req.params.id}`) as CustomError;
      error.statusCode = 404;
      return next(error);
    }

    // Optional: role based control (only admin or the creator can update)
    if (lead.createdBy.toString() !== req.user?.id && req.user?.role !== 'Admin') {
       const error = new Error(`User not authorized to update this lead`) as CustomError;
       error.statusCode = 403;
       return next(error);
    }

    lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete lead
// @route   DELETE /api/leads/:id
// @access  Private (Admin or Creator)
export const deleteLead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const lead = await Lead.findById(req.params.id);

    if (!lead) {
      const error = new Error(`Lead not found with id of ${req.params.id}`) as CustomError;
      error.statusCode = 404;
      return next(error);
    }

    // Optional: role based control (only admin or the creator can delete)
    if (lead.createdBy.toString() !== req.user?.id && req.user?.role !== 'Admin') {
       const error = new Error(`User not authorized to delete this lead`) as CustomError;
       error.statusCode = 403;
       return next(error);
    }

    await lead.deleteOne();

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

// @desc    Export leads to CSV (respects active filters)
// @route   GET /api/leads/export/csv
// @access  Private
export const exportLeadsCSV = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const reqQuery = { ...req.query };

    // Strip non-filter fields
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach((param) => delete reqQuery[param]);

    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, (match) => `$${match}`);
    let parsedQuery = JSON.parse(queryStr);

    // Search by Name or Email
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search as string, 'i');
      parsedQuery.$or = [
        { name: searchRegex },
        { email: searchRegex },
      ];
    }

    // Sort
    let sortOption = '-createdAt'; // default: Latest
    if (req.query.sort === 'Oldest') {
      sortOption = 'createdAt';
    } else if (req.query.sort && req.query.sort !== 'Latest') {
      sortOption = (req.query.sort as string).split(',').join(' ');
    }

    const leads = await Lead.find(parsedQuery)
      .populate('createdBy', 'name email')
      .sort(sortOption);

    if (!leads || leads.length === 0) {
      return res.status(404).json({ success: false, message: 'No leads found to export' });
    }

    const fields = ['name', 'email', 'status', 'source', 'createdBy.name', 'createdAt'];
    const opts = { fields };
    const parser = new Parser(opts);
    const csv = parser.parse(leads.map(lead => Object.assign({}, lead.toObject(), {
      createdAt: lead.createdAt.toISOString(),
    })));

    res.header('Content-Type', 'text/csv');
    res.attachment('leads.csv');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};
