const mongoose = require('mongoose');

const itinerarySchema = new mongoose.Schema({
    destination: { type: String, required: true },
    title: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    purpose: { type: String },
    duration: { type: String },
    interest: [{ type: String }], // Array for multiple interests
    budget: { type: Number },
    diningPreferences: [{ type: String }], // Array for multiple dining preferences
    activityPreferences: [{ type: String }], // Array for multiple activity preferences
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    shareLinks: {
        facebook: { type: String },
        instagram: { type: String },
        tiktok: { type: String },
    },
    activities: [{ // New field to store generated activities
        dayTitle: String,
        activities: [{
            timeSlot: String,
            title: String,
            budget: String,
            description: String
        }]
    }]
}, { timestamps: true });

module.exports = mongoose.model('Itinerary', itinerarySchema);