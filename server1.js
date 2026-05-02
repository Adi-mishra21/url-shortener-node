const express = require('express');
const mongoose = require('mongoose');
const shortid = require('shortid');

const app = express();

// Middleware to parse JSON bodies
app.use(express.json());

// Connect to MongoDB
// Note: Make sure your local MongoDB instance is running, or update this URI to your MongoDB Atlas connection string.
mongoose.connect('mongodb://127.0.0.1:27017/urlshortener')
    .then(() => console.log('Connected to MongoDB successfully'))
    .catch(err => console.error('Could not connect to MongoDB:', err));

// Define the URL Schema and Model
const urlSchema = new mongoose.Schema({
    shortId: {
        type: String,
        required: true,
        unique: true,
        default: shortid.generate
    },
    originalUrl: {
        type: String,
        required: true
    },
    clicks: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

const URLModel = mongoose.model('URL', urlSchema);

// POST /shortURL - Create a new short URL
app.post('/shortURL', async (req, res) => {
    const { originalUrl } = req.body;

    if (!originalUrl) {
        return res.status(400).json({ error: 'originalUrl is required in the request body' });
    }

    try {
        const newUrl = await URLModel.create({ originalUrl });
        return res.status(201).json({
            message: 'Short URL created successfully',
            data: newUrl
        });
    } catch (error) {
        console.error('Error creating short URL:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// GET /:shortId - Redirect to the original URL
app.get('/:shortId', async (req, res) => {
    const { shortId } = req.params;

    try {
        // Find the URL and increment the click count
        const urlEntry = await URLModel.findOneAndUpdate(
            { shortId },
            { $inc: { clicks: 1 } },
            { new: true } // returns the updated document
        );

        if (!urlEntry) {
            return res.status(404).json({ error: 'Short URL not found' });
        }

        // Redirect to the original URL
        return res.redirect(urlEntry.originalUrl);
    } catch (error) {
        console.error('Error fetching short URL:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// PATCH /:shortId - Update the original URL of an existing short ID
app.patch('/:shortId', async (req, res) => {
    const { shortId } = req.params;
    const { originalUrl } = req.body;

    if (!originalUrl) {
        return res.status(400).json({ error: 'originalUrl is required to update' });
    }

    try {
        const updatedUrl = await URLModel.findOneAndUpdate(
            { shortId },
            { originalUrl },
            { new: true }
        );

        if (!updatedUrl) {
            return res.status(404).json({ error: 'Short URL not found' });
        }

        return res.status(200).json({
            message: 'Short URL updated successfully',
            data: updatedUrl
        });
    } catch (error) {
        console.error('Error updating short URL:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
