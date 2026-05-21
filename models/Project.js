const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    title: { type: String, required: true },
    tagline: { type: String, required: true },
    category: { 
        type: String, 
        required: true, 
        enum: ['branding', 'poster design', 'social media design', 'UI/UX', 'motion graphics'] 
    },
    thumbnail: { type: String, required: true },
    images: [{ type: String }],
    description: { type: String, required: true },
    process: { type: String, required: true },
    tools: [{ type: String }],
    client: { type: String, default: 'Concept Project' },
    featured: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);