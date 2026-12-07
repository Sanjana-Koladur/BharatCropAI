
# 🌾 Bharat CropAI
### Smart Crop Price Intelligence for Indian Farmers

Bharat CropAI is a farmer-friendly web application designed to help Indian farmers access agricultural market price information.

The platform allows farmers to select their crop and location to view available mandi prices, historical price trends and market information through a simple interface.

Our goal is to make agricultural market information easier to understand and accessible to farmers through regional language support and voice assistance.

---

## 🎯 Problem Statement

Farmers often face difficulties accessing reliable and timely information about agricultural market prices.

Some of the major challenges include:

- Lack of easy access to mandi price information.
- Difficulty comparing prices across markets.
- Limited access to historical crop price trends.
- Language barriers when using digital platforms.
- Difficulty understanding market information and making informed decisions.

## 💡 Our Solution

Bharat CropAI provides a simple digital platform where farmers can:

1. Select their preferred crop.
2. Select their state.
3. Enter their district.
4. Enter their APMC or market name.
5. View available reported mandi prices.
6. Explore historical price trends through graphs.
7. Access information using regional language and voice assistance.

---

## ✨ Key Features

### 1. 🌱 Multiple Crop Selection
Supports selection of different agricultural crops, including:

- Rice
- Wheat
- Maize
- Jowar
- Bajra
- Ragi
- Tomato
- Onion
- Potato
- Cotton
- Sugarcane
- Groundnut
- Soybean
- Banana
- Mango
- Grapes
- And other crops

### 2. 📍 Location-Based Market Search
Farmers can enter their:
- State
- District
- Market / APMC

The application uses these details to find matching mandi records.

### 3. 💰 Mandi Price Information
Displays available reported market prices:

- Minimum Price
- Maximum Price
- Modal Price
- Market name
- Commodity
- Reported date

Prices are displayed in Indian Rupees (₹).

### 4. 📊 Historical Price Graph
Provides a graph of available historical modal prices to help farmers understand price movements.

### 5. 🗣️ Regional Language Support
The application includes language selection for:

- English
- Kannada
- Hindi
- Telugu
- Tamil
- Malayalam

### 6. 🔊 Voice Assistance
Voice assistance helps users listen to the welcome message in their selected language.

### 7. 📱 Farmer-Friendly Interface
- Simple navigation
- Easy crop selection
- Clear information display
- Responsive design for mobile and desktop

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Application functionality |
| Node.js | Backend runtime |
| Express.js | Backend server |
| REST API | Mandi data retrieval |
| Chart.js / Canvas API | Price graph visualization |
| Web Speech API | Voice assistance |
| GitHub | Version control and hosting |

---

## 🔗 Data Source

Bharat CropAI uses the mandi API:

**API:** https://api.dharun.dev/

The API provides agricultural market records sourced from Agmarknet and data.gov.in.

The application requests available crop price information using crop, state and date filters.

**Important:** Price availability depends on the records returned by the external data source. Missing records do not mean that a crop has no market price.

---

## 📂 Project Structure

```text
Bharat-CropAI/
│
├── index.html
│
├── style.css
│
├── script.js
│
├── backend/
│   ├── server.js
│   └── package.json
│
└── README.md
```

---

## ⚙️ Installation and Setup

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Open the Project

Open the downloaded project folder in Visual Studio Code.

### Step 3: Install Backend Dependencies

Open the VS Code terminal:

```bash
cd backend
npm install
```

### Step 4: Start the Backend Server

```bash
node server.js
```

Expected output:

```text
Bharat CropAI server running on port 3000
```

Keep the backend terminal running while testing locally.

### Step 5: Run the Website

Open the main `index.html` file using the VS Code Live Server extension.

The website should open in your browser.

---

## 🖥️ How to Use

1. Open Bharat CropAI.
2. Select your preferred language.
3. Choose the crop you want to check.
4. Select your state.
5. Enter your district.
6. Enter the market or APMC name.
7. Click **Get Crop Market Price**.
8. View the available market price information.
9. Explore the historical price graph if records are available.

---

## 🔮 Future Enhancements

We plan to improve Bharat CropAI by adding:

- AI-based crop price trend analysis.
- Future price estimation using reliable historical data.
- Weather-based agricultural insights.
- More regional languages.
- Voice-based crop and location selection.
- Nearby market price comparison.
- Farmer notifications about market price changes.
- Improved mobile accessibility.
- More reliable historical data collection.

---

## ⚠️ Limitations

- Market price information depends on external API availability.
- Not every crop and market has reported records.
- Historical graphs depend on available historical data.
- Future prices are not guaranteed.
- The current backend runs locally and requires deployment for public multi-user access.

---

## 👩‍💻 Project Team

**Project Name:** Bharat CropAI

**Project Domain:** Agriculture Technology / Artificial Intelligence

**Project Theme:** Farm to Fork

**Developed Using:** HTML, CSS, JavaScript and Node.js

---

## 🌾 Our Vision

To empower Indian farmers with accessible agricultural market information and technology-driven insights, helping them make more informed decisions.

### "Smart Information. Better Decisions. Empowered Farmers."
