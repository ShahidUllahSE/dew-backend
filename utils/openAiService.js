const mongoose = require('mongoose');
const { OpenAI } = require('openai');

require('dotenv').config();

const apiKey = process.env.OPENAI_API_KEY;

const openai = new OpenAI({
  apiKey: apiKey,
});

// Function to get activity suggestions
exports.getActivitySuggestions = async (details) => {
    const { title, purpose, startDate, duration, interest, budget, diningPreferences, activityPreferences } = details;

    // Calculate start date and number of days
    const start = new Date(startDate);
    const numDays = parseInt(duration); // Assuming duration is provided as a number of days

    // Generate a prompt for each day
    let activitiesPrompt = '';
    for (let i = 0; i < numDays; i++) {
        const dayDate = new Date(start);
        dayDate.setDate(start.getDate() + i);
        activitiesPrompt += `
        Day ${i + 1} (${dayDate.toDateString()}):
        Suggest 4 activities:
        - Morning Activity
        - Midday Activity
        - Afternoon Activity
        - Evening Activity
        
        Title: "${title}"
        Purpose: ${purpose}
        Interests: ${interest.join(', ')}
        Budget: ${budget ? "$" + budget : "Not specified"}
        Dining Preferences: ${diningPreferences.join(', ') || "Not specified"}
        Activity Preferences: ${activityPreferences.join(', ') || "Not specified"}
        
        For each activity, provide:
        - Title
        - Budget (e.g., "$50-100")
        - Description

        Format the response as follows:
        Morning Activity:
          Title: [Title]
          Budget: [Budget]
          Description: [Description]

        Midday Activity:
          Title: [Title]
          Budget: [Budget]
          Description: [Description]

        Afternoon Activity:
          Title: [Title]
          Budget: [Budget]
          Description: [Description]

        Evening Activity:
          Title: [Title]
          Budget: [Budget]
          Description: [Description]

        \n`;
    }

    const prompt = `Provide an itinerary with activities for each day as follows:\n${activitiesPrompt}`;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 1500,
            temperature: 0.7,
        });

        // Returning the formatted list of activities per day
        return response.choices[0].message.content.trim();
    } catch (error) {
        console.error("OpenAI API Error:", error.message);
        throw new Error("Failed to generate activity suggestions");
    }
};