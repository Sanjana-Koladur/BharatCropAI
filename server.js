
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send("Bharat CropAI Backend is Running!");
});

// Receive crop details from the website
app.post("/api/crop-request", (req, res) => {
    const { crop, state, district, market } = req.body;

    if (!crop || !state || !district || !market) {
        return res.status(400).json({
            success: false,
            message: "Please provide all crop and location details."
        });
    }

    res.json({
        success: true,
        message: "Crop details received successfully!",
        details: {
            crop,
            state,
            district,
            market
        }
    });
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Bharat CropAI server running on port ${PORT}`);
});
