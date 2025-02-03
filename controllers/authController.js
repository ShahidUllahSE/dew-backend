const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/Users');
const Referral = require('../models/Referral');
require('dotenv').config(); // Load environment variables


exports.signup = async (req, res) => {
    try {
        const { email, fullName, password, dob, referralCode, googleId } = req.body;

        // Check if email already exists
        if (await User.findOne({ email })) {
            return res.status(400).json({ error: "Email already registered" });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create a new user object
        const newUserDetails = {
            email,
            fullName,
            password: hashedPassword,
            dob,
        };

        // Only assign googleId if provided
        if (googleId && googleId.trim() !== '') {
            newUserDetails.googleId = googleId;
        }

        // Check referral code
        if (referralCode) {
            const referralRecord = await Referral.findOne({ referralCode });
            if (!referralRecord) {
                return res.status(400).json({ error: "Invalid referral code" });
            }

            const referringUser = await User.findById(referralRecord.user);
            if (!referringUser) {
                return res.status(404).json({ error: "Referring user not found" });
            }

            referringUser.creditsEarned += 10;
            await referringUser.save();

            const newUser = await User.create(newUserDetails);
            referralRecord.referrals.push({ referredUser: newUser._id, status: 'completed' });
            await referralRecord.save();

            return res.status(201).json(newUser);
        }

        // Save user if no referral
        const newUser = await User.create(newUserDetails);
        res.status(201).json(newUser);

    } catch (error) {
        console.error("Signup Error:", error);
        res.status(500).json({ error: error.message });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ msg: 'User not found' });
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
        res.json({ token, user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Implement forgot password function with email service (use email service utility here)

