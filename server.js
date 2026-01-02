const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer'); // Import Multer for file uploads

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// IMPORTANT: Allow the browser to access files in the 'uploads' folder
app.use('/uploads', express.static('uploads'));

// Path to users data file
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// --- 1. MULTER CONFIGURATION (Where to save files) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); // Save to 'uploads' folder
    },
    filename: (req, file, cb) => {
        // Create a unique name: timestamp + original name
        // Example: 170999999-mysong.mp3
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });


// Check server status
app.get('/', (req, res) => {
    res.send('Server is up and running!');
});

// --- Register Route ---
app.post('/register', (req, res) => {
    const { username, password, firstName, imageURL } = req.body;

    fs.readFile(USERS_FILE, 'utf8', (err, data) => {
        if (err) { console.error(err); return res.status(500).send('Error reading data'); }

        const users = JSON.parse(data);
        if (users.find(u => u.username === username)) {
            return res.status(400).send('User already exists');
        }

        const newUser = { username, password, firstName, imageURL, playlists: [] };
        users.push(newUser);

        fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), (err) => {
            if (err) { console.error(err); return res.status(500).send('Error saving data'); }
            res.status(201).send('User registered successfully');
        });
    });
});

// --- Login Route ---
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    fs.readFile(USERS_FILE, 'utf8', (err, data) => {
        if (err) { console.error(err); return res.status(500).send('Error reading data'); }
        const users = JSON.parse(data);
        const user = users.find(u => u.username === username && u.password === password);

        if (user) { res.json(user); }
        else { res.status(401).send('Invalid username or password'); }
    });
});

// --- Update Playlists Route ---
app.post('/update-playlists', (req, res) => {
    const { username, playlists } = req.body;

    fs.readFile(USERS_FILE, 'utf8', (err, data) => {
        if (err) { console.error(err); return res.status(500).send('Error reading data'); }
        const users = JSON.parse(data);
        const userIndex = users.findIndex(u => u.username === username);

        if (userIndex !== -1) {
            users[userIndex].playlists = playlists;
            fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), (err) => {
                if (err) { console.error(err); return res.status(500).send('Error saving data'); }
                res.send('Playlists updated successfully');
            });
        } else {
            res.status(404).send('User not found');
        }
    });
});

// --- NEW: UPLOAD MP3 ROUTE ---
// 'mp3file' is the name of the field coming from the frontend form
app.post('/upload', upload.single('mp3file'), (req, res) => {
    // 1. Check if file exists
    if (!req.file) {
        return res.status(400).send('No file uploaded.');
    }

    // 2. Get extra data sent with the file
    const { username, playlistName } = req.body;

    // 3. Update the user's JSON data
    fs.readFile(USERS_FILE, 'utf8', (err, data) => {
        if (err) { return res.status(500).send('Error reading data'); }

        const users = JSON.parse(data);
        const userIndex = users.findIndex(u => u.username === username);

        if (userIndex !== -1) {
            // Find or create playlist
            let userPlaylists = users[userIndex].playlists || [];
            let playlist = userPlaylists.find(p => p.name === playlistName);

            if (!playlist) {
                playlist = { name: playlistName, songs: [] };
                userPlaylists.push(playlist);
            }

            // Create Song Object
            const newSong = {
                id: Date.now().toString(), // Generate a random ID
                title: req.file.originalname.replace('.mp3', ''), // Remove .mp3 from name
                image: 'assets/mp3-icon.png', // We need a default icon for MP3s
                src: `http://localhost:3000/uploads/${req.file.filename}`, // Link to the file
                isLocal: true // Mark as local file
            };

            playlist.songs.push(newSong);
            users[userIndex].playlists = userPlaylists;

            // Save back to JSON
            fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), (err) => {
                if (err) { return res.status(500).send('Error saving data'); }

                // Send back the new song so the frontend can display it
                res.json(newSong);
            });

        } else {
            res.status(404).send('User not found');
        }
    });
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});