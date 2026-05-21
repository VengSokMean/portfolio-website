const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Project = require('../models/Project');

// 1. Configure File Storage Destination and Naming rules
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/'); // Saves directly into your public folder
    },
    filename: (req, file, cb) => {
        // Appends timestamp to prevent duplicate name conflicts
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Get all projects (With search, filter, pagination)
router.get('/', async (req, res) => {
    try {
        const { category, search, page = 1, limit = 6 } = req.query;
        let query = {};
        if (category && category !== 'all') query.category = category;
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }
        const skip = (page - 1) * limit;
        const total = await Project.countDocuments(query);
        const projects = await Project.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit));
        res.json({ projects, totalPages: Math.ceil(total / limit), currentPage: Number(page) });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get single project
router.get('/:id', async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) return res.status(404).json({ message: 'Project not found' });
        res.json(project);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// 2. CREATE Project (Accepts 1 file upload named 'thumbnailFile')
router.post('/', upload.single('thumbnailFile'), async (req, res) => {
    try {
        const projectData = { ...req.body };
        
        if (req.file) {
            projectData.thumbnail = `/uploads/${req.file.filename}`;
        }
        if (projectData.tools) {
            projectData.tools = projectData.tools.split(',').map(t => t.trim());
        }

        const newProject = new Project(projectData);
        const savedProject = await newProject.save();
        res.status(201).json(savedProject);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// 3. UPDATE Project (Accepts optional new file upload)
router.put('/:id', upload.single('thumbnailFile'), async (req, res) => {
    try {
        const projectData = { ...req.body };
        
        if (req.file) {
            projectData.thumbnail = `/uploads/${req.file.filename}`;
        }
        if (projectData.tools && typeof projectData.tools === 'string') {
            projectData.tools = projectData.tools.split(',').map(t => t.trim());
        }

        const updatedProject = await Project.findByIdAndUpdate(req.params.id, projectData, { new: true });
        res.json(updatedProject);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE Project
router.delete('/:id', async (req, res) => {
    try {
        await Project.findByIdAndDelete(req.params.id);
        res.json({ message: 'Project deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;