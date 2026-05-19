"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportLeadsCSV = exports.deleteLead = exports.updateLead = exports.getLead = exports.getLeads = exports.createLead = void 0;
const express_1 = require("express");
const Lead_1 = __importDefault(require("../models/Lead"));
const types_1 = require("../types");
const errorHandler_1 = require("../middlewares/errorHandler");
const json2csv_1 = require("json2csv");
// @desc    Create new lead
// @route   POST /api/leads
// @access  Private
const createLead = async (req, res, next) => {
    try {
        const { name, email, status, source } = req.body;
        const lead = await Lead_1.default.create({
            name,
            email,
            status,
            source,
            createdBy: req.user?.id,
        });
        res.status(201).json({ success: true, data: lead });
    }
    catch (error) {
        next(error);
    }
};
exports.createLead = createLead;
// @desc    Get all leads (with filtering, search, pagination, sort)
// @route   GET /api/leads
// @access  Private
const getLeads = async (req, res, next) => {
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
            const searchRegex = new RegExp(req.query.search, 'i');
            parsedQuery.$or = [
                { name: searchRegex },
                { email: searchRegex }
            ];
        }
        query = Lead_1.default.find(parsedQuery);
        // Sort
        if (req.query.sort) {
            if (req.query.sort === 'Latest') {
                query = query.sort('-createdAt');
            }
            else if (req.query.sort === 'Oldest') {
                query = query.sort('createdAt');
            }
            else {
                const sortBy = req.query.sort.split(',').join(' ');
                query = query.sort(sortBy);
            }
        }
        else {
            query = query.sort('-createdAt'); // Default Latest
        }
        // Pagination
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const total = await Lead_1.default.countDocuments(parsedQuery);
        query = query.skip(startIndex).limit(limit);
        // Populate createdBy
        query = query.populate('createdBy', 'name email role');
        const leads = await query;
        // Pagination result
        const pagination = {};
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
    }
    catch (error) {
        next(error);
    }
};
exports.getLeads = getLeads;
// @desc    Get single lead
// @route   GET /api/leads/:id
// @access  Private
const getLead = async (req, res, next) => {
    try {
        const lead = await Lead_1.default.findById(req.params.id).populate('createdBy', 'name email role');
        if (!lead) {
            const error = new Error(`Lead not found with id of ${req.params.id}`);
            error.statusCode = 404;
            return next(error);
        }
        res.status(200).json({ success: true, data: lead });
    }
    catch (error) {
        next(error);
    }
};
exports.getLead = getLead;
// @desc    Update lead
// @route   PUT /api/leads/:id
// @access  Private
const updateLead = async (req, res, next) => {
    try {
        let lead = await Lead_1.default.findById(req.params.id);
        if (!lead) {
            const error = new Error(`Lead not found with id of ${req.params.id}`);
            error.statusCode = 404;
            return next(error);
        }
        // Optional: role based control (only admin or the creator can update)
        if (lead.createdBy.toString() !== req.user?.id && req.user?.role !== 'Admin') {
            const error = new Error(`User not authorized to update this lead`);
            error.statusCode = 403;
            return next(error);
        }
        lead = await Lead_1.default.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        });
        res.status(200).json({ success: true, data: lead });
    }
    catch (error) {
        next(error);
    }
};
exports.updateLead = updateLead;
// @desc    Delete lead
// @route   DELETE /api/leads/:id
// @access  Private (Admin or Creator)
const deleteLead = async (req, res, next) => {
    try {
        const lead = await Lead_1.default.findById(req.params.id);
        if (!lead) {
            const error = new Error(`Lead not found with id of ${req.params.id}`);
            error.statusCode = 404;
            return next(error);
        }
        // Optional: role based control (only admin or the creator can delete)
        if (lead.createdBy.toString() !== req.user?.id && req.user?.role !== 'Admin') {
            const error = new Error(`User not authorized to delete this lead`);
            error.statusCode = 403;
            return next(error);
        }
        await lead.deleteOne();
        res.status(200).json({ success: true, data: {} });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteLead = deleteLead;
// @desc    Export leads to CSV
// @route   GET /api/leads/export/csv
// @access  Private
const exportLeadsCSV = async (req, res, next) => {
    try {
        const leads = await Lead_1.default.find().populate('createdBy', 'name email').sort('-createdAt');
        if (!leads || leads.length === 0) {
            return res.status(404).json({ success: false, message: 'No leads found to export' });
        }
        const fields = ['name', 'email', 'status', 'source', 'createdBy.name', 'createdAt'];
        const opts = { fields };
        const parser = new json2csv_1.Parser(opts);
        const csv = parser.parse(leads.map(lead => Object.assign({}, lead.toObject(), {
            createdAt: lead.createdAt.toISOString()
        })));
        res.header('Content-Type', 'text/csv');
        res.attachment('leads.csv');
        return res.send(csv);
    }
    catch (error) {
        next(error);
    }
};
exports.exportLeadsCSV = exportLeadsCSV;
//# sourceMappingURL=leadController.js.map