const Itinerary = require('../models/Itinerary');
const { getActivitySuggestions } = require('../utils/openAiService');
const  mongoose = require('mongoose');
require('dotenv').config();

exports.createItinerary = async (req, res) => {
    try {
        const itineraryData = { ...req.body, createdBy: req.user._id };

        // Ensure arrays are properly processed
        itineraryData.interest = req.body.interest || [];
        itineraryData.diningPreferences = req.body.diningPreferences || [];
        itineraryData.activityPreferences = req.body.activityPreferences || [];

        // Generate social media share links
        const baseUrl = process.env.APP_URL || 'https://example.com';
        const itineraryId = new mongoose.Types.ObjectId(); // Pre-generate the ID
        itineraryData._id = itineraryId;

        itineraryData.shareLinks = {
            facebook: `${baseUrl}/itineraries/${itineraryId}?utm_source=facebook`,
            instagram: `${baseUrl}/itineraries/${itineraryId}?utm_source=instagram`,
            tiktok: `${baseUrl}/itineraries/${itineraryId}?utm_source=tiktok`,
        };

        // Save the itinerary
        const newItinerary = await Itinerary.create(itineraryData);

        res.status(201).json({
            message: "Itinerary created successfully",
            itinerary: newItinerary,
        });
    } catch (error) {
        console.error("Error creating itinerary:", error);
        res.status(500).json({ error: error.message });
    }
};

// Endpoint to get itineraries along with their activities
exports.getAllItineraries = async (req, res) => {
    try {
        // Find itineraries created by the user
        const itineraries = await Itinerary.find({ createdBy: req.user._id });

        // Structure the response to include activities for each itinerary
        const structuredItineraries = itineraries.map(itinerary => {
            return {
                _id: itinerary._id,
                destination: itinerary.destination,
                title: itinerary.title,
                startDate: itinerary.startDate,
                purpose: itinerary.purpose,
                duration: itinerary.duration,
                interest: itinerary.interest,
                budget: itinerary.budget,
                diningPreferences: itinerary.diningPreferences,
                activityPreferences: itinerary.activityPreferences,
                shareLinks: itinerary.shareLinks,
                activitiesByDay: itinerary.activities.map(day => ({
                    dayTitle: day.dayTitle,
                    activities: day.activities.map(activity => ({
                        timeSlot: activity.timeSlot,
                        title: activity.title,
                        budget: activity.budget,
                        description: activity.description
                    }))
                }))
            };
        });

        // Return the structured itineraries
        res.json(structuredItineraries);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.getItineraryById = async (req, res) => {
    try {
        const itinerary = await Itinerary.findById(req.params.id);
        res.json(itinerary);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Endpoint to generate and save activities for an itinerary
exports.generateSuggestions = async (req, res) => {
    const itineraryId = req.params.id;
    console.log("Received request to generate suggestions for itinerary:", itineraryId);

    try {
        const itinerary = await Itinerary.findById(itineraryId);
        if (!itinerary) {
            return res.status(404).json({ error: 'Itinerary not found' });
        }

        const details = {
            title: itinerary.title,
            purpose: itinerary.purpose,
            startDate: itinerary.startDate,
            duration: itinerary.duration,
            interest: itinerary.interest,
            budget: itinerary.budget,
            diningPreferences: itinerary.diningPreferences,
            activityPreferences: itinerary.activityPreferences,
        };

        // Get activity suggestions from OpenAI
        const activitySuggestions = await getActivitySuggestions(details);
        console.log("Activity Suggestions from OpenAI:", activitySuggestions); // Debug log

        // Process the response into a structured format
        const activitiesByDay = activitySuggestions.split('\n\n').map(day => {
            const activities = [];
            const lines = day.trim().split('\n');

            // Assuming OpenAI returns activities in a structured way
            for (let i = 0; i < lines.length; i += 4) {
                if (i + 3 < lines.length) { // Ensure there are enough lines for title, budget, and description
                    const timeSlot = lines[i].includes("Morning") ? 'Morning' :
                                     lines[i].includes("Midday") ? 'Midday' :
                                     lines[i].includes("Afternoon") ? 'Afternoon' :
                                     lines[i].includes("Evening") ? 'Evening' :
                                     'Other';

                    activities.push({
                        timeSlot: timeSlot,
                        title: lines[i + 1].replace('Title:', '').trim(),
                        budget: lines[i + 2].replace('Budget:', '').trim(),
                        description: lines[i + 3].replace('Description:', '').trim(),
                    });
                }
            }

            return { dayTitle: day.split(':')[0], activities }; // Return day title and activities
        });

        // Save activities in the itinerary document
        itinerary.activities = activitiesByDay;
        await itinerary.save();

        // Send back the structured response
        res.json({
            title: itinerary.title,
            startDate: itinerary.startDate,
            duration: itinerary.duration,
            activitiesByDay
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// Endpoint to get only activities of a specific itinerary
exports.getSuggestions = async (req, res) => {
    const itineraryId = req.params.id;
    console.log("Received request to get activities for itinerary:", itineraryId);

    try {
        const itinerary = await Itinerary.findById(itineraryId);
        if (!itinerary) {
            return res.status(404).json({ error: 'Itinerary not found' });
        }

        // Create a structured response with day titles and their respective activities
        const structuredActivities = [];

        // Iterate through each day's activities
        for (const day of itinerary.activities) {
            structuredActivities.push({
                dayTitle: day.dayTitle,
                activities: day.activities.map(activity => ({
                    timeSlot: activity.timeSlot,
                    title: activity.title,
                    budget: activity.budget,
                    description: activity.description
                }))
            });
        }

        // Return only the structured activities
        res.json(structuredActivities);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};